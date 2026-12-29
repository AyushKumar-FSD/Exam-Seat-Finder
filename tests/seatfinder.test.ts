import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seed, upgradeDemo } from '../lib/seed'
import {
  allocate,
  available,
  hallOf,
  notifyChanges,
  seatIssues,
  seatName,
  sessionsByPriority,
  ticket,
  validate,
} from '../lib/model'
import { importStudents, studentColumns, qr } from '../lib/files'
import ExcelJS from 'exceljs'

const sample = seed()
const usn = sample.students[0].id
test('the workspace survives a JSON round trip with complete published sessions', () => {
  const db = validate(JSON.parse(JSON.stringify(sample)))
  assert.equal(db.students.length, 500)
  assert.equal(db.exams.length, 12)
  assert.equal(db.exams.filter((e) => e.published).length, 11)
  for (const e of db.exams.filter((e) => e.published)) {
    assert.equal(Object.keys(e.seats).length, 500)
    for (const student of db.students) {
      const { hall, n } = e.seats[student.id]
      assert.ok(available(hallOf(db, hall), n, student))
    }
  }
  assert.equal(seatName(db.halls[0], 18), 'C04')
})
test('demo students have distinct subjects across all sessions, including the draft', () => {
  assert.equal(usn, 'DEMO-CS001')
  assert.equal(sample.students[0].name, 'Aryan Kumar')
  const names = new Map(sample.subjects.map((s) => [s.id, s.name]))
  for (const { id } of sample.students) {
    const papers = sample.exams.map((e) => names.get(e.papers[id]))
    assert.equal(new Set(papers).size, sample.exams.length)
  }
})
test('existing samples keep their seats, attendance and edits when the profile and papers change', () => {
  const oldId = 'NNM24CS000'
  const db = validate(
    JSON.parse(JSON.stringify(sample).replaceAll(usn, oldId).replaceAll('Aryan Kumar', 'Alex Kumar')),
  )
  db.subjects = db.subjects.filter((s) => Number(s.id.slice(2)) <= 506)
  for (let i = 6; i < 12; i++) db.exams[i].papers = { ...db.exams[i - 6].papers }
  db.exams[11].papers[db.students[1].id] = 'EC501'
  db.issues.push({ from: oldId, text: oldId + ' Alex Kumar', at: 'today', closed: false })
  db.log.push({ text: oldId + ' updated attendance', at: 'today' })
  const before = db.exams[6].seats[oldId]
  const attendance = db.exams[6].attendance[oldId]
  assert.ok(upgradeDemo(db))
  assert.equal(JSON.stringify(db).includes(oldId), false)
  assert.deepEqual(db.students[0], sample.students[0])
  assert.deepEqual(db.exams[6].seats[usn], before)
  assert.equal(db.exams[6].attendance[usn], attendance)
  assert.equal(db.exams[11].papers[db.students[1].id], 'EC501')
  assert.deepEqual(db.issues[0].text, usn + ' Aryan Kumar')
  assert.equal(db.issues[0].from, usn)
  assert.ok(db.notices.some((n) => n.to === usn))
  assert.deepEqual(
    db.exams.map((e) => e.papers[usn]),
    sample.exams.map((e) => e.papers[usn]),
  )
  assert.equal(upgradeDemo(db), false)
})
test('session menus show current and upcoming exams before recent history', () => {
  const at = (start: string) => ({ ...sample.exams[0], date: '2026-12-01', start, minutes: 60 })
  const list = [at('08:00'), at('14:00'), at('10:00'), at('09:00')]
  const order = (hour: string) => sessionsByPriority(list, new Date('2026-12-01T' + hour)).map((e) => e.start)
  assert.deepEqual(order('10:00'), ['10:00', '14:00', '09:00', '08:00'])
  assert.deepEqual(order('15:00'), ['14:00', '10:00', '09:00', '08:00'])
  assert.equal(list[0].start, '08:00')
})
test('strict allocation separates identical papers and reports insufficient seats', () => {
  const e = structuredClone(sample.exams[0])
  e.rule = 'Strict'
  e.seats = allocate(sample, e, e.rule)
  assert.deepEqual(seatIssues(sample, e), { errors: [], missing: [], neighbors: 0 })
  e.rooms = [sample.halls[0].id]
  for (const id of Object.keys(e.papers)) e.papers[id] = 'CS501'
  e.seats = allocate(sample, e, e.rule)
  const result = seatIssues(sample, e)
  assert.equal(result.neighbors, 0)
  assert.ok(result.missing.length > 470)
})
test('emergency move preserves other seats and invalidates only changed references', async () => {
  const db = structuredClone(sample)
  const e = db.exams[0]
  const closed = e.rooms[0]
  const kept = Object.fromEntries(Object.entries(e.seats).filter(([, s]) => s.hall !== closed))
  const changed = { ...e, rooms: db.halls.map((h) => h.id).filter((h) => h !== closed) }
  changed.seats = allocate(db, changed, e.rule, kept)
  assert.equal(seatIssues(db, changed).missing.length, 0)
  assert.notEqual(ticket(changed.seats[usn]), ticket(e.seats[usn]))
  assert.ok((await qr(ticket(changed.seats[usn]))).startsWith('data:image/png;base64,'))
  for (const [id, seat] of Object.entries(kept)) assert.deepEqual(changed.seats[id], seat)
  db.notices = []
  notifyChanges(db, e, changed)
  assert.equal(db.notices.length, 41)
  assert.ok(db.notices.every((n) => !kept[n.to]))
})
test('invalid backups cannot introduce duplicate desks, blocked seats or missing data', () => {
  const db = structuredClone(sample)
  const e = db.exams[0]
  const a = e.seats[usn]
  const b = e.seats[db.students[1].id]
  a.hall = b.hall
  a.n = b.n
  assert.throws(() => validate(db), /share/)
  a.n = 42
  assert.throws(() => validate(db), /unavailable/)
  delete e.seats[usn]
  assert.throws(() => validate(db), /unassigned/)
  assert.throws(() => validate({ ...db, version: 1 }), /version/)
})
test('back-to-back exams work, overlaps for students, halls and invigilators fail', () => {
  const db = structuredClone(sample)
  const a = db.exams[0],
    b = db.exams[1]
  b.date = a.date
  b.start = '12:30'
  assert.doesNotThrow(() => validate(db))
  b.start = '12:29'
  assert.throws(() => validate(db), /student already/)
  const extra = { ...db.students[0], id: 'NEW01' }
  db.students.push(extra)
  db.exams[1] = { ...b, published: false, papers: { NEW01: 'CS501' }, seats: {}, rooms: ['A-101'], duty: {} }
  assert.throws(() => validate(db), /hall is booked/)
  db.exams[1].rooms = ['C-105']
  db.exams[1].duty = { 'C-105': 'INV101' }
  assert.throws(() => validate(db), /invigilator/)
})
test('CSV preview catches duplicate USNs, departments and malformed accessible flags', async () => {
  const csv = [
    studentColumns.join(','),
    'NEW1,Jay,CSE,2,A,No',
    'new1,Jay,CSE,2,B,No',
    'NEW3,Jay,Missing,2,A,Yes',
    'NEW4,Jay,CSE,2,A,YesNo',
  ].join('\n')
  const list = await importStudents(new File([csv], 'sample.csv'), sample)
  assert.deepEqual(
    list.map((row) => !!row.error),
    [false, true, true, true],
  )
  assert.equal(sample.students.length, 500)
  await assert.rejects(importStudents(new File(['wrong,headers'], 'bad.csv'), sample), /template/)
})
test('Excel student workbooks can be imported', async () => {
  const book = new ExcelJS.Workbook()
  book.addWorksheet('Students').addRows([studentColumns, ['TEST1', 'Example', 'CSE', 4, 'B', 'Yes']])
  const rows = await importStudents(new File([await book.xlsx.writeBuffer()], 'students.xlsx'), sample)
  assert.equal(rows[0].error, '')
  assert.equal(rows[0].student?.accessible, true)
})
test('the guide sample fits three students in one hall with accessible and separated desks', async () => {
  const db = structuredClone(sample)
  const csv = readFileSync('samples/students.csv', 'utf8')
  const rows = await importStudents(new File([csv], 'students.csv'), db)
  assert.deepEqual(rows.map((row) => row.error), ['', '', ''])
  db.students.push(...rows.map((row) => row.student!))
  const exam = db.exams[0]
  exam.papers = { DEMO001: 'CS501', DEMO002: 'EC501', DEMO003: 'CS501' }
  exam.rooms = ['A-101']
  exam.duty = { 'A-101': 'INV101' }
  exam.rule = 'Strict'
  exam.seats = allocate(db, exam, exam.rule)
  validate(db)
  const hall = hallOf(db, 'A-101')
  assert.deepEqual(rows.map(({ id }) => seatName(hall, exam.seats[id].n)), ['A02', 'A01', 'A04'])
})
