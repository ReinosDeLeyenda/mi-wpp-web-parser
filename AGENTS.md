# Repository Guidelines

## Project Structure

- `app.py` initializes FastAPI and registers routes from `routers/`. Put endpoint changes in the relevant module, such as `routers/search_routes.py`.
- `parser_engine.py` coordinates sniff processing and indexing. Keep format-specific conversion and archive handling in `parsers/`. Use `database.py` for SQLite access and local settings.
- `index.html`, `upload.html`, and `search.html` serve the landing, upload, and search pages. Shared JavaScript and CSS live in `static/`. Group opcode scripts by version, build, and direction, as in `static/ai_guess/V3/47720/CMSG/OP_12676.js`.

## Local Development

Use Python 3.10+ in a virtual environment. Run commands from the repository root so the app can resolve relative paths.

- `python -m pip install -r requirements.txt` installs the Python dependencies.
- `python -m uvicorn app:app --host 127.0.0.1 --port 8000` starts the server at `http://127.0.0.1:8000`. On Windows, `start.bat` also opens the browser. Frontend assets need no build step.

Before parsing binary captures, use the settings UI to select `WowPacketParser.exe`, the sniff directory, and a temporary directory with ample free space. For manual setup, create `config.json` from `config.example.json` and edit the paths before startup.

Keep `config.json`, `sniffs.db`, and generated dumps out of commits. Store captures outside the repository because Git does not ignore `.pkt` files.

## Coding Style

Use four spaces, `snake_case` functions, `PascalCase` classes, and `UPPER_CASE` constants in Python. Use `camelCase` for JavaScript functions and match the file’s indentation. Update `static/i18n_dict.js` when changing translated labels. No project-wide formatter or linter is configured.

## Testing

The repository has no automated test suite or coverage threshold. Run `python -m compileall -q app.py audit_logger.py database.py parser_engine.py parsers routers` to catch Python syntax errors.

- As a signed-out visitor, verify that `/` and `/upload` load and `/search` redirects to `/?login=1`.
- For parser changes, index the same small, sanitized capture on the base branch and your branch. Search for a known opcode, compare packet counts, and explain any intended differences in the pull request.

## Commits and Pull Requests

Follow the short, imperative subjects common in recent history, such as `add failed connection logs`. Keep each commit focused. In pull requests, explain the behavior change, link relevant issues, and list the checks you ran. Include screenshots for visible UI changes.
