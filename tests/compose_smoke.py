"""Optional end-to-end check using its own disposable Compose project."""
import os
import secrets
import subprocess
from io import BytesIO
from pathlib import Path

import httpx2
from py7zr import SevenZipFile
from py7zr.io import BytesIOFactory


def main():
    project = "wpp-smoke-" + secrets.token_hex(6)
    env = dict(os.environ, WPP_PORT="0", WPP_SETUP_TOKEN="")

    def compose(*args):
        return subprocess.check_output(
            ["docker", "compose", "-p", project, "-f", "compose.yaml", *args],
            cwd=Path(__file__).resolve().parents[1], env=env, text=True,
        ).strip()

    def client():
        address = compose("port", "web", "8000")
        assert address.startswith("127.0.0.1:")
        return httpx2.Client(base_url="http://" + address, timeout=60, trust_env=False)

    owner = {"username": "Reviewer", "email": "qa@example.invalid", "password": secrets.token_urlsafe()}
    sample = b"Time: 1670000000000;OpcodeValue: 477;Packet: 01000000\n" * 100
    token_path = "/tmp/wpp-setup-token"
    try:
        compose("up", "--build", "-d", "--wait")
        assert compose("exec", "-T", "web", "id", "-u") != "0"
        token = compose("exec", "-T", "web", "cat", token_path)
        with client() as web:
            for module in ("i18n/core", "modules/explorer", "modules/telemetry/stats_cards"):
                web.get(f"/static/{module}.js").raise_for_status()
            assert web.post("/api/auth/setup", json=owner).status_code == 403
            invalid = dict(owner, setup_token=token, password="short")
            assert web.post("/api/auth/setup", json=invalid).status_code == 400
            assert compose("exec", "-T", "web", "cat", token_path) == token
            web.post("/api/auth/setup", json=dict(owner, setup_token=token)).raise_for_status()
            compose("exec", "-T", "web", "test", "!", "-e", token_path)
            config = web.get("/api/settings").raise_for_status().json()
            assert config["sniffs_dir"] == "/captures"
            web.post("/api/settings", json=dict(config, workers=2)).raise_for_status()
            upload = web.post("/api/upload-sniffs", files={"files": ("sample_12340.awps", sample)})
            name, = upload.raise_for_status().json()["results"][0]["saved_as"]
            parsed = web.post("/api/parse", params={"filename": name})
            assert parsed.raise_for_status().json()["packets_imported"] == 100

        compose("up", "--force-recreate", "-d", "--wait")
        compose("exec", "-T", "web", "test", "!", "-e", token_path)
        with client() as web:
            web.post("/api/auth/login", json=owner).raise_for_status()
            assert web.get("/api/settings").json()["workers"] == 2
            row, = web.get("/api/search-files").json()["files"]
            packets = web.get("/api/packets", params={"file_id": row["id"], "opcode": "SMSG_PONG"})
            assert packets.raise_for_status().json()["total_matched"] == 100
            download = web.get(f"/api/download/{row['id']}").raise_for_status()
            files = BytesIOFactory(len(sample) + 1)
            with SevenZipFile(BytesIO(download.content)) as archive:
                archive.extractall(factory=files)
            assert files.get("sample_12340.awps").read() == sample
    finally:
        compose("down", "--volumes", "--rmi", "local")


if __name__ == "__main__":
    main()
