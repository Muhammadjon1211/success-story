// node tools/seoul-view.cjs public — writes public/seoul-night.svg and public/seoul-day.svg: the Seoul view seen through the office windows.
// One seamless 1200x120 tile (repeats sideways): Bukhansan ridge, Namsan + N Seoul Tower, Lotte World Tower, low city.
const fs = require('fs')
const path = require('path')
const out = process.argv[2]
const W = 1200, H = 120
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// ridge: periodic over the tile so the ends meet
const r = rng(5)
const ridgePts = []
for (let x = 0; x <= W; x += 30) {
  const a = (2 * Math.PI * x) / W
  let y = 62 - 14 * Math.sin(a * 2 + 0.6) - 8 * Math.sin(a * 5 + 1.3) - 5 * Math.sin(a * 9)
  if (x > 0 && x < W) y += (r() - 0.5) * 9 // granite edges
  ridgePts.push(`${x} ${y.toFixed(1)}`)
}
const ridge = `M0 ${H} L${ridgePts.join(' L')} L${W} ${H} Z`

// low city along the bottom
const rc = rng(11)
const blds = []
const wins = []
let x = 0
while (x < W) {
  const w = Math.min(W - x, 18 + rc() * 40)
  const h = 14 + rc() * 30
  blds.push(`<rect x="${x.toFixed(1)}" y="${(H - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`)
  for (let wx = x + 4; wx < x + w - 5; wx += 7) for (let wy = H - h + 5; wy < H - 4; wy += 8) {
    const v = rc()
    if (v < 0.22) wins.push(`<rect class="w${v < 0.05 ? ' b' : ''}" x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="3" height="3.4"/>`)
  }
  x += w + rc() * 3
}

// Namsan hill + N Seoul Tower (x≈300), Lotte World Tower (x≈850)
const T = 300
const namsan = `M${T - 190} ${H} C ${T - 120} 96 ${T - 50} 66 ${T} 64 C ${T + 50} 66 ${T + 120} 96 ${T + 190} ${H} Z`
const tower = [
  `<rect class="t" x="${T - 7}" y="59" width="14" height="7" rx="1.5"/>`,
  `<path class="t" d="M${T - 2.6} 60 L${T - 1.6} 27 L${T + 1.6} 27 L${T + 2.6} 60 Z"/>`,
  `<rect class="t" x="${T - 7}" y="25" width="14" height="3" rx="1"/>`,
  `<rect class="pod" x="${T - 10}" y="15" width="20" height="11" rx="3.5"/>`,
  `<rect class="lit" x="${T - 8}" y="18.5" width="16" height="2.6" rx="1"/>`,
  `<path class="t" d="M${T - 1.4} 15 L${T - 0.4} -6 L${T + 0.4} -6 L${T + 1.4} 15 Z"/>`,
  `<rect class="t" x="${T - 2.6}" y="6" width="5.2" height="2.4" rx="1"/>`,
  `<circle class="beacon" cx="${T}" cy="-5" r="1.6"/>`,
].join('')
const L = 620
const lottePath = `M${L - 20} ${H} C ${L - 18} 80 ${L - 10} 38 ${L - 3.5} 6 L${L} -10 L${L + 3.5} 6 C ${L + 10} 38 ${L + 18} 80 ${L + 20} ${H} Z`
const lotte = [
  `<path class="lt" d="M${L - 20} ${H} C ${L - 18} 80 ${L - 10} 38 ${L - 3.5} 6 L${L} -10 L${L + 3.5} 6 C ${L + 10} 38 ${L + 18} 80 ${L + 20} ${H} Z"/>`,
  `<path class="seam" d="M${L} 0 L${L} ${H}"/>`,
  `<path class="crown" d="M${L - 3.5} 6 L${L} -10 L${L + 3.5} 6 L${L + 1.4} 6 L${L} -3 L${L - 1.4} 6 Z"/>`,
].join('')
const lotteRows = []
for (let y = 14; y < H - 10; y += 6) lotteRows.push(`<rect class="row" x="${L - 20}" y="${y}" width="40" height="1.2"/>`)

const themes = {
  night: { ridge: '#29336a', hill: '#202a5c', t: '#4a5694', pod: '#5a67a8', lit: '#ffd98a', beacon: '#ff5d6c', lt: '#26306a', row: 'rgba(160,205,255,0.28)', seam: 'rgba(190,220,255,0.35)', crown: '#a9d2ff', city: '#141a3f', w: '#ffd98a', wb: '#9fd0ff' },
  day: { ridge: '#a8c2df', hill: '#94b2d3', t: '#7f98bd', pod: '#8ea6c8', lit: '#dfe9f6', beacon: '#ff7b7b', lt: '#93acca', row: 'rgba(255,255,255,0.45)', seam: 'rgba(255,255,255,0.6)', crown: '#c9d9ec', city: '#8ba6c6', w: 'rgba(255,255,255,0.55)', wb: 'rgba(255,255,255,0.75)' },
}
for (const [name, c] of Object.entries(themes)) {
  const css = `.ridge{fill:${c.ridge}}.hill{fill:${c.hill}}.t{fill:${c.t}}.pod{fill:${c.pod}}.lit{fill:${c.lit}}.beacon{fill:${c.beacon}}.lt{fill:${c.lt}}.row{fill:${c.row}}.seam{stroke:${c.seam};stroke-width:.8}.crown{fill:${c.crown}}.city{fill:${c.city}}.w{fill:${c.w}}.w.b{fill:${c.wb}}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -12 ${W} ${H + 12}" width="${W}" height="${H + 12}" preserveAspectRatio="none"><style>${css}</style>` +
    `<path class="ridge" d="${ridge}"/><path class="hill" d="${namsan}"/>${tower}${lotte}<clipPath id="lc"><path d="${lottePath}"/></clipPath><g clip-path="url(#lc)">${lotteRows.join('')}</g>` +
    `<g class="city">${blds.join('')}</g>${name === 'night' ? wins.join('') : wins.filter((_, i) => i % 3 === 0).join('')}</svg>`
  fs.writeFileSync(path.join(out, `seoul-${name}.svg`), svg)
  console.log(name, svg.length, 'bytes')
}
