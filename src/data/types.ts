export interface Socials {
  /** "@handle" or full t.me URL */
  telegram?: string
  /** handle or full URL */
  instagram?: string
  /** full URL or the part after linkedin.com/in/ */
  linkedin?: string
  /** "@channel" or full URL */
  youtube?: string
}

export interface Student {
  id: string
  fullName: string
  nickname: string
  group: string
  /** missing = no data yet */
  birthYear?: number
  /** worked out by the server from birthYear */
  age?: number
  birthCity?: string
  /** URL or a path under /public, e.g. "/photos/john.jpg". Initials are shown when missing. */
  photo?: string
  interviews?: number
  offers?: number
  /** YYYY-MM-DD */
  courseFinishedAt?: string
  /** YYYY-MM-DD: places the person on the timeline */
  hiredAt: string
  /** worked out by the server from the two dates */
  daysToHire?: number
  company?: string
  role?: string
  socials: Socials
  /** for the cartoon face: set by the admin, or guessed by the server from the name */
  gender: 'male' | 'female'
  /** true while gender is the server's guess */
  genderAuto?: boolean
}
