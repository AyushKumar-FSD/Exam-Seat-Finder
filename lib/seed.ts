import { DB, Exam, allocate, dateKey, uniqueId, validate, notify } from './model'

const demo = { id: 'DEMO-CS001', name: 'Aryan Kumar' }
const sampleIds = [demo.id, 'NNM24CS317', 'NNM24CS309', 'NNM24CS777', 'NNM24CS399']
const courses = [
  [
    'Data Structures & Algorithms',
    'Database Management Systems',
    'Operating Systems',
    'Computer Networks',
    'Software Engineering',
    'Computer Architecture',
    'Discrete Mathematics',
    'Object-Oriented Programming',
    'Web Technologies',
    'Theory of Computation',
    'Digital Logic Design',
    'Compiler Design',
  ],
  [
    'Digital Electronics',
    'Signal Processing',
    'Embedded Systems',
    'Communication Systems',
    'Microcontrollers',
    'Circuit Theory',
    'Analog Electronics',
    'Electromagnetic Theory',
    'Network Analysis',
    'Control Systems',
    'Electronic Measurements',
    'VLSI Design',
  ],
  [
    'Thermodynamics',
    'Engineering Mechanics',
    'Fluid Mechanics',
    'Machine Design',
    'Robotics',
    'Heat Transfer',
    'Strength of Materials',
    'Manufacturing Processes',
    'Engineering Drawing',
    'Material Science',
    'Kinematics of Machines',
    'Industrial Engineering',
  ],
  [
    'Structural Engineering',
    'Surveying',
    'Soil Mechanics',
    'Concrete Technology',
    'Transportation Systems',
    'Environmental Engineering',
    'Building Materials',
    'Hydraulics',
    'Engineering Geology',
    'Construction Management',
    'Structural Mechanics',
    'Water Resources Engineering',
  ],
]
const prefixes = ['CS', 'EC', 'ME', 'CE']
const subjects = () =>
  courses.flatMap((set, g) => set.map((name, i) => ({ name, id: prefixes[g] + (501 + i) })))

export const departments = ['CSE', 'ECE', 'ME', 'CE', 'ISE', 'AIML']
const first = [
  'Diya',
  'Rahul',
  'Sneha',
  'Rohan',
  'Kavya',
  'Arjun',
  'Neha',
  'Ishaan',
  'Aditi',
  'Nikhil',
  'Maya',
  'Aditya',
  'Priya',
  'Kiran',
  'Anika',
  'Riya',
  'Vikram',
  'Sanjay',
  'Naina',
  'Dev',
  'Tanvi',
  'Siddharth',
  'Manisha',
  'Neil',
  'Ananya',
]
const last = [
  'Sharma',
  'Verma',
  'Patel',
  'Mehta',
  'Rao',
  'Kumar',
  'Bhat',
  'Gupta',
  'Das',
  'Reddy',
  'Iyer',
  'Singh',
  'Jain',
  'Naik',
  'Kapoor',
  'Joshi',
  'Shetty',
  'Hegde',
  'Menon',
  'Pai',
]
const buildings = ['Aryabhata Block', 'Bose Block', 'Chandra Block']

// Older samples reused six papers. Only update their original session/code pairs.
export function upgradeDemo(db: DB) {
  const firstStudent = db.students[0]
  if (!db.exams.some((e) => e.id === 'EX100') || !db.exams.some((e) => e.id === 'EX106')) return false
  let changed = false
  // Identify the original sample by its place in the roster without shipping the former USN.
  if (
    firstStudent &&
    /^NNM24CS\d{3}$/.test(firstStudent.id) &&
    !sampleIds.includes(firstStudent.id) &&
    (db.students[1]?.id === sampleIds[1] || /^A\w+ Kumar$/.test(firstStudent.name))
  ) {
    const { id, name } = firstStudent
    const accounts = new Set([...db.students, ...db.staff].map((s) => s.id))
    let next = demo.id
    for (let n = 2; accounts.has(next); n++) next = demo.id + '-' + n
    firstStudent.id = next
    firstStudent.name = demo.name
    for (const exam of db.exams) {
      for (const records of [exam.papers, exam.seats, exam.attendance]) {
        if (Object.hasOwn(records, id)) {
          records[next] = records[id]
          delete records[id]
        }
      }
    }
    for (const notice of db.notices) if (notice.to === id) notice.to = next
    for (const issue of db.issues) if (issue.from === id) issue.from = next
    for (const entry of [...db.log, ...db.issues, ...db.notices]) {
      entry.text = entry.text.replaceAll(id, next).replaceAll(name, demo.name)
    }
    changed = true
  }

  const catalog = subjects()
  for (let index = 6; index < 12; index++) {
    const exam = db.exams.find((e) => e.id === 'EX' + (100 + index))
    if (!exam) continue
    for (const prefix of prefixes) {
      const old = prefix + (501 + index - 6)
      const paper = catalog.find((s) => s.id === prefix + (501 + index))!
      if (db.subjects.some((s) => s.id === paper.id) || !Object.values(exam.papers).includes(old)) continue
      db.subjects.push(paper)
      for (const id of Object.keys(exam.papers)) {
        if (exam.papers[id] === old) exam.papers[id] = paper.id
      }
      changed = true
    }
  }
  if (changed) validate(db)
  return changed
}

export function seed(): DB {
  const db: DB = {
    version: 2,
    departments: [...departments],
    buildings: [...buildings],
    students: Array.from({ length: 500 }, (_, i) => ({
      id: sampleIds[i] || 'NNM24' + departments[i % 6] + (1000 + i),
      name: i === 0 ? demo.name : first[(i - 1) % 25] + ' ' + last[(i - 1 + Math.floor((i - 1) / 25)) % 20],
      dept: departments[i % 6],
      semester: 5,
      section: i < 250 ? 'A' : 'B',
      accessible: i % 41 === 40,
    })),
    staff: Array.from({ length: 20 }, (_, i) => ({
      id: 'INV' + (101 + i),
      name: 'Dr. ' + first[(i + 5) % 25] + ' ' + last[(i + 4) % 20],
    })),
    halls: Array.from({ length: 15 }, (_, i) => ({
      id: 'ABC'[Math.floor(i / 5)] + '-' + (101 + (i % 5)),
      block: buildings[Math.floor(i / 5)],
      floor: 1,
      rows: 6,
      cols: 7,
      blocked: [42],
      accessible: [1, 7],
    })),
    subjects: subjects(),
    exams: [],
    notices: [],
    log: [],
    issues: [],
  }
  const offsets = [1, 4, 7, 10, 13, 16, -4, -7, -10, -13, -16, 20]
  offsets.forEach((offset, i) => {
    const day = new Date()
    day.setDate(day.getDate() + offset)
    const e: Exam = {
      id: 'EX' + (100 + i),
      date: dateKey(day),
      start: i % 3 === 1 ? '14:00' : '09:30',
      minutes: 180,
      rule: 'Alternate',
      published: i !== 11,
      rooms: db.halls.slice(0, 13).map((h) => h.id),
      attendance: {},
      duty: {},
      seats: {},
      papers: {},
    }
    db.students.forEach((s) => {
      const g = [0, 1, 2, 3, 0, 1][departments.indexOf(s.dept)]
      e.papers[s.id] = prefixes[g] + (501 + i)
    })
    e.rooms.forEach((h, j) => (e.duty[h] = db.staff[j].id))
    if (e.published) {
      const usn = db.students[0].id
      e.seats = allocate(db, e, e.rule, {
        [usn]: { hall: e.rooms[i % 3], n: [18, 24, 12][i % 3], token: uniqueId() },
      })
      if (offset < 0)
        db.students.forEach((s, j) => (e.attendance[s.id] = (j + i) % 18 ? 'Present' : 'Absent'))
    }
    db.exams.push(e)
  })
  const today = new Date().toISOString()
  for (const student of db.students) {
    notify(
      db,
      student.id,
      'Your exam timetable is ready. Arrive at your assigned hall 15 minutes before each paper.',
    )
  }
  notify(
    db,
    db.students[0].id,
    'Your seat for Data Structures & Algorithms is confirmed. Download your seat slip before leaving for campus.',
  )
  db.log = [
    { text: 'Published the semester exam timetable', at: today },
    { text: 'Imported 500 student records', at: today },
  ]
  return validate(db)
}
