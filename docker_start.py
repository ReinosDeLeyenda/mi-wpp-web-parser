"""Initialize an empty Docker volume before starting the single web worker."""
import os
import secrets
from pathlib import Path

import uvicorn

from routers.private_data import save_json


def main():
    os.umask(0o077)
    Path("/tmp/wpp").mkdir(exist_ok=True)
    config = Path(os.environ["WPP_STATE_DIR"]) / "config.json"
    if not config.exists():
        save_json(config, {
            "wpp_path": "/opt/wpp/WowPacketParser",
            "sniffs_dir": "/captures",
            "temp_dir": "/tmp/wpp",
            "workers": 1,
            "max_ram_gb": 2,
        })

    # The app opens the database and reads config at import time.
    from app import app
    from routers.auth_routes import needs_owner

    token_file = Path("/tmp/wpp-setup-token")
    token_file.unlink(missing_ok=True)
    token = os.environ.pop("WPP_SETUP_TOKEN", "")
    if needs_owner():
        if not token:
            token = secrets.token_urlsafe(24)
            with token_file.open("x") as output:
                output.write(token + "\n")
            app.state.setup_token_file = token_file
        app.state.setup_token = token
    uvicorn.run(app, host="0.0.0.0", port=8000, workers=1, proxy_headers=False, access_log=False)


if __name__ == "__main__":
    main()
