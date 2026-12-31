# WPP Sniff Explorer

Search a World of Warcraft packet library by expansion, patch, direction, opcode or entity. Open a capture to inspect packets and export filtered results. The interface starts in English and also supports Spanish and French.

**Upgrading an existing server?** [Back up the library and local settings first](#upgrade-an-existing-library). This version stops tracking four runtime files in Git.

<details>
<summary>Preview desktop search and mobile uploads</summary>

<img src="docs/images/search.png" alt="Desktop capture search with expansion filters" width="720">
<img src="docs/images/upload.png" alt="Mobile upload form with validation requirements" width="250">

</details>

## Start with Docker Compose

From the repository root, use Docker with Linux containers and a current Compose plugin. The first build needs internet access and takes a few minutes to compile the [pinned WowPacketParser decoder](https://github.com/TrinityCore/WowPacketParser/tree/ba4741b85cc5eea440e0c7662caea80418241cda). Python, .NET and archive tools are included.

```sh
docker compose up -d --build --wait
docker compose exec web cat /tmp/wpp-setup-token
```

Open [the local portal](http://127.0.0.1:8000), paste the token into **Setup token** and create the owner account. The generated token changes on restart until setup succeeds, then the file disappears.

If you set `WPP_SETUP_TOKEN` yourself, skip the second command and use your value. Docker stores supplied environment variables in the container configuration. Remove the variable after setup and rerun `docker compose up -d --wait`.

The decoder and folders are already configured. Try **Upload** with a small capture, then **Import** and **Search**.

- Compose publishes only on localhost. To change ports, put `WPP_PORT=8080` in `.env`, repeat the first command and open `http://127.0.0.1:8080`.
- The `state` volume holds accounts, settings and indexes under `/var/lib/wpp`. The `captures` volume holds the library under `/captures`. This starts a fresh installation. Your native installation stays separate.
- Stop with `docker compose down`. Restart with `docker compose up -d --wait`. After updating the code, repeat the build command. Back up both volumes with the service stopped. **`docker compose down -v` deletes both volumes.**
- For startup errors, run `docker compose logs --tail 80 web`.

### Use an existing capture folder

Before the first start, optionally create `compose.override.yaml` beside `compose.yaml`. Replace the example path with a dedicated, backed-up directory. The app runs as UID 1654 and needs read and write access. Keep the path in **Settings** set to `/captures`.

```yaml
services:
  web:
    volumes:
      - /absolute/path/to/captures:/captures
```

With this override, `docker compose down -v` leaves the host folder intact but still deletes the named volume holding accounts, settings and indexes.

## Start locally with Python

Use Python 3.10 or newer from the repository root. On Windows, `start.bat` checks dependencies, opens the browser and runs a local server. For an isolated environment, run these commands in PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1 --no-proxy-headers --no-access-log
```

On Linux or macOS, activate with `source .venv/bin/activate`. The web interface needs no build step.

1. Open [the local portal](http://127.0.0.1:8000) and create the owner account.
2. In **Settings**, choose an existing folder dedicated to captures and a separate temporary folder. Use absolute paths on the server. Keep both outside the application tree and separate from each other. The server creates the temporary folder if needed. See [config.example.json](config.example.json).
3. Choose a trusted `WowPacketParser.exe` for binary captures, AWPS and raw SQLite conversion. You can start with WPP text alone. Native 7-Zip speeds up upload compression. A Python fallback is included. Compressed RAR files may need a compatible extraction tool.
4. In **Import**, select files or folders, then choose **Import selected**. **Import new** skips previously processed files. **Reimport folder** refreshes files directly in the current folder. Start with a small sample and check the import summary.
5. In **Search**, select an expansion, then a capture. Try an opcode such as `SMSG_UPDATE_OBJECT` or an entity such as `SpellID: 123`. Combine terms with `AND`, `OR` and `AND NOT`.

## Work with captures

- Supported formats include PKT, BIN, AWPS, WPP text, SQLite (`.db`, `.sqlite`, `.sqlite3`), ZIP, 7z, RAR and gzip. Nested archives retain member paths when indexed.
- Guests can upload up to 50 files per request. Each accepted capture needs at least 100 valid packets. Check the receipt for saved paths and retry only unsaved members. Uploads can be repacked into individual 7z files. Keep the original archive elsewhere.
- Close the capture tool and export a complete SQLite backup before importing. Include all committed data. The server rejects detected journal, WAL and shared-memory companions. **Never discard these files to bypass the check.** An omitted WAL cannot be detected.
- Lightweight search uses indexed entities and opcode summaries. A possible match needs inspection inside the capture. Enable **Index full packet text** to search stored payloads with SQLite FTS5 trigram support. Reimport existing files. Disabling the option removes derived payload rows. Plan extra disk space and protect the database and its backups.
- Packet pages accept up to 64 MiB of payload. Exports stop at 25,000 packets or the 64 MiB budget and report truncation in the file. Narrow filters for larger results.
- Tune parallel parser workers for your hardware. The RAM target guides scheduling. Leave headroom for the OS, decoder processes and temporary files. A fast SSD helps during bulk import.
- Decoded text is kept compressed in the `decoded` folder of the temporary directory, so opening a binary capture does not run WowPacketParser again. It uses up to 5 GiB and removes the least recently used copies first. Set `WPP_DECODED_CACHE_GIB` before launch to change the limit, or `0` to disable it. Moving a capture to quarantine removes its copy.

### Preserve and recover files

Indexing preserves sources by default. **Automatically replace verified raw SQLite captures** applies only to eligible standalone, offline databases. After a successful decode, byte verification, indexing and source checks, the server can remove the standalone file. The adjacent `.zip` contains the PKT and the original database with a `.original` suffix. Extract and rename that member to recover it. Keep independent backups.

**Duplicates** allows cleanup of byte-identical copies while retaining one. Probable matches are for review. **Remove from index only** keeps the source. Disk cleanup moves selected files into `.wpp-quarantine` in the library. Use **Restore** under Cleanup or Duplicates, then import again. Quarantine occupies disk space. Repair writes a separate `_fixed.pkt` and preserves existing copies.

## Run a shared server

These settings apply to native Uvicorn deployments. The included Compose service uses a loopback port and a local HTTP health check. A custom origin or TLS proxy needs a matching health check and explicit container environment settings.

Set environment variables on the server before launching Uvicorn. Use one web worker so authentication throttling, upload slots and library coordination share one process. Parser workers are configured separately. Use the command above behind a local proxy. The Windows launcher always selects local mode.

| Mode | Configuration |
| --- | --- |
| Local | Default `WPP_MODE=local`. Use loopback for the browser and server. Desktop file pickers are local only. |
| Private | Set `WPP_MODE=private` and bind to the intended private interface or use a proxy. Private clients can use a private IP. Set `WPP_ORIGIN` for a hostname. |
| Public | Set `WPP_MODE=public` and an exact HTTPS origin such as `WPP_ORIGIN=https://captures.example.org`. Use TLS directly or at your proxy. |

Set a unique, random `WPP_SETUP_TOKEN` for first setup outside local mode. Supply it on the owner form. Restrict access to setup until the account exists. Generate the token with a password manager, then remove it from the server environment and restart after setup.

For a reverse proxy, set `WPP_TRUSTED_PROXIES` to its actual peer IPs or CIDRs, comma-separated. Preserve the original Host including any port. Overwrite incoming forwarded headers with the correct `X-Forwarded-For` and `X-Forwarded-Proto`. Keep `--no-proxy-headers` so the application can verify the direct peer. Restrict direct backend access. Use HTTPS for shared credentials.

| Role | Access |
| --- | --- |
| Guest | Home, sign-in and capture uploads |
| User | Search, inspect, export, download and use visible programs |
| Admin | Import, repair, quarantine, manage regular users and programs, inspect audits and bans |
| Owner | Manage administrators, server paths, integration credentials and shutdown |

Guest intake is enabled in every mode. Run under a restricted OS account. Apply proxy rate limits, disk quotas and timeouts before opening access. Set positive integer limits at startup.

| Setting | Default | Scope |
| --- | ---: | --- |
| `WPP_MAX_UPLOAD_MIB` | 512 | Entire multipart request including overhead |
| `WPP_UPLOAD_SLOTS` | 2 | Concurrent upload requests |
| `WPP_MAX_EXPANDED_MIB` | 4096 | Total expanded size across one archive tree |
| `WPP_MAX_MEMBERS` | 2048 | Members across that tree |

Uploads require Content-Length. Authentication bodies are limited to 64 KiB. Setup and password login share 12 attempts per minute per client IP or IPv6 /64. The application walks the proxy chain from the right to the first untrusted address. Clients behind a common address share the limit. Restarting clears these in-memory counters.

### Integrations and privacy

- Configure GitHub in owner settings or supply `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Register the origin plus `/api/auth/github/callback`. Set `WPP_GITHUB_SIGNUP=1` only to allow new GitHub-only accounts. Profile changes require a local password. For both sign-in methods, create the local account first, then link GitHub from **My account**.
- Telegram, Discord, custom HTTPS webhooks and automatic indexing after upload start disabled. See [notification defaults](data/notifications.example.json). Testing a channel saves settings and sends a message. Notifications can include filenames and usernames. `WPP_WEBHOOK_HOSTS` restricts custom destinations to an explicit comma-separated list and can allow private hosts.
- Protect `sniffs.db`, its sidecars, `config.json`, `data/` and the capture library with OS permissions. Audit records include addresses, accounts and activity. Define your own retention schedule. Setting `WPP_GEO_API_KEY` enables external IP enrichment. Keep it unset to avoid that disclosure.
- Sign out to revoke the current session. Password changes revoke previous sessions.
- The program catalog starts empty. Add verified links or uploads in **Programs**. Keep uploaded binaries outside the public asset tree.

## Upgrade an existing library

1. Stop the server and all workers. Back up the entire installation and capture library, including SQLite sidecars, local settings, `data/`, `static/programs/`, `corrupt_sniffs.json` and `ram_stats_history.json`. Keep that snapshot outside Git.
2. Install the update in a fresh checkout. Restore private runtime data from the snapshot. In particular, preserve `data/program_dirs.json` for existing program visibility and `data/notifications.json` for integrations. An in-place Git update can remove unchanged tracked copies. Review old program links and unused files privately. Rotate credentials previously committed or exposed.
3. Start locally, sign in again and verify ownership. Legacy owners retain ownership. Where no owner exists, the earliest administrator becomes owner. Use one installation per library. Keep the index paired with its original capture folder.
4. Reimport folders containing older multi-member archives to rebuild precise member names. Check counts, downloads and permissions before enabling shared access. To roll back, stop the server and restore the matching code, data and library snapshot together.

## Development checks

```sh
python -m pip install -r requirements-dev.txt
python -m ruff check --select F821,F823,F811 .
python -m unittest discover -s tests
node --test "tests/*.cjs"
```

CI runs these checks on Windows and Linux with Python 3.10 and 3.14 and Node 24. With Docker running, `python tests/compose_smoke.py` also checks setup, binary decoding, persistence and downloads in a disposable Compose project.

For optional browser checks, install Playwright and Chromium in the virtual environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
python tests/programs_ui.py
```

The smoke test runs a disposable local server and generates a synthetic capture. Pass an output directory to save desktop and mobile screenshots. Restart the server after changing decoder scripts to refresh cached metadata.

## Inicio rápido en español

En Windows, ejecuta `start.bat` y abre [el portal local](http://127.0.0.1:8000). Selecciona **ES**, crea la cuenta propietaria y configura carpetas separadas para capturas y archivos temporales. Para capturas binarias, indica la ruta a `WowPacketParser.exe`. Importa una muestra y verifica los resultados antes de procesar la biblioteca completa.

Antes de actualizar, detén el servidor y guarda una copia de la instalación, la base de datos, la carpeta `data/` y las capturas. Conserva los originales y revisa la cuarentena antes de liberar espacio.
