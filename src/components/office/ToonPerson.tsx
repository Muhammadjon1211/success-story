import { memo, type CSSProperties } from 'react'
import type { Student } from '../../data/types'
import { lookOf } from '../../lib/toon'

/** Seated cartoon character. Shirt colour comes from the CSS variable --c (the group colour). */
export const ToonPerson = memo(function ToonPerson({ s }: { s: Student }) {
  const look = lookOf(s)
  return (
    <span className="tp" style={{ '--skin': look.skin, '--skin-d': look.skinShade } as CSSProperties}>
      <span className="tp-arm l" />
      <span className="tp-arm r" />
      <span className="tp-body">
        <span className="tp-collar" />
      </span>
      <span className="tp-neck" />
      <span className="tp-headwrap">
        {s.photo ? (
          <span className="tp-photo">
            <img src={s.photo} alt="" draggable={false} />
          </span>
        ) : (
          <svg className="tp-head" viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: look.svg }} />
        )}
      </span>
    </span>
  )
})
