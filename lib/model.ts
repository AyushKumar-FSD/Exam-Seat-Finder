import { z } from 'zod'

const label = z.string().trim().min(1).max(100)
const id = z.string().regex(/^[A-Z0-9][A-Z0-9-]{0,29}$/, 'Use uppercase letters, digits or hyphens')
const desk = z.number().int().min(1).max(400)
export const studentSchema = z.object({
  id,
  name: label,
  dept: label,
  semester: z.number().int().min(1).max(12),
  section: label,
  accessible: z.boolean(),
})
const hallSchema = z.object({
  id,
  block: label,
  floor: z.number().int().min(0).max(30),
  rows: z.number().int().min(1).max(20),
  cols: z.number().int().min(1).max(20),
  blocked: z.array(desk),
  accessible: z.array(desk),
})
const seatSchema = z.object({ hall: id, n: desk, token: z.string().regex(/^[a-zA-Z0-9-]{12,64}$/) })
const examSchema = z.object({
  id,
  date: z.iso.date(),
  start: z.iso.time({ precision: -1 }),
  minutes: z.number().int().min(15).max(480),
  papers: z.record(id, id),
  rooms: z.array(id),
  published: z.boolean(),
  rule: z.enum(['Sequential', 'Alternate', 'Strict']),
  seats: z.record(id, seatSchema),
  duty: z.record(id, id),
  attendance: z.record(id, z.enum(['Present', 'Absent'])),
})
export const dbSchema = z.object({
  version: z.literal(2),
  students: z.array(studentSchema),
  halls: z.array(hallSchema),
  exams: z.array(examSchema),
  subjects: z.array(z.object({ id, name: label })),
  staff: z.array(z.object({ id, name: label })),
  departments: z.array(label),
  buildings: z.array(label),
  notices: z.array(z.object({ to: label, text: z.string().max(500), at: label, read: z.boolean() })),
  issues: z.array(
    z.object({ from: label, text: z.string().min(1).max(500), at: label, closed: z.boolean() }),
  ),
  log: z.array(z.object({ text: z.string().max(500), at: label })),
})
export type DB = z.infer<typeof dbSchema>
export type Student = DB['students'][number]
export type Exam = DB['exams'][number]
export type Hall = DB['halls'][number]
export type Seat = z.infer<typeof seatSchema>
export type Role = 'Student' | 'Admin' | 'Invigilator'
export type Profile = { role: Role; id: string }
export const key = 'esf_workspace_v2'
export const uniqueId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(9)), (n) => n.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
export const dateKey = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
export const asDate = (e: Exam) => new Date(e.date + 'T' + e.start)
export const ends = (e: Exam) => new Date(+asDate(e) + e.minutes * 60000)
export const clock = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const times = (e: Exam) => clock(asDate(e)) + ' – ' + clock(ends(e))
export const fmt = (
  day: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
) => new Date(day + 'T12:00').toLocaleDateString('en-GB', options)
export const dateOrder = (a: Exam, b: Exam) => +asDate(a) - +asDate(b)
export function sessionsByPriority(exams: Exam[], now: Date) {
  const ordered = [...exams].sort(dateOrder)
  return [...ordered.filter((e) => ends(e) > now), ...ordered.filter((e) => ends(e) <= now).reverse()]
}
export const overlaps = (a: Exam, b: Exam) => a.id !== b.id && asDate(a) < ends(b) && asDate(b) < ends(a)
export const ticket = (s: Seat) => 'ESF2-' + s.token
export const cap = (h: Hall) => h.cols * h.rows
export const seatName = (h: Hall, n: number) =>
  String.fromCharCode(65 + Math.floor((n - 1) / h.cols)) + String(((n - 1) % h.cols) + 1).padStart(2, '0')
export const hallOf = (db: DB, code: string) => db.halls.find((h) => h.id === code)!
export const subject = (db: DB, code: string) => db.subjects.find((x) => x.id === code)?.name || code
export const codes = (e: Exam) => [...new Set(Object.values(e.papers))]
export const examLabel = (e: Exam) => fmt(e.date) + ' · ' + clock(asDate(e)) + ' · ' + codes(e).join(', ')
export const who = (db: DB, p: Profile) =>
  p.role === 'Admin'
    ? 'Ananya Rao'
    : (p.role === 'Student' ? db.students : db.staff).find((s) => s.id === p.id)?.name
export const available = (h: Hall, n: number, student: Student) =>
  n >= 1 && n <= cap(h) && !h.blocked.includes(n) && h.accessible.includes(n) === student.accessible
export function notify(db: DB, to: string, text: string) {
  db.notices.unshift({ to, text, at: new Date().toISOString(), read: false })
}
export function notifyChanges(db: DB, old: Exam, next: Exam) {
  for (const [id, s] of Object.entries(next.seats)) {
    const prev = old.seats[id]
    if (!old.published || !prev || prev.token !== s.token) {
      const h = hallOf(db, s.hall)
      notify(
        db,
        id,
        `${next.papers[id]} · ${fmt(next.date)} — Seat ${old.published ? 'updated' : 'published'} for ${h.block}, Hall ${h.id}, ${seatName(h, s.n)}.`,
      )
    }
  }
}
function assert(ok: unknown, message: string) {
  if (!ok) throw new Error(message)
}
function distinct(list: string[], key: string) {
  assert(new Set(list.map((x) => x.toUpperCase())).size === list.length, `Duplicate ${key}.`)
}
export function seatIssues(db: DB, e: Exam) {
  const errors: string[] = []
  const held = new Map<string, string>()
  const byId = new Map(db.students.map((s) => [s.id, s]))
  for (const [usn, s] of Object.entries(e.seats)) {
    const student = byId.get(usn)
    const hall = hallOf(db, s.hall)
    if (!student || !e.papers[usn] || !hall || !e.rooms.includes(s.hall) || !available(hall, s.n, student)) {
      errors.push(`${usn} has an invalid or unavailable desk.`)
      continue
    }
    const k = s.hall + '/' + s.n
    if (held.has(k)) errors.push(`${usn} and ${held.get(k)} share ${s.hall} / ${seatName(hall, s.n)}.`)
    held.set(k, usn)
  }
  const missing = Object.keys(e.papers).filter((id) => !e.seats[id])
  let neighbors = 0
  for (const [usn, s] of Object.entries(e.seats)) {
    const hall = hallOf(db, s.hall)
    if (!hall) continue
    for (const n of [(s.n - 1) % hall.cols ? s.n - 1 : 0, s.n - hall.cols]) {
      const other = held.get(s.hall + '/' + n)
      if (other && e.papers[other] === e.papers[usn]) neighbors++
    }
  }
  if (e.rule === 'Strict' && neighbors)
    errors.push(`${neighbors} adjacent pairs are taking the same subject.`)
  return { errors, missing, neighbors }
}
export function validate(input: unknown) {
  const parsed = dbSchema.safeParse(input)
  if (!parsed.success) {
    const problem = parsed.error.issues[0]
    throw new Error(`${problem.path.join('.')}: ${problem.message}`)
  }
  const db = parsed.data
  distinct(db.departments, 'department')
  distinct(db.buildings, 'building')
  distinct(
    [...db.students, ...db.staff, { id: 'ADMIN' }].map((s) => s.id),
    'account ID',
  )
  distinct(
    db.halls.map((h) => h.id),
    'hall ID',
  )
  distinct(
    db.exams.map((e) => e.id),
    'session ID',
  )
  distinct(
    db.subjects.map((s) => s.id),
    'subject code',
  )
  const ids = new Set(db.students.map((s) => s.id))
  assert(!ids.has('ALL') && !db.staff.some((s) => s.id === 'ALL'), 'ALL is reserved for announcements.')
  const tokens = new Set<string>()
  for (const s of db.students) assert(db.departments.includes(s.dept), `Unknown department for ${s.id}.`)
  for (const h of db.halls) {
    assert(db.buildings.includes(h.block), 'This building is in use or missing.')
    const tagged = [...h.blocked, ...h.accessible]
    assert(
      new Set(tagged).size === tagged.length && tagged.every((n) => n <= cap(h)),
      'Invalid desk selection.',
    )
  }
  for (const e of db.exams) {
    assert(
      Number.isFinite(+asDate(e)) && dateKey(ends(e)) === e.date,
      'An exam must finish on the same date.',
    )
    const registrations = Object.keys(e.papers)
    assert(registrations.length && e.rooms.length, 'Choose at least one student and hall.')
    assert(
      registrations.every((id) => ids.has(id)),
      'A registered student is missing.',
    )
    assert(
      codes(e).every((c) => db.subjects.some((s) => s.id === c)),
      'Unknown subject.',
    )
    assert(
      e.rooms.every((r) => hallOf(db, r)),
      'A scheduled hall is missing.',
    )
    distinct(e.rooms, 'scheduled hall')
    distinct(Object.values(e.duty), 'invigilator in one session')
    for (const [r, i] of Object.entries(e.duty))
      assert(e.rooms.includes(r) && db.staff.some((x) => x.id === i), 'Unknown duty assignment.')
    for (const s of Object.values(e.seats)) {
      assert(!tokens.has(s.token), 'Seat references must be unique.')
      tokens.add(s.token)
    }
    assert(
      Object.keys(e.attendance).every((k) => e.seats[k] && e.published),
      'Attendance requires a published seat.',
    )
    const { errors, missing } = seatIssues(db, e)
    assert(!errors.length, errors[0])
    assert(!e.published || !missing.length, 'Resolve all unassigned seats before publishing.')
    for (const other of db.exams.filter((o) => overlaps(e, o))) {
      if (registrations.some((u) => other.papers[u]))
        throw new Error('A student already has an exam at this time.')
      if (e.rooms.some((r) => other.rooms.includes(r)))
        throw new Error('A hall is booked for an overlapping exam.')
      if (Object.values(e.duty).some((i) => Object.values(other.duty).includes(i)))
        throw new Error('An invigilator is already on duty at this time.')
    }
  }
  return db
}

// Preserve unaffected placements during an emergency. Only place the remaining students.
export function allocate(db: DB, e: Exam, rule: Exam['rule'], keep: Exam['seats'] = {}) {
  const seats = { ...keep }
  const held = new Map(Object.entries(seats).map(([id, s]) => [s.hall + '/' + s.n, id]))
  const students = db.students.filter((s) => e.papers[s.id] && !seats[s.id])
  const groups = new Map<string, Student[]>()
  for (const s of students) {
    const k = e.papers[s.id] + ':' + s.dept + ':' + s.accessible
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(s)
  }
  const dept = new Map(db.students.map((s) => [s.id, s.dept]))
  for (const code of e.rooms) {
    const h = hallOf(db, code)
    for (let n = 1; n <= cap(h); n++) {
      if (held.has(code + '/' + n) || h.blocked.includes(n)) continue
      const neighbors = [(n - 1) % h.cols ? n - 1 : 0, n % h.cols ? n + 1 : 0, n - h.cols, n + h.cols]
        .map((k) => held.get(code + '/' + k))
        .filter((id): id is string => !!id)
      let best: Student[] | undefined,
        score = -Infinity
      for (const group of groups.values()) {
        const s = group[0]
        if (!s || !available(h, n, s)) continue
        if (rule === 'Sequential') {
          best = group
          break
        }
        const same = neighbors.filter((id) => e.papers[id] === e.papers[s.id]).length
        if (rule === 'Strict' && same) continue
        const penalty = neighbors.filter((id) => dept.get(id) === s.dept).length
        const value = group.length - same * 100000 - penalty * 10000
        if (value > score) {
          best = group
          score = value
        }
      }
      if (!best) continue
      const student = best.shift()!
      seats[student.id] = { hall: code, n, token: uniqueId() }
      held.set(code + '/' + n, student.id)
    }
  }
  return seats
}
