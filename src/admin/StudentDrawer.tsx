import { motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Student } from '../data/types'
import { ApiError, api, emptyForm, toForm, type StudentForm } from './api'

interface Props {
  student: Student | null
  groups: string[]
  onClose: () => void
  onSaved: (s: Student, isNew: boolean) => void
  onAuthError: (err: unknown) => void
}

export function StudentDrawer({ student, groups, onClose, onSaved, onAuthError }: Props) {
  const [initial] = useState<StudentForm>(() => (student ? toForm(student) : emptyForm))
  const [form, setForm] = useState<StudentForm>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const uploaded = useRef<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const isNew = !student
  const thisYear = new Date().getFullYear()

  const set = (k: keyof StudentForm) => (e: { target: { value: string } }) => {
    const v = e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors(({ [k]: _drop, ...rest }) => rest)
  }

  /** photos uploaded in this form that did not end up saved */
  const discard = (keep?: string) => {
    for (const url of uploaded.current) if (url !== keep) void api.discardUpload(url).catch(() => {})
    uploaded.current = []
  }

  const dirty = (Object.keys(form) as (keyof StudentForm)[]).some((k) => form[k] !== initial[k])

  const close = () => {
    if (saving) return
    if (dirty && !window.confirm('Discard your changes?')) return
    discard()
    onClose()
  }

  /** a stray click outside never throws away typed values */
  const closeFromOutside = () => {
    if (!dirty) close()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setFormError('')
    try {
      const { url } = await api.upload(file)
      uploaded.current.push(url)
      setForm((f) => ({ ...f, photo: url }))
      setErrors(({ photo: _drop, ...rest }) => rest)
    } catch (err) {
      onAuthError(err)
      setErrors((e) => ({ ...e, photo: (err as Error).message }))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving || uploading) return
    setSaving(true)
    setFormError('')
    try {
      const saved = isNew ? await api.create(form) : await api.update(student.id, form)
      discard(saved.photo)
      onSaved(saved, isNew)
    } catch (err) {
      onAuthError(err)
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields)
      setFormError((err as Error).message)
      setSaving(false)
    }
  }

  const field = (k: keyof StudentForm, label: string, extra: Partial<React.InputHTMLAttributes<HTMLInputElement>> = {}, hint?: ReactNode) => (
    <label className={`field${errors[k] ? ' has-error' : ''}`}>
      <span>
        {label}
        {extra.required && <i aria-hidden> *</i>}
      </span>
      <input value={form[k]} onChange={set(k)} {...extra} />
      {errors[k] ? <small className="err">{errors[k]}</small> : hint ? <small>{hint}</small> : null}
    </label>
  )

  return (
    <div className="drawer-root">
      <motion.div className="drawer-backdrop" onClick={closeFromOutside} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.form
        className="drawer"
        onSubmit={submit}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 36 }}
        noValidate
      >
        <header className="drawer-head">
          <h2>{isNew ? 'Add person' : `Edit ${student.fullName}`}</h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="drawer-body">
          <section className="photo-row">
            <div className={`photo-box${form.photo ? ' has' : ''}`}>
              {form.photo ? <img src={form.photo} alt="" /> : <span>No photo</span>}
              {uploading && <span className="photo-busy"><span className="boot-spinner" /></span>}
            </div>
            <div className="photo-actions">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
              <button type="button" className="btn" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {form.photo ? 'Change photo' : 'Upload photo'}
              </button>
              {form.photo && (
                <button type="button" className="btn ghost" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>Remove</button>
              )}
              <small className={errors.photo ? 'err' : ''}>{errors.photo ?? 'JPG, PNG or WebP, up to 5 MB. Without a photo a cartoon face is drawn.'}</small>
            </div>
          </section>

          <fieldset>
            <legend>Person</legend>
            {field('fullName', 'Full name', { required: true, autoFocus: isNew })}
            <div className="grid-2">
              {field('nickname', 'Nickname', { required: true }, 'Shown as MIT-A4 (John)')}
              {field('group', 'Group', { required: true, list: 'group-options', placeholder: 'MIT-A4' })}
            </div>
            <datalist id="group-options">
              {groups.map((g) => <option key={g} value={g} />)}
            </datalist>
            <div className="grid-2">
              {field('birthYear', 'Birth year', { type: 'number', min: thisYear - 100, max: thisYear - 10, inputMode: 'numeric', placeholder: String(thisYear - 22) },
                /^\d{4}$/.test(form.birthYear) ? `Age ${thisYear - Number(form.birthYear)}` : 'Age is counted from this. Empty = no data yet')}
              {field('city', 'City', { placeholder: 'Where they work, e.g. Seoul' }, 'Empty = no data yet')}
            </div>
            <label className={`field${errors.gender ? ' has-error' : ''}`}>
              <span>Cartoon face</span>
              <select className="select" value={form.gender} onChange={set('gender')}>
                <option value="">Auto (from the name){student?.genderAuto ? `: ${student.gender === 'female' ? 'female' : 'male'}` : ''}</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              {errors.gender ? <small className="err">{errors.gender}</small> : <small>Used when there is no photo</small>}
            </label>
          </fieldset>

          <fieldset>
            <legend>Career</legend>
            <div className="grid-2">
              {field('courseFinishedAt', 'Finished the course', { type: 'date' }, 'Empty = no data yet')}
              {field('hiredAt', 'Got the job', { required: true, type: 'date' })}
            </div>
            <div className="grid-2">
              {field('interviews', 'Interviews taken', { type: 'number', min: 0, inputMode: 'numeric' })}
              {field('offers', 'Offers received', { type: 'number', min: 0, inputMode: 'numeric' })}
            </div>
            <div className="grid-2">
              {field('role', 'Role', { placeholder: 'Frontend Developer' })}
              {field('company', 'Company')}
            </div>
          </fieldset>

          <fieldset>
            <legend>Links</legend>
            <div className="grid-2">
              {field('telegram', 'Telegram', { placeholder: '@username' })}
              {field('instagram', 'Instagram', { placeholder: 'username' })}
              {field('linkedin', 'LinkedIn', { placeholder: 'profile link or name' })}
              {field('youtube', 'YouTube', { placeholder: '@channel' })}
            </div>
          </fieldset>
        </div>

        <footer className="drawer-foot">
          {formError && <p className="form-error">{formError}</p>}
          <div className="drawer-buttons">
            <button type="button" className="btn" onClick={close} disabled={saving}>Cancel</button>
            <button className="btn primary" disabled={saving || uploading}>
              {saving ? 'Saving…' : isNew ? 'Add person' : 'Save changes'}
            </button>
          </div>
        </footer>
      </motion.form>
    </div>
  )
}
