import os
import hmac
import time
import base64
import hashlib
import secrets
from fastapi import APIRouter, Request, Response, HTTPException
from pydantic import BaseModel
from database import get_db, DB_WRITE_LOCK

auth_router = APIRouter()

def _ensure_users_table():
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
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
    password: str

class CreateUserReq(BaseModel):
    username: str
    password: str
    role: str = "user"

@auth_router.get("/api/auth/status")
def auth_status(request: Request):
    setup_needed = not has_any_user()
    user = get_current_user(request)
    return {
        "needs_setup": setup_needed,
        "authenticated": bool(user),
        "username": user["username"] if user else "",
        "role": user["role"] if user else ""
    }

@auth_router.post("/api/auth/setup")
def auth_setup_admin(req: AuthSetupReq, response: Response):
    if has_any_user():
        raise HTTPException(status_code=400, detail="Ya existe una cuenta configurada.")
    uname = req.username.strip()
    if len(uname) < 3 or len(req.password) < 4:
        raise HTTPException(status_code=400, detail="Usuario (min. 3 caracteres) y contraseña (min. 4 caracteres) requeridos.")
    pw_hash, salt_hex = hash_password(req.password)
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("INSERT INTO users (username, password_hash, salt, role) VALUES (?, ?, ?, 'admin')", (uname, pw_hash, salt_hex))
            conn.commit()
        finally:
            conn.close()
    token = create_session_token(uname, "admin")
    response.set_cookie("wpp_session", token, httponly=True, samesite="lax", max_age=30 * 86400)
    return {"status": "ok", "username": uname, "role": "admin"}

@auth_router.post("/api/auth/login")
def auth_login(req: AuthSetupReq, response: Response):
    uname = req.username.strip()
    conn = get_db()
    row = conn.execute("SELECT username, password_hash, salt, role FROM users WHERE username = ?", (uname,)).fetchone()
    conn.close()
    if not row or not verify_password(req.password, row["password_hash"], row["salt"]):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos.")
    token = create_session_token(row["username"], row["role"])
    response.set_cookie("wpp_session", token, httponly=True, samesite="lax", max_age=30 * 86400)
    return {"status": "ok", "username": row["username"], "role": row["role"]}

@auth_router.post("/api/auth/logout")
def auth_logout(response: Response):
    response.delete_cookie("wpp_session")
    return {"status": "ok"}

@auth_router.get("/api/auth/users")
def list_users(request: Request):
    user = get_current_user(request)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores.")
    conn = get_db()
    rows = conn.execute("SELECT id, username, role, created_at FROM users ORDER BY id ASC").fetchall()
    conn.close()
    return {"users": [dict(r) for r in rows]}

@auth_router.post("/api/auth/users")
def create_user(req: CreateUserReq, request: Request):
    user = get_current_user(request)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores.")
    uname = req.username.strip()
    role = "admin" if req.role == "admin" else "user"
    if len(uname) < 3 or len(req.password) < 4:
        raise HTTPException(status_code=400, detail="Usuario (min. 3) y contraseña (min. 4) requeridos.")
    pw_hash, salt_hex = hash_password(req.password)
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("INSERT INTO users (username, password_hash, salt, role) VALUES (?, ?, ?, ?)", (uname, pw_hash, salt_hex, role))
            conn.commit()
        except Exception:
            raise HTTPException(status_code=400, detail="Ese nombre de usuario ya existe.")
        finally:
            conn.close()
    return {"status": "ok", "username": uname, "role": role}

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