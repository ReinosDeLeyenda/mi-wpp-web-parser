"""Offline browser check. Run python tests/programs_ui.py with Playwright Chromium installed."""

from pathlib import Path

from playwright.sync_api import sync_playwright


STATIC = Path(__file__).resolve().parents[1] / "static"


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(4000)
    page.route("**/*", lambda route: route.fulfill(
        content_type="text/html",
        body="""<main class="workspace"><section class="panel" id="programs-panel">
                <div id="programs-grid" style="display:grid"></div></section></main>""",
    ))
    page.goto("https://programs.test/search?view=programs")
    for sheet in ["portal.css", "styles.css"]:
        page.add_style_tag(path=STATIC / sheet)
    for script in ["es.js", "en.js", "fr.js", "core.js"]:
        page.add_script_tag(path=STATIC / "i18n" / script)
    page.add_script_tag(content="""
        const translate = WPP_I18N.t;
        const byId = id => document.getElementById(id);
        const calls = [];
        let rejectSave = true, delayLoad = false, rejectLoad;
        const data = {
            user: {role: 'owner'}, can_manage_dirs: true,
            directories: [
                {id:'dir', name:'Folder', visibility:'user', can_manage:true},
                {id:'nested', name:'Child', parent_id:'dir', visibility:'user', can_manage:true}
            ],
            programs: [
                {id:'local', name:"A & <b> 'tool'", visibility:'owner', can_manage:true,
                 download_url:'/api/programs/local/download'},
                {id:'link', name:'Download', visibility:'user', can_manage:true,
                 download_url:'https://example.test/tools?q=1&v=2'},
                {id:'invalid', name:'Unsupported', download_url:'mailto:info@example.test'}
            ]
        };
        const api = async (path, opts) => {
            if (delayLoad) return new Promise((_, reject) => {rejectLoad = reject});
            if (path === '/api/programs' && !opts.method) return structuredClone(data);
            if (rejectSave && opts.method === 'PUT') throw new Error('Try again');
            calls.push([path, opts.method, opts.body && Object.fromEntries(opts.body)]);
            return {};
        };
        localStorage.setItem('wpp_programs_cache_v3', 'stale');
        document.addEventListener('click', e => {if (e.target.matches('a')) e.preventDefault()});
    """)
    page.add_script_tag(path=STATIC / "programs_manager.js")
    page.evaluate("loadProgramsPanel()")
    assert page.evaluate("localStorage.getItem('wpp_programs_cache_v3')") is None
    assert page.locator("h3").nth(1).inner_text() == "A & <b> 'tool'"
    assert page.locator("a").count() == 2
    local = page.locator("a[download]")
    assert local.get_attribute("href") == "/api/programs/local/download"
    local.click()
    external = page.locator("a[target=_blank]")
    assert external.get_attribute("rel") == "noopener noreferrer"
    external.click()
    assert page.evaluate("calls") == [["/api/programs/link/track-download", "POST", None]]
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.get_by_role("button", name="Edit", exact=True).first.click()
    assert page.locator("select[name=parent_id] option").count() == 1
    page.get_by_role("button", name="Cancel").click()
    page.locator("dialog").wait_for(state="detached")
    page.get_by_role("button", name="Edit", exact=True).nth(1).click()
    assert page.locator("input[name=url]").input_value() == ""
    page.locator("input[name=name]").fill("Updated title")
    page.get_by_role("button", name="Save").click()
    assert page.get_by_role("alert").inner_text() == "Try again"
    assert page.locator("input[name=name]").input_value() == "Updated title"
    page.evaluate("rejectSave = false")
    page.get_by_role("button", name="Save").click()
    page.locator("dialog").wait_for(state="detached")
    path, method, fields = page.evaluate("calls.at(-1)")
    assert (path, method) == ("/api/programs/local", "PUT")
    assert fields["visibility"] == "owner" and fields["name"] == "Updated title"
    assert "file" not in fields and not fields.get("url")

    page.evaluate("""async () => {
        delayLoad = true;
        const previous = loadProgramsPanel();
        delayLoad = false;
        WPP_I18N.setLang('es');
        data.user.role = 'user';
        data.can_manage_dirs = false;
        data.directories = [];
        data.programs = [{...data.programs[1], can_manage:false}];
        await loadProgramsPanel();
        rejectLoad(new Error('Stale response'));
        await previous;
    }""")
    assert page.locator("h3").all_text_contents() == ["Download"]
    assert page.locator("button").all_text_contents() == [page.evaluate("translate('Refresh')")]
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width in [390, 1366]:
            check(browser.new_page(viewport={"width": width, "height": 844}))
        browser.close()
