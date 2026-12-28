/* Counts the type sizes, weights, tracking, corners, spacing and contrast actually used on screen. */
window.__measure = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), qa = s => [...document.querySelectorAll(s)]
  const T = { size: {}, weight: {}, track: {}, radius: {}, pad: {}, gap: {}, height: {}, upper: {}, icon: {}, stroke: {}, low: {} }
  const put = (k, v, e) => { const o = (T[k][v] ||= { n: 0, eg: '' }); o.n++; if (!o.eg) o.eg = (e.className?.baseVal ?? e.className ?? e.tagName).toString().slice(0, 24) + ' ' + (e.textContent || '').trim().slice(0, 22) }
  const rgb = c => (c.match(/[\d.]+/g) || []).map(Number), lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const back = e => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length === 3 || c[3] === 1) return c.slice(0, 3) } return [250, 250, 251] }
  const read = () => qa('.app *').forEach(e => {
    if (!e.offsetWidth && !(e instanceof SVGElement)) return
    const s = getComputedStyle(e)
    if (e.tagName === 'svg') { const b = e.getBoundingClientRect(); if (e.classList.contains('lucide')) { put('icon', Math.round(b.width), e.parentElement); put('stroke', e.getAttribute('stroke-width'), e.parentElement) } return }
    if (e instanceof SVGElement || e.closest('.cv')) return
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (own) {
      put('size', s.fontSize, e); put('weight', s.fontWeight, e)
      if (s.letterSpacing !== 'normal' && parseFloat(s.letterSpacing)) put('track', `${s.fontSize} ${s.letterSpacing}`, e)
      if (s.textTransform === 'uppercase') put('upper', e.textContent.trim().slice(0, 20), e)
      const c = rgb(s.color), a = lum(c.slice(0, 3)), b = lum(back(e)), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      if (r < 4.5 && !e.closest(':disabled')) put('low', `${r.toFixed(1)} ${s.color}`, e)
    }
    if (parseFloat(s.borderTopLeftRadius) && (s.borderTopWidth !== '0px' || rgb(s.backgroundColor)[3] !== 0)) put('radius', s.borderTopLeftRadius, e)
    for (const k of ['paddingTop', 'paddingLeft', 'marginTop', 'marginBottom']) { const v = parseFloat(s[k]); if (v && v % 4) put('pad', `${k} ${s[k]}`, e) }
    if (s.display.includes('flex') || s.display.includes('grid')) { const v = parseFloat(s.rowGap) || 0, w = parseFloat(s.columnGap) || 0; for (const g of new Set([v, w])) if (g && g % 4) put('gap', g + 'px', e) }
    if (e.tagName === 'BUTTON' || e.tagName === 'LABEL') put('height', Math.round(e.offsetHeight) + 'px', e)
  })
  for (const h of ['#home-in-all', '#home-rj-all', '#home-in-all-community', '#states-in-all-all', '#states-in-all-audit', '#state-mh-all', '#funnel-in-rape-attrition', '#funnel-in-all-capacity', '#funnel-in-all-updates', '#law-in-all-all', '#notes-in-all']) { location.hash = h; await wait(120); read() }
  const top = (o, m = 14) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1].n - a[1].n).slice(0, m).map(([k, v]) => [k, `${v.n} (${v.eg})`]))
  return Object.fromEntries(Object.entries(T).map(([k, o]) => [k, { kinds: Object.keys(o).length, ...top(o) }]))
}
