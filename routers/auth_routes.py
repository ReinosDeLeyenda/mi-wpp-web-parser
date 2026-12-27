from audit_logger import log_audit_event
import os
import re
import hmac
import time
import base64
import hashlib
import secrets
import json, urllib.request, urllib.parse, urllib.error
from fastapi import APIRouter, Request, Response, HTTPException
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from database import get_db, DB_WRITE_LOCK

auth_router = APIRouter()

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

def _ensure_users_table():
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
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
            cols = [r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()]
            if "email" not in cols:
                conn.execute("ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''")
            if "github_id" not in cols:
                conn.execute("ALTER TABLE users ADD COLUMN github_id TEXT NOT NULL DEFAULT ''")
            conn.execute("""
                CREATE TABLE IF NOT EXISTS app_secrets (
                    k TEXT PRIMARY KEY,
                    v TEXT NOT NULL
                )
            """)
            row = conn.execute("SELECT v FROM app_secrets WHERE k = 'session_secret'").fetchone()
            if not row:
                conn.execute("INSERT INTO app_secrets (k, v) VALUES ('session_secret', ?)", (secrets.token_hex(32),))
            conn.commit()
        finally:
            conn.close()

_ensure_users_table()

def _get_session_secret() -> bytes:
    conn = get_db()
    row = conn.execute("SELECT v FROM app_secrets WHERE k = 'session_secret'").fetchone()
    conn.close()
    return (row["v"] if row else "fallback-secret-key").encode("utf-8")

def hash_password(password: str, salt_hex: str = "") -> tuple[str, str]:
    if not salt_hex:
        salt_bytes = secrets.token_bytes(16)
        salt_hex = salt_bytes.hex()
    else:
        salt_bytes = bytes.fromhex(salt_hex)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_bytes, 260_000)
    return dk.hex(), salt_hex

def verify_password(password: str, stored_hash: str, salt_hex: str) -> bool:
    calc_hash, _ = hash_password(password, salt_hex)
    return hmac.compare_digest(calc_hash, stored_hash)

def create_session_token(username: str, role: str) -> str:
    exp = int(time.time()) + 30 * 86400
    payload = f"{username}|{role}|{exp}".encode("utf-8")
    b64 = base64.urlsafe_b64encode(payload).decode("ascii")
    sig = hmac.new(_get_session_secret(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"

def get_current_user(request: Request) -> dict | None:
    token = request.cookies.get("wpp_session", "")
    if not token or "." not in token:
        return None
    b64, sig = token.rsplit(".", 1)
    expected_sig = hmac.new(_get_session_secret(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return None
    try:
        raw = base64.urlsafe_b64decode(b64.encode("ascii")).decode("utf-8")
        username, role, exp_s = raw.split("|", 2)
        if int(exp_s) < int(time.time()):
            return None
        return {"username": username, "role": role}
    except Exception:
        return None

def has_any_user() -> bool:
    conn = get_db()
    cnt = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    conn.close()
    return cnt > 0
class AuthSetupReq(BaseModel):
    username: str
    email: str = ""
    password: str

class AuthLoginReq(BaseModel):
    username: str
    password: str

class CreateUserReq(BaseModel):
    username: str
    email: str = ""
    password: str
    role: str = "user"

class UpdateProfileReq(BaseModel):
    current_password: str
    new_email: str = ""
    new_password: str = ""

@auth_router.get("/api/auth/status")
def auth_status(request: Request):
    setup_needed = not has_any_user()
    user = get_current_user(request)
    email = ""
    if user:
        conn = get_db()
        r = conn.execute("SELECT email FROM users WHERE username = ?", (user["username"],)).fetchone()
        conn.close()
        if r:
            email = r["email"] or ""
    return {
        "needs_setup": setup_needed,
        "authenticated": bool(user),
        "username": user["username"] if user else "",
        "email": email,
        "role": user["role"] if user else "",
        "github_enabled": bool(_get_github_oauth_creds()[0] and _get_github_oauth_creds()[1])
    }

@auth_router.post("/api/auth/setup")
def auth_setup_admin(req: AuthSetupReq, response: Response):
    if has_any_user():
        raise HTTPException(status_code=400, detail="Ya existe una cuenta configurada.")
    uname = req.username.strip()
    email = req.email.strip()
    if len(uname) < 3:
        raise HTTPException(status_code=400, detail="El usuario debe tener al menos 3 caracteres.")
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Introduce un correo electrónico válido.")
    if len(req.password) < 10:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 10 caracteres.")
    pw_hash, salt_hex = hash_password(req.password)
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("INSERT INTO users (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, 'admin')", (uname, email, pw_hash, salt_hex))
            conn.commit()
        finally:
            conn.close()
    token = create_session_token(uname, "admin")
    response.set_cookie("wpp_session", token, httponly=True, samesite="lax", max_age=30 * 86400)
    log_audit_event(request, "login", row["username"], row["role"], "Inicio de sesión web")
    # FORCE_DB_ROLE_V2
    try:
        _db = _get_db_conn()
        _row = _db.execute('SELECT role FROM users WHERE LOWER(username)=LOWER(?)', (user.get('username',''),)).fetchone()
        _db.close()
        if _row:
            user['role'] = _row['role'] if hasattr(_row, 'keys') else _row[0]
    except Exception:
        pass
    return {"status": "ok", "username": uname, "email": email, "role": "admin"}

@auth_router.post("/api/auth/login")
def auth_login(req: AuthLoginReq, response: Response, request: Request):
    uname = req.username.strip()
    conn = get_db()
    row = conn.execute("SELECT username, email, password_hash, salt, role FROM users WHERE username = ? OR email = ?", (uname, uname)).fetchone()
    conn.close()
    if not row or not verify_password(req.password, row["password_hash"], row["salt"]):
        reason = "Contraseña incorrecta" if row else "Usuario o correo no existe"
        try:
            log_audit_event(request, "failed_login", uname or "(vacío)", row["role"] if row else "guest", reason)
        except Exception:
            pass
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos.")
    token = create_session_token(row["username"], row["role"])
    response.set_cookie("wpp_session", token, httponly=True, samesite="lax", max_age=30 * 86400)
    log_audit_event(request, "login", row["username"], row["role"], "Inicio de sesión web")
    return {"status": "ok", "username": row["username"], "email": row["email"], "role": row["role"]}

@auth_router.post("/api/auth/logout")
def auth_logout(response: Response):
    response.delete_cookie("wpp_session")
    return {"status": "ok"}

@auth_router.post("/api/auth/update-profile")
def update_my_profile(req: UpdateProfileReq, request: Request):
    user = get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Sesión no iniciada.")
    conn = get_db()
    row = conn.execute("SELECT id, email, password_hash, salt FROM users WHERE username = ?", (user["username"],)).fetchone()
    conn.close()
    if not row or not verify_password(req.current_password, row["password_hash"], row["salt"]):
        raise HTTPException(status_code=401, detail="La contraseña actual no es correcta.")

    new_email = req.new_email.strip()
    new_pass = req.new_password
    if not new_email and not new_pass:
        raise HTTPException(status_code=400, detail="Indica un nuevo correo o una nueva contraseña.")
    if new_email and not EMAIL_REGEX.match(new_email):
        raise HTTPException(status_code=400, detail="El formato del nuevo correo electrónico no es válido.")
    if new_pass and len(new_pass) < 10:
        raise HTTPException(status_code=400, detail="La nueva contraseña debe tener al menos 10 caracteres.")

    final_email = new_email if new_email else (row["email"] or "")
    final_hash, final_salt = hash_password(new_pass) if new_pass else (row["password_hash"], row["salt"])

    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("UPDATE users SET email = ?, password_hash = ?, salt = ? WHERE id = ?", (final_email, final_hash, final_salt, row["id"]))
            conn.commit()
        finally:
            conn.close()
    return {"status": "ok", "email": final_email}

@auth_router.get("/api/auth/users")
def list_users(request: Request):
    user = get_current_user(request)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores.")
    conn = get_db()
    rows = conn.execute("SELECT id, username, email, role, created_at FROM users ORDER BY id ASC").fetchall()
    conn.close()
    return {"users": [dict(r) for r in rows]}

@auth_router.post("/api/auth/users")
def create_user(req: CreateUserReq, request: Request):
    user = get_current_user(request)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores.")
    uname = req.username.strip()
    email = req.email.strip()
    role = req.role if req.role in ("owner", "admin", "user") else "user"
    if len(uname) < 3:
        raise HTTPException(status_code=400, detail="Usuario (min. 3 caracteres) requerido.")
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Introduce un correo electrónico válido.")
    if len(req.password) < 10:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 10 caracteres.")
    pw_hash, salt_hex = hash_password(req.password)
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("INSERT INTO users (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)", (uname, email, pw_hash, salt_hex, role))
            conn.commit()
        except Exception:
            raise HTTPException(status_code=400, detail="Ese nombre de usuario ya existe.")
        finally:
            conn.close()
    return {"status": "ok", "username": uname, "email": email, "role": role}

@auth_router.delete("/api/auth/users/{user_id}")
def delete_user(user_id: int, request: Request):
    user = get_current_user(request)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores.")
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            target = conn.execute("SELECT username FROM users WHERE id = ?", (user_id,)).fetchone()
            if target and target["username"] == user["username"]:
                raise HTTPException(status_code=400, detail="No puedes borrar tu propia cuenta activa.")
            conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
            conn.commit()
        finally:
            conn.close()
    return {"status": "ok"}

class GithubConfigReq(BaseModel):
    client_id: str
    client_secret: str

def _get_github_oauth_creds() -> tuple[str, str]:
    cid = os.environ.get("GITHUB_CLIENT_ID", "").strip()
    csec = os.environ.get("GITHUB_CLIENT_SECRET", "").strip()
    if cid and csec:
        return cid, csec
    conn = get_db()
    try:
        r1 = conn.execute("SELECT v FROM app_secrets WHERE k = 'github_client_id'").fetchone()
        r2 = conn.execute("SELECT v FROM app_secrets WHERE k = 'github_client_secret'").fetchone()
        return (r1["v"] if r1 else cid), (r2["v"] if r2 else csec)
    finally:
        conn.close()

@auth_router.post("/api/auth/github/config")
def save_github_oauth_config(req: GithubConfigReq, request: Request):
    user = get_current_user(request)
    if not user or user.get("role") not in ("admin", "owner"):
        raise HTTPException(status_code=403, detail="Solo administradores.")
    cid = req.client_id.strip()
    csec = req.client_secret.strip()
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("INSERT OR REPLACE INTO app_secrets (k, v) VALUES ('github_client_id', ?)", (cid,))
            conn.execute("INSERT OR REPLACE INTO app_secrets (k, v) VALUES ('github_client_secret', ?)", (csec,))
            conn.commit()
        finally:
            conn.close()
    return {"status": "ok", "github_enabled": bool(cid and csec)}

def _build_github_callback_url(request: Request) -> str:
    env_cb = os.environ.get("GITHUB_CALLBACK_URL", "").strip()
    if env_cb:
        return env_cb
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    host = request.headers.get("x-forwarded-host") or request.headers.get("host") or request.url.netloc
    return f"{proto}://{host}/api/auth/github/callback"

@auth_router.get("/api/auth/github/login")
def github_oauth_login(request: Request):
    cid, csec = _get_github_oauth_creds()
    if not cid or not csec:
        raise HTTPException(status_code=400, detail="GitHub OAuth no está configurado (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET).")
    nonce = secrets.token_urlsafe(24)
    sig = hmac.new(_get_session_secret(), nonce.encode("ascii"), hashlib.sha256).hexdigest()
    state = f"{nonce}.{sig}"
    cb_url = _build_github_callback_url(request)
    params = urllib.parse.urlencode({
        "client_id": cid,
        "redirect_uri": cb_url,
        "scope": "read:user user:email",
        "state": state
    })
    resp = RedirectResponse(url=f"https://github.com?{params}", status_code=302)
    resp.set_cookie("wpp_gh_state", state, httponly=True, samesite="lax", max_age=600)
    return resp

@auth_router.get("/api/auth/github/callback")
def github_oauth_callback(request: Request, code: str = "", state: str = "", error: str = ""):
    if error or not code:
        try: log_audit_event(request, "failed_login", "GitHub OAuth", "guest", f"GitHub OAuth: {error or 'sin código'}")
        except Exception: pass
        return RedirectResponse(url="/?login=1&gh_err=access_denied", status_code=302)
    cookie_state = request.cookies.get("wpp_gh_state", "")
    if not state or not cookie_state or not hmac.compare_digest(state, cookie_state) or "." not in state:
        return RedirectResponse(url="/?login=1&gh_err=invalid_state", status_code=302)
    nonce, sig = state.rsplit(".", 1)
    expected_sig = hmac.new(_get_session_secret(), nonce.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return RedirectResponse(url="/?login=1&gh_err=invalid_state", status_code=302)

    cid, csec = _get_github_oauth_creds()
    if not cid or not csec:
        return RedirectResponse(url="/?login=1&gh_err=not_configured", status_code=302)

    try:
        token_req = urllib.request.Request(
            "https://github.com",
            data=urllib.parse.urlencode({
                "client_id": cid,
                "client_secret": csec,
                "code": code,
                "redirect_uri": _build_github_callback_url(request)
            }).encode("utf-8"),
            headers={"Accept": "application/json", "User-Agent": "WPP-Web-Parser"}
        )
        with urllib.request.urlopen(token_req, timeout=12) as r:
            token_data = json.loads(r.read().decode("utf-8"))
        access_token = token_data.get("access_token", "")
        if not access_token:
            return RedirectResponse(url="/?login=1&gh_err=token_failed", status_code=302)

        gh_headers = {
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "WPP-Web-Parser"
        }
        with urllib.request.urlopen(urllib.request.Request("https://github.com", headers=gh_headers), timeout=12) as r:
            gh_user = json.loads(r.read().decode("utf-8"))

        gh_id = str(gh_user.get("id") or "").strip()
        gh_login = (gh_user.get("login") or "").strip()
        gh_email = (gh_user.get("email") or "").strip()

        if not gh_email:
            try:
                with urllib.request.urlopen(urllib.request.Request("https://github.com", headers=gh_headers), timeout=12) as r:
                    emails = json.loads(r.read().decode("utf-8"))
                primary = next((e["email"] for e in emails if e.get("primary") and e.get("verified")), None)
                verified = next((e["email"] for e in emails if e.get("verified")), None)
                gh_email = (primary or verified or "").strip()
            except Exception:
                pass

        if not gh_id or not gh_login:
            return RedirectResponse(url="/?login=1&gh_err=no_profile", status_code=302)

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                row = conn.execute("SELECT username, email, role FROM users WHERE github_id = ?", (gh_id,)).fetchone()
                if not row and gh_email:
                    row = conn.execute("SELECT username, email, role FROM users WHERE LOWER(email) = LOWER(?)", (gh_email,)).fetchone()
                    if row:
                        conn.execute("UPDATE users SET github_id = ? WHERE username = ?", (gh_id, row["username"]))
                if not row:
                    row = conn.execute("SELECT username, email, role FROM users WHERE LOWER(username) = LOWER(?)", (gh_login,)).fetchone()
                    if row:
                        conn.execute("UPDATE users SET github_id = ?, email = CASE WHEN email = '' THEN ? ELSE email END WHERE username = ?", (gh_id, gh_email, row["username"]))

                if row:
                    final_user = row["username"]
                    final_role = row["role"]
                else:
                    is_first = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0
                    final_role = "admin" if is_first else "user"
                    candidate = gh_login
                    suffix = 1
                    while conn.execute("SELECT 1 FROM users WHERE LOWER(username) = LOWER(?)", (candidate,)).fetchone():
                        candidate = f"{gh_login}_{suffix}"
                        suffix += 1
                    rand_hash, rand_salt = hash_password(secrets.token_urlsafe(32))
                    conn.execute(
                        "INSERT INTO users (username, email, password_hash, salt, role, github_id) VALUES (?, ?, ?, ?, ?, ?)",
                        (candidate, gh_email, rand_hash, rand_salt, final_role, gh_id)
                    )
                    final_user = candidate
                conn.commit()
            finally:
                conn.close()

        session_token = create_session_token(final_user, final_role)
        resp = RedirectResponse(url="/", status_code=302)
        resp.delete_cookie("wpp_gh_state")
        resp.set_cookie("wpp_session", session_token, httponly=True, samesite="lax", max_age=30 * 86400)
        try:
            log_audit_event(request, "login", final_user, final_role, "Inicio de sesión con GitHub")
        except Exception:
            pass
        return resp
    except Exception:
        return RedirectResponse(url="/?login=1&gh_err=oauth_error", status_code=302)
