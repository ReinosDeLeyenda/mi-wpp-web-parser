"""Optional Chromium checks with an isolated local Uvicorn server and synthetic data."""
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, url, work, screenshots):
    page = browser.new_page()
    page.set_default_timeout(8000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(url + "/") else r.abort())
    errors, guesses = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda r: errors.append((r.url, r.failure))
            if r.url == url + "/api/auth/status" else None)
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.on("request", lambda r: guesses.append(r.url) if "/ai_guess/" in r.url else None)

    def check(label):
        page.wait_for_selector("body[data-role]")
        page.wait_for_timeout(300)
        assert not page.inner_text("#site-error").strip(), (label, page.inner_text("#site-error"))
        for width, height in [(1366, 768), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(120)
            if page.evaluate("document.documentElement.scrollWidth") > width:
                errors.append(f"{label} overflows at {width}px")
            if screenshots:
                page.screenshot(path=screenshots / f"{label}-{width}.png")
        print(label, page.locator("body").inner_text().replace("\n", " ")[:95], errors[-2:], flush=True)

    page.goto(url)
    page.wait_for_selector("#setup-user")
    assert page.locator("html").get_attribute("lang") == "en"
    check("setup")
    page.fill("#setup-user", "Reviewer")
    page.fill("#setup-email", "review@example.invalid")
    page.fill("#setup-pass", secrets.token_urlsafe(20))
    page.click("#setup button")
    page.wait_for_selector("#save-settings:enabled")
    check("config")
    library = work / "library"
    library.mkdir()
    page.fill("#cfg_sniffs", str(library))
    page.fill("#cfg_temp", str(work / "scratch"))
    page.fill("#cfg_workers", "1")
    with page.expect_response("**/api/settings") as saved:
        page.click("#save-settings")
    assert saved.value.ok
    page.goto(url)
    check("home")
    page.goto(url + "/upload")
    check("upload")
    data = b"ServerToClient: SMSG_TEST (0x10) Time: 01/01/2020 00:00:00.000 Number: 1\nSpellID: 12\n"
    page.set_input_files("#wpp-upload-input", dict(name="demo_12340.txt", mimeType="text/plain", buffer=data * 100))
    with page.expect_response("**/api/upload-sniffs") as upload:
        page.click("#submit-upload")
    assert upload.value.json()["results"][0]["status"] == "accepted"
    page.goto(url + "/search?view=import")
    page.locator(".item-chk").first.check()
    with page.expect_response("**/api/parse-selected", timeout=30000) as parsed:
        page.click("#btn-parse-selected")
    assert parsed.value.ok, parsed.value.text()
    check("import")
    guesses.clear()
    page.goto(url + "/search")
    check("search")
    print("Decoder requests on search", len(guesses))
    assert len(guesses) <= 2
    page.locator(".exp-card:enabled").first.click()
    page.locator("#parsed-files-list .packet-header").first.click()
    page.wait_for_selector("[data-pkt-num] button")
    check("packets")
    with page.expect_download() as download:
        page.click("#btn-download-sniff")
    assert download.value.path().stat().st_size
    rows = page.locator(".filter-row")
    rows.first.locator("select").first.select_option("OPCODE_NAME")
    rows.first.locator("input").fill("SMSG_TEST")
    rows.first.locator("select").last.select_option("OR")
    rows.last.locator("select").first.select_option("")
    rows.last.locator("input").fill("SpellID")
    page.select_option("#direction", "ServerToClient")
    assert "Use AND" in page.inner_text("#site-error")
    assert not page.is_visible("#btn-export-all-opcodes")
    rows.first.locator("select").last.select_option("AND")
    page.wait_for_selector("[data-pkt-num] button")
    assert page.is_visible("#btn-export-all-opcodes")
    for view in ["stats", "duplicates", "junk", "analyze", "audit", "programs", "notifications", "github"]:
        page.goto(url + "/search?view=" + view)
        page.wait_for_selector(f"#{view}-panel")
        check(view)
    page.goto(url + "/search?view=dups")
    page.wait_for_selector("#duplicates-panel")

    folder = library / "order"
    folder.mkdir()
    # All three files round to the same displayed size.
    for name, count in [("a.txt", 140), ("b.txt", 120), ("c.txt", 160)]:
        (folder / name).write_bytes(data * count)
    page.goto(url + "/search?view=import")
    page.get_by_role("button", name="▸ order", exact=True).click()
    selected = page.get_by_role("checkbox", name="a.txt", exact=True)
    selected.check()
    for mode, order in [("size_desc", "cab"), ("size_asc", "bac"), ("name_asc", "abc")]:
        page.select_option("#cfg-sort-sniffs", mode)
        files = page.locator(".item-chk").evaluate_all("boxes => boxes.map(box => box.value)")
        assert files == [os.path.join("order", letter + ".txt") for letter in order]
        assert selected.is_checked()
    assert not errors, errors


def main():
    screenshots = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        for item in ["static", "logos"]:
            shutil.copytree(ROOT / item, work / item, ignore=shutil.ignore_patterns("programs"))
        for filename in ["wow_versions.json", "index.html", "search.html", "upload.html"]:
            shutil.copy(ROOT / filename, work)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = {k: v for k, v in os.environ.items() if not k.startswith(("GITHUB_", "WPP_"))}
        env.update(PYTHONPATH=str(ROOT), WPP_MODE="local")
        proc = subprocess.Popen([os.getenv("WPP_TEST_PYTHON", sys.executable), "-m", "uvicorn", "app:app",
                                 "--host", "127.0.0.1", "--port", str(port), "--no-access-log",
                                 "--no-proxy-headers"], cwd=work, env=env)
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch()
                for _ in range(100):
                    with socket.socket() as sock:
                        if not sock.connect_ex(("127.0.0.1", port)):
                            break
                    time.sleep(.1)
                exercise(browser, url, work, screenshots)
                browser.close()
        finally:
            proc.terminate()
            proc.wait(timeout=10)


if __name__ == "__main__":
    main()
