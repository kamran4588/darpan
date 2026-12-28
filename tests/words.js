/* Counts the words a person sees on each screen, menu excluded. Works on the old and the new build. */
window.__words = async () => {
  const w = ms => new Promise(r => setTimeout(r, ms)), out = {}
  const count = () => { const n = e => e.innerText.split(/\s+/).filter(x => /[A-Za-z]{2}/.test(x)).length; return [document.querySelector('.frame') || document.querySelector('.body'), document.querySelector('.frame') ? null : document.querySelector('.drawer')].filter(Boolean).reduce((a, e) => a + n(e), 0) }
  for (const [k, h] of [['Home', '#home-in-all'], ['Home, a state chosen', '#home-rj-all'], ['Audit watchlist', '#states-in-all-audit'], ['State page', '#state-mh-all'], ['Funnel', '#funnel-in-rape-attrition'], ['Capacity gaps', '#funnel-in-all-capacity'], ['2026 updates', '#funnel-in-all-updates'], ['Clauses', '#law-in-all-all']]) { location.hash = h; await w(120); out[k] = count() }
  location.hash = '#home-in-acid'; await w(80); const page = count(); [...document.querySelectorAll('nav button')].find(b => b.getAttribute('aria-label') === 'Field intake').click(); await w(120); const d = document.querySelector('.drawer'); out['Field intake'] = d.innerText.split(/\s+/).filter(x => /[A-Za-z]{2}/.test(x)).length
  return out
}
