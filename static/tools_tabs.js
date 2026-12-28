window.addEventListener('DOMContentLoaded', async () => {
    const auth = await portalReady;
    if (!auth?.authenticated) return;
    const pages = {
        search: ['Explore captures', runSearch],
        stats: ['Statistics', loadGlobalStats, 'tools-quick-tabs'],
        programs: ['Programs', loadProgramsPanel],
    };
    if (WPP_ADMIN) Object.assign(pages, {
        import: ['Import', loadLocalSniffs],
        duplicates: ['Duplicates', checkDuplicates, 'tools-quick-tabs'],
        analyze: ['Diagnostics', loadAnalyzeSniffsPanel, 'tools-quick-tabs'],
        audit: ['Audit', loadAuditStats, 'tools-quick-tabs'],
        junk: ['Cleanup', loadJunkManager, 'tools-quick-tabs']
    });
    if (WPP_OWNER) Object.assign(pages, {
        config: ['Settings', loadSettings, 'cfg-subtabs-bar'],
        notifications: ['Notifications', loadNotificationsConfig, 'cfg-subtabs-bar'],
        github: ['GitHub', () => configureGitHub(auth), 'cfg-subtabs-bar']
    });
    const route = new URLSearchParams(location.search).get('view');
    const requested = route === 'dups' ? 'duplicates' : route;
    const view = Object.hasOwn(pages, requested) ? requested : 'search';
    const [title, load, tabs] = pages[view];
    const current = tabs === 'tools-quick-tabs' ? 'stats' : view;
    const target = current === 'search' ? '/search' : '/search?view=' + current;
    document.querySelector(`#site-header nav a[href="${target}"]`)?.setAttribute('aria-current', 'page');
    if (tabs) {
        byId(tabs).classList.remove('hidden');
        byId(tabs).querySelector(`a[href="/search?view=${view}"]`)?.setAttribute('aria-current', 'page');
    }
    if (view !== 'search') byId('btn-back-home').hidden = false;
    byId('view-title').textContent = title;
    document.title = translate(title) + ' · WoW Packet Parser';
    try {
        byId(view + '-panel').classList.remove('hidden');
        if (view === 'import' || view === 'config') refreshTelemetryGauges();
        await load();
    } catch (err) {
        byId('site-error').textContent = err.message;
    }
});
