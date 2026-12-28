import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import time
import urllib.parse
import urllib.request
from contextlib import closing
from threading import BoundedSemaphore

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

from access import deployment_mode
from audit_logger import log_audit_event
from database import DB_WRITE_LOCK, get_db

auth_router = APIRouter()
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SESSION_SECONDS = 30 * 86400
_password_slots = BoundedSemaphore(4)


def _ensure_users_table():
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT NOT NULL DEFAULT '',
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cols = {r[1] for r in conn.execute("PRAGMA table_info(users)")}
        if "email" not in cols:
            conn.execute("ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''")
        if "github_id" not in cols:
            conn.execute("ALTER TABLE users ADD COLUMN github_id TEXT NOT NULL DEFAULT ''")
        conn.execute("CREATE TABLE IF NOT EXISTS app_secrets (k TEXT PRIMARY KEY, v TEXT NOT NULL)")
        conn.execute("""CREATE TABLE IF NOT EXISTS sessions (
            digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL, role TEXT NOT NULL, expires_at INTEGER NOT NULL
        )""")
        conn.execute("""CREATE TRIGGER IF NOT EXISTS revoke_on_role_change
                        AFTER UPDATE OF role ON users WHEN NEW.role != OLD.role
                        BEGIN DELETE FROM sessions WHERE user_id = NEW.id; END""")
        # Existing installations created the first administrator before ownership existed.
        conn.execute("UPDATE users SET role = 'owner' WHERE role = 'propietario'")
        conn.execute("""UPDATE users SET role = 'owner'
                     WHERE id = (SELECT MIN(id) FROM users WHERE role = 'admin')
                     AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'owner')""")


_ensure_users_table()


def hash_password(password: str, salt_hex: str = "") -> tuple[str, str]:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    if not _password_slots.acquire(blocking=False):
        raise HTTPException(429, "Server busy. Try again shortly.", headers={"Retry-After": "2"})
    try:
        return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 260_000).hex(), salt.hex()
    finally:
        _password_slots.release()


def verify_password(password: str, stored_hash: str, salt_hex: str) -> bool:
    return hmac.compare_digest(hash_password(password, salt_hex)[0], stored_hash)


def _session_id(request):
    return hashlib.sha256(request.cookies.get("wpp_session", "").encode()).hexdigest()


def _issue_session(conn, request, response, user):
    now = int(time.time())
    conn.execute("DELETE FROM sessions WHERE digest=? OR expires_at<=?", (_session_id(request), now))
    token = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO sessions VALUES (?,?,?,?)",
                 (hashlib.sha256(token.encode()).hexdigest(), user["id"], user["role"], now + SESSION_SECONDS))
    response.set_cookie("wpp_session", token, httponly=True, samesite="lax",
                        secure=request.state.origin.startswith("https:"), max_age=SESSION_SECONDS)


def get_current_user(request: Request) -> dict | None:
    if not request.cookies.get("wpp_session"):
        return None
    if not hasattr(request.state, "account"):
        with closing(get_db()) as conn:
            row = conn.execute("""SELECT u.id, u.username, u.role, u.email, u.github_id
                FROM sessions s JOIN users u ON u.id=s.user_id AND u.role=s.role
                WHERE s.digest=? AND s.expires_at>?""", (_session_id(request), int(time.time()))).fetchone()
        request.state.account = dict(row) if row else None
    return request.state.account


class AuthLoginReq(BaseModel):
    username: str
    password: str = Field(max_length=4096)


class AuthSetupReq(AuthLoginReq):
    email: str = ""
    setup_token: str = ""


class CreateUserReq(AuthLoginReq):
    email: str = ""
    role: str = "user"


class UpdateProfileReq(BaseModel):
    current_password: str = Field(max_length=4096)
    new_email: str = ""
    new_password: str = Field(default="", max_length=4096)


def needs_owner():
    with closing(get_db()) as conn:
        return not conn.execute("SELECT 1 FROM users LIMIT 1").fetchone()


def _setup_token(request):
    return getattr(request.app.state, "setup_token", "") or os.getenv("WPP_SETUP_TOKEN", "")


def _setup_token_required(token):
    return deployment_mode() != "local" or bool(token)


def _gravatar_url(email: str, size: int = 80) -> str:
    clean = (email or "").strip().lower()
    if not clean:
        return ""
    digest = hashlib.md5(clean.encode("utf-8")).hexdigest()
    base = "https://gravatar.com" + "/avatar/"
    return f"{base}{digest}?s={size}&d=404"


@auth_router.get("/api/auth/status")
def auth_status(request: Request):
    needs_setup = needs_owner()
    user = get_current_user(request) or {}
    avatar_url = _gravatar_url(user.get("email", ""), 80)
    return {
        "needs_setup": needs_setup, "setup_token_required": _setup_token_required(_setup_token(request)),
        "mode": deployment_mode(), "authenticated": bool(user),
        "username": user.get("username", ""), "email": user.get("email", ""), "role": user.get("role", ""),
        "avatar_url": avatar_url,
        "github_enabled": not needs_setup and all(_get_github_oauth_creds()),
        "github_linked": bool(user.get("github_id")),
    }


def _validate_email(conn, email, user_id=0):
    if not EMAIL_REGEX.fullmatch(email) or len(email) > 254:
        raise HTTPException(400, "Enter a valid email address.")
    if conn.execute("""SELECT 1 FROM users WHERE id != ? AND
                    (email=? COLLATE NOCASE OR username=? COLLATE NOCASE)""", (user_id, email, email)).fetchone():
        raise HTTPException(409, "Email already in use.")


def _insert_account(conn, req, role):
    name = req.username.strip()
    email = req.email.strip()
    if not re.fullmatch(r"[\w. -]{3,64}", name):
        raise HTTPException(400, "Use 3â€“64 letters, numbers, spaces, dots, underscores or hyphens.")
    _validate_email(conn, email)
    if conn.execute("SELECT 1 FROM users WHERE username=? COLLATE NOCASE", (name,)).fetchone():
        raise HTTPException(409, "Username already in use.")
    if len(req.password) < 10:
        raise HTTPException(400, "Use at least 10 characters for the password.")
    cur = conn.execute("INSERT INTO users (username,email,password_hash,salt,role) VALUES (?,?,?,?,?)",
                       (name, email, *hash_password(req.password), role))
    return {"id": cur.lastrowid, "username": name, "email": email, "role": role}


@auth_router.post("/api/auth/setup")
def auth_setup_admin(req: AuthSetupReq, response: Response, request: Request):
    expected = _setup_token(request)
    if _setup_token_required(expected) and (not expected or not hmac.compare_digest(req.setup_token.encode(), expected.encode())):
        raise HTTPException(403, "Set WPP_SETUP_TOKEN on the server and provide the matching token.")
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        if conn.execute("SELECT 1 FROM users LIMIT 1").fetchone():
            raise HTTPException(409, "Setup already completed. Sign in to continue.")
        user = _insert_account(conn, req, "owner")
        _issue_session(conn, request, response, user)
    request.app.state.setup_token = ""
    if token_file := getattr(request.app.state, "setup_token_file", None):
        try:
            token_file.unlink(missing_ok=True)
        except OSError:
            logging.getLogger(__name__).warning("Cannot remove the expired setup token file.")
    log_audit_event(request, "login", user["username"], "owner", "Owner setup")
    return {"status": "ok", **user}


@auth_router.post("/api/auth/login")
def auth_login(req: AuthLoginReq, response: Response, request: Request):
    name = req.username.strip()
    with closing(get_db()) as conn:
        row = conn.execute("SELECT * FROM users WHERE username=? OR email=?", (name, name)).fetchone() if name else None
        # Keep the password verification cost comparable for unknown accounts.
        credentials = row or {"password_hash": "00" * 32, "salt": "00" * 16}
        if not verify_password(req.password, credentials["password_hash"], credentials["salt"]) or not row:
            log_audit_event(request, "failed_login", name[:254], "guest", "Sign-in failed")
            raise HTTPException(401, "Incorrect username or password.")
        with DB_WRITE_LOCK, conn:
            conn.execute("BEGIN IMMEDIATE")
            if not conn.execute("SELECT 1 FROM users WHERE id=? AND password_hash=? AND role=?",
                                (row["id"], row["password_hash"], row["role"])).fetchone():
                raise HTTPException(401, "Account changed. Sign in again.")
            _issue_session(conn, request, response, row)
    log_audit_event(request, "login", row["username"], row["role"], "Web login")
    return {"status": "ok", "username": row["username"], "email": row["email"], "role": row["role"]}


@auth_router.post("/api/auth/logout")
def auth_logout(request: Request, response: Response):
    with closing(get_db()) as conn, conn:
        conn.execute("DELETE FROM sessions WHERE digest=?", (_session_id(request),))
    response.delete_cookie("wpp_session")
    return {"status": "ok"}


@auth_router.post("/api/auth/update-profile")
def update_my_profile(req: UpdateProfileReq, request: Request, response: Response):
    user = get_current_user(request)
    email = req.new_email.strip()
    if not email and not req.new_password:
        raise HTTPException(400, "Enter a new email address or password.")
    if req.new_password and len(req.new_password) < 10:
        raise HTTPException(400, "Use at least 10 characters for the password.")
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT * FROM users WHERE id=?", (user["id"],)).fetchone()
        if not row or not verify_password(req.current_password, row["password_hash"], row["salt"]):
            raise HTTPException(401, "Incorrect current password.")
        if email:
            _validate_email(conn, email, user["id"])
            conn.execute("UPDATE users SET email=? WHERE id=?", (email, user["id"]))
        if req.new_password:
            conn.execute("UPDATE users SET password_hash=?,salt=? WHERE id=?",
                         (*hash_password(req.new_password), user["id"]))
            conn.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
            _issue_session(conn, request, response, row)
    return {"status": "ok", "email": email or row["email"]}


@auth_router.get("/api/auth/users")
def list_users(request: Request):
    owner = get_current_user(request)["role"] == "owner"
    with closing(get_db()) as conn:
        rows = conn.execute("""SELECT id, username, email, role, created_at FROM users
                            WHERE ? OR role='user' ORDER BY id""", (owner,)).fetchall()
    return {"users": [{**dict(r), "avatar_url": _gravatar_url(r["email"], 72)} for r in rows]}


@auth_router.post("/api/auth/users")
def create_user(req: CreateUserReq, request: Request):
    actor = get_current_user(request)
    if req.role != "user" and not (req.role == "admin" and actor["role"] == "owner"):
        raise HTTPException(403, "Only the owner can create administrators.")
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        user = _insert_account(conn, req, req.role)
    return {"status": "ok", **user}


@auth_router.delete("/api/auth/users/{user_id}")
def delete_user(user_id: int, request: Request):
    actor = get_current_user(request)
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        target = conn.execute("SELECT role FROM users WHERE id=?", (user_id,)).fetchone()
        if not target:
            raise HTTPException(404, "Unknown user.")
        if target["role"] != "user" and not (target["role"] == "admin" and actor["role"] == "owner"):
            raise HTTPException(403, "You cannot remove this account.")
        conn.execute("DELETE FROM sessions WHERE user_id=?", (user_id,))
        conn.execute("DELETE FROM users WHERE id=?", (user_id,))
    return {"status": "ok"}


class GithubConfigReq(BaseModel):
    client_id: str
    client_secret: str


def _get_github_oauth_creds() -> tuple[str, str]:
    cid = os.getenv("GITHUB_CLIENT_ID", "").strip()
    secret = os.getenv("GITHUB_CLIENT_SECRET", "").strip()
    if cid and secret:
        return cid, secret
    with closing(get_db()) as conn:
        values = dict(conn.execute("SELECT k,v FROM app_secrets WHERE k IN ('github_client_id','github_client_secret')"))
    return values.get("github_client_id", ""), values.get("github_client_secret", "")


@auth_router.post("/api/auth/github/config")
def save_github_oauth_config(req: GithubConfigReq):
    cid, secret = req.client_id.strip(), req.client_secret.strip()
    if bool(cid) != bool(secret):
        raise HTTPException(400, "Provide both GitHub credentials, or clear both to disable.")
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.executemany("INSERT OR REPLACE INTO app_secrets (k,v) VALUES (?,?)",
                         [("github_client_id", cid), ("github_client_secret", secret)])
    return {"status": "ok", "github_enabled": all(_get_github_oauth_creds())}


def _build_github_callback_url(request: Request) -> str:
    return os.environ.get("GITHUB_CALLBACK_URL", "").strip() or request.state.origin + "/api/auth/github/callback"


def _challenge(verifier):
    return base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")


@auth_router.get("/api/auth/github/login")
def github_oauth_login(request: Request, link: bool = False):
    cid, secret = _get_github_oauth_creds()
    if not cid or not secret:
        raise HTTPException(400, "GitHub OAuth is not configured.")
    if link and not get_current_user(request):
        raise HTTPException(401, "Sign in before linking GitHub.")
    verifier = secrets.token_urlsafe(48)
    binding = _session_id(request) if link else ""
    params = urllib.parse.urlencode({
        "client_id": cid, "redirect_uri": _build_github_callback_url(request), "scope": "read:user user:email",
        "state": _challenge(verifier + "." + binding),
        "code_challenge": _challenge(verifier), "code_challenge_method": "S256",
    })
    response = RedirectResponse(f"https://github.com/login/oauth/authorize?{params}", 302)
    response.set_cookie("wpp_gh_state", verifier + "." + binding, httponly=True, samesite="lax",
                        secure=request.state.origin.startswith("https:"), max_age=600)
    return response


def _github_json(url, token="", data=None):
    headers = {"Accept": "application/json", "User-Agent": "WPP-Web-Parser"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=12) as response:
        return json.load(response)


@auth_router.get("/api/auth/github/callback")
def github_oauth_callback(request: Request, code: str = "", state: str = "", error: str = ""):
    def fail(reason):
        response = RedirectResponse("/?login=1&gh_err=" + reason, 302)
        response.delete_cookie("wpp_gh_state")
        return response

    if error or not code:
        return fail("access_denied")
    cookie = request.cookies.get("wpp_gh_state", "")
    verifier, _, binding = cookie.partition(".")
    if not verifier or not hmac.compare_digest(state.encode(), _challenge(cookie).encode()):
        return fail("invalid_state")
    actor = get_current_user(request)
    if binding and (not actor or not hmac.compare_digest(binding.encode(), _session_id(request).encode())):
        return fail("invalid_state")
    cid, secret = _get_github_oauth_creds()
    if not cid or not secret:
        return fail("not_configured")

    try:
        token = _github_json("https://github.com/login/oauth/access_token", data=urllib.parse.urlencode({
            "client_id": cid, "client_secret": secret, "code": code, "code_verifier": verifier,
            "redirect_uri": _build_github_callback_url(request),
        }).encode()).get("access_token")
        if not token:
            return fail("token_failed")
        profile = _github_json("https://api.github.com/user", token)
        gh_id = str(profile.get("id") or "")
        username = profile.get("login")
        if not gh_id or not username:
            return fail("no_profile")
        email = ""
        signup = os.getenv("WPP_GITHUB_SIGNUP") == "1"
        if signup and not binding:
            emails = _github_json("https://api.github.com/user/emails", token)
            email = next((e["email"] for e in emails if e.get("primary") and e.get("verified")), "")
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return fail("oauth_error")

    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        matches = conn.execute("SELECT * FROM users WHERE github_id=? LIMIT 2", (gh_id,)).fetchall()
        if len(matches) > 1:
            return fail("already_linked")
        user = matches[0] if matches else None
        if binding:
            if user or actor["github_id"]:
                return fail("already_linked")
            user = conn.execute("""SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id
                                WHERE s.digest=? AND s.role=u.role AND u.github_id='' AND s.expires_at>?""",
                                (binding, int(time.time()))).fetchone()
            if not user:
                return fail("invalid_state")
            conn.execute("UPDATE users SET github_id=? WHERE id=?", (gh_id, user["id"]))
        elif not user:
            if not signup or not EMAIL_REGEX.fullmatch(email) or not conn.execute(
                    "SELECT 1 FROM users WHERE role='owner'").fetchone():
                return fail("link_required")
            if conn.execute("""SELECT 1 FROM users WHERE username=? COLLATE NOCASE OR email=? COLLATE NOCASE""",
                            (username, email)).fetchone():
                return fail("link_required")
            cur = conn.execute("""INSERT INTO users (username,email,password_hash,salt,github_id)
                                VALUES (?,?,?,?,?)""", (username, email, *hash_password(secrets.token_urlsafe(32)), gh_id))
            user = conn.execute("SELECT * FROM users WHERE id=?", (cur.lastrowid,)).fetchone()
        response = RedirectResponse("/", 302)
        response.delete_cookie("wpp_gh_state")
        _issue_session(conn, request, response, user)
    log_audit_event(request, "login", user["username"], user["role"], "GitHub")
    return response
