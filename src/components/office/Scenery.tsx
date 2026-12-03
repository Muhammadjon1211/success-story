import { memo, useMemo } from 'react'
import { mulberry32 } from '../../lib/utils'

/* ---------------- sky (fixed behind the scrolling world) ---------------- */

function starShadows(seed: number, n: number) {
  const r = mulberry32(seed)
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (0.35 + r() * 0.65).toFixed(2)
    out.push(`${(r() * 100).toFixed(2)}vw ${(r() * 140).toFixed(2)}vh 0 ${r() < 0.12 ? 1 : 0}px rgba(255,255,255,${a})`)
  }
  return out.join(',')
}

interface Bld { x: number; w: number; h: number; wins: { x: number; y: number; lit: boolean }[] }

function makeSkyline(seed: number, height: number, minH: number) {
  const r = mulberry32(seed)
  const W = 1800
  const out: Bld[] = []
  let x = -10
  while (x < W) {
    const w = 46 + r() * 90
    const h = height * (minH + r() * (1 - minH))
    const wins: Bld['wins'] = []
    const cols = Math.floor((w - 12) / 13)
    const rows = Math.floor((h - 18) / 17)
    for (let c = 0; c < cols; c++) {
      for (let k = 0; k < rows; k++) {
        const v = r()
        if (v < 0.45) wins.push({ x: x + 8 + c * 13, y: height - h + 12 + k * 17, lit: v < 0.2 })
      }
    }
    out.push({ x, w, h, wins })
    x += w + r() * 10
  }
  return { W, out }
}

const Skyline = memo(function Skyline({ seed, height, minH, cls }: { seed: number; height: number; minH: number; cls: string }) {
  const { W, out } = useMemo(() => makeSkyline(seed, height, minH), [seed, height, minH])
  return (
    <svg className={`skyline ${cls}`} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      {out.map((b, i) => (
        <g key={i}>
          <rect className="sk-b" x={b.x} y={height - b.h} width={b.w} height={b.h} />
          {i % 3 === 0 && <rect className="sk-roof" x={b.x + b.w * 0.3} y={height - b.h - 10} width={b.w * 0.2} height={10} />}
          {b.wins.map((w, j) => (
            <rect key={j} className={w.lit ? 'sk-w lit' : 'sk-w'} x={w.x} y={w.y} width={6} height={8} />
          ))}
        </g>
      ))}
    </svg>
  )
})

export const Sky = memo(function Sky() {
  const stars = useMemo(() => [starShadows(7, 110), starShadows(19, 90)], [])
  return (
    <div className="sky" aria-hidden>
      <div className="sky-grad day" />
      <div className="sky-grad night" />
      <div className="par" data-depth="0.05">
        <div className="stars s1" style={{ boxShadow: stars[0] }} />
        <div className="stars s2" style={{ boxShadow: stars[1] }} />
        <div className="shooting" />
      </div>
      <div className="par" data-depth="0.08">
        <div className="sun"><span /></div>
        <div className="moon"><i /><i /><i /></div>
      </div>
      <div className="par" data-depth="0.15">
        <div className="cloud c1" /><div className="cloud c2" /><div className="cloud c3" />
        <div className="birds"><i /><i /><i /></div>
        <div className="plane"><i /></div>
      </div>
      <div className="par" data-depth="0.25">
        <div className="cloud c4" /><div className="cloud c5" />
      </div>
      <div className="par skyline-wrap back" data-depth="0.32"><Skyline seed={3} height={460} minH={0.35} cls="back" /></div>
      <div className="par skyline-wrap front" data-depth="0.5"><Skyline seed={11} height={330} minH={0.25} cls="front" /></div>
      <div className="haze" />
    </div>
  )
})

/* ---------------- street (scrolls with the building) ---------------- */

export const Street = memo(function Street({ width, buildingWidth }: { width: number; buildingWidth: number }) {
  const props = useMemo(() => {
    const out: { kind: 'tree' | 'lamp' | 'bench'; x: number; v: number }[] = []
    const half = buildingWidth / 2
    const mid = width / 2
    const r = mulberry32(42)
    for (const side of [-1, 1]) {
      let d = half + 150
      let i = 0
      while (d < mid + 80) {
        const kind = i % 3 === 1 ? 'lamp' : i % 5 === 3 ? 'bench' : 'tree'
        out.push({ kind, x: mid + side * d, v: r() })
        d += kind === 'lamp' ? 120 : 150 + r() * 60
        i++
      }
    }
    // two lamps by the entrance
    out.push({ kind: 'lamp', x: mid - 140, v: 0.5 }, { kind: 'lamp', x: mid + 140, v: 0.5 })
    return out
  }, [width, buildingWidth])

  return (
    <div className="street" aria-hidden>
      <div className="sidewalk" />
      <div className="road">
        <div className="lane" />
        <div className="car car-a"><span className="cabin" /><span className="wheel w1" /><span className="wheel w2" /><span className="head" /><span className="tail" /></div>
        <div className="car car-b"><span className="cabin" /><span className="wheel w1" /><span className="wheel w2" /><span className="head" /><span className="tail" /></div>
        <div className="car car-c taxi"><span className="taxi-sign" /><span className="cabin" /><span className="wheel w1" /><span className="wheel w2" /><span className="head" /><span className="tail" /></div>
      </div>
      <div className="ground" />
      {props.map((p, i) =>
        p.kind === 'tree' ? (
          <div key={i} className={p.v < 0.7 ? 'tree cherry' : 'tree'} style={{ left: p.x, '--s': 0.8 + p.v * 0.45, '--sway': `${3 + p.v * 3}s` } as React.CSSProperties}>
            <span className="crown" />
            <span className="trunk" />
          </div>
        ) : p.kind === 'lamp' ? (
          <div key={i} className="lamp-post" style={{ left: p.x }}>
            <span className="lp-cone" />
            <span className="lp-head" />
            <span className="lp-pole" />
          </div>
        ) : (
          <div key={i} className="bench" style={{ left: p.x }} />
        ),
      )}
    </div>
  )
})
