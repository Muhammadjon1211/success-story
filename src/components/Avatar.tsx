import { useState } from 'react'
import type { Student } from '../data/types'
import { lookOf } from '../lib/toon'

/** Photo when there is one, otherwise the person's cartoon face (same face as their office character). */
export function Avatar({ s }: { s: Student; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (s.photo && !broken) {
    return (
      <img
        className="avatar-img"
        src={s.photo}
        alt={s.fullName}
        draggable={false}
        onError={() => setBroken(true)}
      />
    )
  }
  return <img className="avatar-img toon" src={lookOf(s).avatarUrl} alt={s.fullName} draggable={false} />
}
