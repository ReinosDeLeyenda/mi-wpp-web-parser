"""Server-side access policy for the local, private and public deployments."""

import ipaddress
import math
import os
from collections import OrderedDict, deque
from threading import Lock
from time import monotonic

from fastapi import Request
from fastapi.responses import JSONResponse, RedirectResponse
from starlette.concurrency import run_in_threadpool
from starlette.routing import compile_path

from audit_logger import extract_client_ip, is_request_banned, trusted_proxy

GUEST, USER, ADMIN, OWNER = range(4)
ROLES = {"user": USER, "admin": ADMIN, "owner": OWNER}
_auth_windows = OrderedDict()
_auth_lock = Lock()


def auth_retry_after(client):
    """Reserve a login/setup attempt before parsing the request or running a password hash."""
    client = ipaddress.ip_address(client)
    if client.version == 6:
        # Privacy addresses in one subnet share the same budget.
        client = client.ipv4_mapped or ipaddress.IPv6Network((int(client), 64), strict=False)
    with _auth_lock:
        now = monotonic()
        attempts = _auth_windows.setdefault(client, deque())
        _auth_windows.move_to_end(client)
        if len(_auth_windows) > 4096:
            _auth_windows.popitem(last=False)
        while attempts and attempts[0] <= now - 60:
            attempts.popleft()
        if len(attempts) >= 12:
            return math.ceil(attempts[0] + 60 - now)
        attempts.append(now)
        return 0


# Key by matched route template so a new action needs an explicit permission.
POLICY = {
    GUEST: {
        "GET": {"/", "/upload", "/favicon.ico", "/api/auth/status", "/api/auth/github/login", "/api/auth/github/callback", "/api/wowee-worldmap-img", "/api/wowee-npc-portrait", "/api/wmo-texture", "/api/db-status", "/api/wowee-npc-mesh"},
        "POST": {
            "/api/release-capture","/api/auth/setup", "/api/auth/login", "/api/auth/logout", "/api/upload-sniffs"},
    },
    USER: {
        "GET": {
            "/search", "/stats", "/tools", "/duplicates", "/junk", "/analyze", "/audit", "/import", "/programs", "/config", "/notifications", "/github", "/map", "/world-db", "/pools-editor", "/timeline", "/waypoints", "/api/versions", "/api/packet-raw-hex", "/api/ai-guessed-catalog",
            "/api/export-opcode", "/api/opcode-suggestions", "/api/expansion-counts",
            "/api/patch-counts", "/api/search-files", "/api/packets", "/api/capture-summary", "/api/capture-waypoints", "/api/capture-gameobjects", "/api/gameobject-expansions", "/api/global-gameobjects", "/api/gameobjects/index-status", "/api/world-db/browse-sql", "/api/world-db/sources", "/api/world-db/compare-spawns", "/api/world-db/compare-waypoints", "/api/world-db/compare-gossips", "/api/world-db/import-status/{job_id}", "/api/indexed-captures", "/api/capture-gossip", "/api/capture-creature-timeline", "/api/wmo-room", "/api/wowee-worldmap-meta", "/api/wowee-worldmap-img", "/api/resolve-names", "/api/capture-summary", "/api/capture-waypoints", "/api/capture-gameobjects", "/api/gameobject-expansions", "/api/global-gameobjects", "/api/gameobjects/index-status", "/api/world-db/browse-sql", "/api/world-db/compare-spawns", "/api/world-db/compare-waypoints", "/api/world-db/compare-gossips", "/api/world-db/import-status/{job_id}", "/api/indexed-captures", "/api/capture-gossip", "/api/resolve-names", "/api/stats",
            "/api/export-unparsed", "/api/download/{file_id}", "/api/programs", "/api/programs/browse-local-folder",
            "/api/programs/{prog_id}/download",
        },
        "POST": {"/api/auth/update-profile", "/api/programs/{prog_id}/track-download", "/api/gameobjects/index-bg", "/api/world-db/browse-sql", "/api/world-db/upload-sql", "/api/programs/batch-wow-binaries", "/api/programs/batch-wow-binaries-local", "/api/programs/preview-wow-binaries-local", "/api/programs/preview-wow-binaries", "/api/programs/commit-wow-binaries-local", "/api/programs/check-wow-hashes"},
    },
    ADMIN: {
        "GET": {
            "/api/auth/users", "/api/settings", "/api/progress", "/api/local-sniffs",
            "/api/junk-files", "/api/quarantine", "/api/duplicates", "/api/corrupt-sniffs", "/api/system-stats", "/api/small-sniffs", "/api/capture-summary", "/api/capture-waypoints", "/api/capture-gameobjects", "/api/gameobject-expansions", "/api/global-gameobjects", "/api/gameobjects/index-status", "/api/world-db/browse-sql", "/api/world-db/compare-spawns", "/api/world-db/compare-waypoints", "/api/world-db/compare-gossips", "/api/world-db/import-status/{job_id}", "/api/indexed-captures", "/api/capture-gossip", "/api/resolve-names",
            "/api/build-stats", "/api/compare-builds", "/api/small-sniffs", "/api/unknown-build-sniffs", "/api/timeout-sniffs", "/api/export-stats-html", "/api/error-breakdown",
            "/api/build-opcodes-progress/{build}", "/api/build-opcodes/{build}",
            "/api/build-opcode-example", "/api/compare-builds", "/api/export-build-examples/{build}",
            "/api/build-opcode-examples", "/api/audit-stats",
        },
        "POST": {
            "/api/auth/users", "/api/parse", "/api/parse-selected", "/api/parse-all",
            "/api/cancel-parse", "/api/repair-corrupt", "/api/delete-files-batch",
            "/api/delete-junk-files", "/api/restore-file", "/api/delete-error-sniff", "/api/auto-sort-unparsed", "/api/delete-small-sniffs-batch",
            "/api/reset-ram-stats", "/api/force-parse-timeout", "/api/reparse-build/{build}", "/api/move-sniff-file", "/api/auto-sort-unparsed", "/api/compare-builds", "/api/diagnose-sniff", "/api/gameobjects/index-bg", "/api/world-db/browse-sql", "/api/world-db/upload-sql",
            "/api/export-guessed-examples", "/api/audit-bans", "/api/programs", "/api/programs/browse-local-folder", "/api/programs/batch", "/api/program-dirs",
        },
        "PUT": {"/api/programs/{prog_id}", "/api/program-dirs/{dir_id}"},
        "DELETE": {
            "/api/auth/users/{user_id}", "/api/files/{file_id}", "/api/audit-bans/{ban_id}",
            "/api/programs/{prog_id}", "/api/program-dirs/{dir_id}",
        },
        "PATCH": {"/api/files/{file_id}/expansion"},
    },
    OWNER: {
        "GET": {
            "/api/browse-file", "/api/browse-folder", "/api/notifications",
            "/docs", "/redoc", "/docs/oauth2-redirect", "/openapi.json",
        },
        "POST": {
            "/api/settings", "/api/shutdown", "/api/graceful-shutdown",
            "/api/notifications", "/api/notifications/test", "/api/auth/github/config",
            "/api/open-sniffs-folder", "/api/open-folder",
        },
    },
}
PERMISSIONS = {(method, route): level for level, by_method in POLICY.items()
               for method, routes in by_method.items() for route in routes}


DYNAMIC = [(method, compile_path(route)[0], level) for (method, route), level in PERMISSIONS.items()
           if "{" in route]


def deployment_mode():
    return os.getenv("WPP_MODE", "local").lower()


def request_origin(request: Request):
    """Validate the client network and Host before trusting browser origins or redirects."""
    mode = deployment_mode()
    client = ipaddress.ip_address(extract_client_ip(request))
    host = request.url.hostname
    if not host or request.url.username or request.url.password:
        return None
    scheme = request.url.scheme
    if request.client and trusted_proxy(request.client.host):
        scheme = request.headers.get("x-forwarded-proto", scheme)
    if scheme not in {"http", "https"}:
        return None
    origin = f"{scheme}://{request.headers['host'].lower()}"
    configured = os.getenv("WPP_ORIGIN", "").lower().rstrip("/")
    if configured and origin != configured:
        return None
    if mode == "public":
        return origin if configured and scheme == "https" else None
    if mode == "local":
        if any(h in request.headers for h in ("forwarded", "x-forwarded-for", "x-real-ip", "cf-connecting-ip")):
            return None
        return origin if client.is_loopback and host in {"localhost", "127.0.0.1", "::1"} else None
    if mode == "private" and client.is_private:
        if configured or host == "localhost" or ipaddress.ip_address(host).is_private:
            return origin
    return None


async def access_guard(request: Request, call_next):
    from routers.auth_routes import get_current_user

    def deny(status, detail):
        return JSONResponse({"detail": detail}, status_code=status)

    try:
        origin = request_origin(request)
    except (ValueError, KeyError):
        origin = None
    if not origin:
        return deny(403, "Address not permitted by the deployment configuration.")
    request.state.origin = origin
    if request.method not in {"GET", "HEAD"} and (
        request.headers.get("origin", origin) != origin
        or request.headers.get("sec-fetch-site", "same-origin") not in {"same-origin", "none"}
    ):
        return deny(403, "Use the same origin for this action.")

    banned, _ = await run_in_threadpool(is_request_banned, request)
    if banned:
        return deny(403, "Access denied.")
    path = request.url.path
    if path.startswith(("/static/", "/static/maps/", "/logos/")):
        # Old installations stored program binaries under a publicly mounted directory.
        parts = path.split("/")[2:]
        if ("\\" in path or ":" in path or any(p in {"", ".", ".."} for p in parts)
                or (len(parts) > 1 and not (
                    (parts[0] in {"ai_guess", "i18n", "modules"} and parts[-1].endswith(".js"))
                    or (parts[0] == "maps" and parts[-1].lower().endswith((".png", ".jpg", ".jpeg", ".webp")))
                ))):
            return deny(404, "File not found.")
        return await call_next(request)

    path = path.rstrip("/") or "/"
    method = "GET" if request.method == "HEAD" else request.method
    required = PERMISSIONS.get((method, path))
    if required is None:
        required = next((level for verb, pattern, level in DYNAMIC
                         if verb == method and pattern.fullmatch(path)), None)
    if required is None:
        return deny(403, "Route unavailable.")
    if method == "POST" and path.startswith("/api/auth/"):
        sizes = request.headers.getlist("content-length")
        if not sizes and path == "/api/auth/logout":
            sizes = ["0"]
        if (len(sizes) != 1 or not sizes[0].isdecimal() or len(sizes[0]) > 19
                or "transfer-encoding" in request.headers):
            return deny(411, "A known request size is required.")
        if int(sizes[0]) > 64 * 1024:
            return deny(413, "Authentication request exceeds 64 KiB.")
        if path in {"/api/auth/login", "/api/auth/setup"}:
            delay = auth_retry_after(extract_client_ip(request))
            if delay:
                response = deny(429, "Too many sign-in attempts. Try again in a minute.")
                response.headers["Retry-After"] = str(delay)
                return response
    if deployment_mode() != "local" and path in {
        "/api/browse-file", "/api/browse-folder", "/api/open-folder", "/api/open-sniffs-folder",
    }:
        return deny(403, "Desktop actions require local mode.")
    if required:
        user = await run_in_threadpool(get_current_user, request)
        if not user:
            if path in {"/search", "/stats", "/tools", "/duplicates", "/junk", "/analyze", "/audit", "/import", "/programs", "/config", "/notifications", "/github", "/map", "/world-db", "/timeline", "/waypoints"}:
                return RedirectResponse("/?login=1", status_code=302)
            return deny(401, "Sign in to continue.")
        if ROLES.get(user["role"], GUEST) < required:
            return deny(403, "Insufficient permissions.")

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["X-Frame-Options"] = "DENY"
    if path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

PERMISSIONS.update({
    ("POST", "/api/world-db/sources"): ADMIN,
    ("DELETE", "/api/world-db/sources/{source_id}"): ADMIN,
    ("POST", "/api/world-db/test"): ADMIN,
})
PERMISSIONS.update({
    ("GET", "/api/world-db/pools/search"): ADMIN,
    ("GET", "/api/world-db/pools/next-id"): ADMIN,
    ("GET", "/api/world-db/pools/spawns/area"): ADMIN,
    ("GET", "/api/world-db/pools/{pool_entry}"): ADMIN,
    ("POST", "/api/world-db/pools/generate-sql"): ADMIN,
})

DYNAMIC[:] = [
    (method, compile_path(route)[0], level)
    for (method, route), level in PERMISSIONS.items()
    if "{" in route
]

