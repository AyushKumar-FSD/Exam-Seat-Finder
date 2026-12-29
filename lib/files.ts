import {
  DB,
  Exam,
  Student,
  asDate,
  ends,
  fmt,
  times,
  hallOf,
  seatName,
  subject,
  ticket,
  studentSchema,
} from './model'
import { appName } from './brand'

export function saveFile(name: string, contents: string | BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
type Row = (string | number)[]
export async function exportTable(title: string, columns: string[], rows: Row[], format: string) {
  const file = title.replace(/[^\w-]+/g, '-')
  if (format === 'CSV') {
    const { default: csv } = await import('papaparse')
    saveFile(
      file + '.csv',
      '\uFEFF' + csv.unparse([columns, ...rows], { escapeFormulae: true }),
      'text/csv;charset=utf-8',
    )
  } else if (format === 'Excel') {
    const { default: Excel } = await import('exceljs')
    const book = new Excel.Workbook()
    const page = book.addWorksheet(appName)
    page.addRows([columns, ...rows])
    page.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    page.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6549E8' } }
    page.columns.forEach((c) => (c.width = 24))
    page.views = [{ state: 'frozen', ySplit: 1 }]
    saveFile(
      file + '.xlsx',
      await book.xlsx.writeBuffer(),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
  } else {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
    const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' })
    doc
      .setFontSize(15)
      .setTextColor('#352b70')
      .text(appName + '  /  ' + title, 14, 18, { maxWidth: doc.internal.pageSize.getWidth() - 28 })
    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 32,
      headStyles: { fillColor: '#6549e8' },
      styles: { fontSize: 9 },
    })
    doc.save(file + '.pdf')
  }
}
export const studentColumns = ['USN', 'Name', 'Department', 'Semester', 'Section', 'Accessible']
export const studentRow = (s: Student) => [
  s.id,
  s.name,
  s.dept,
  s.semester,
  s.section,
  s.accessible ? 'Yes' : 'No',
]
export async function importStudents(file: File, db: DB) {
  if (file.size > 3000000) throw Error('Import a file smaller than 3 MB.')
  let rows: string[][] = []
  if (file.name.toLowerCase().endsWith('.xlsx')) {
    const { default: Excel } = await import('exceljs')
    const book = new Excel.Workbook()
    await book.xlsx.load(await file.arrayBuffer())
    book.worksheets[0]?.eachRow((r) => rows.push(studentColumns.map((_, i) => r.getCell(i + 1).text.trim())))
  } else {
    const { default: csv } = await import('papaparse')
    const result = csv.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' })
    if (result.errors.length) throw Error(result.errors[0].message)
    rows = result.data.map((r) => r.map((c) => c.trim()))
  }
  if (rows.shift()?.join().toLowerCase() !== studentColumns.join().toLowerCase() || !rows.length)
    throw Error('Use the template headers and include student rows.')
  const seen = new Set([...db.staff, ...db.students, { id: 'ADMIN' }].map((s) => s.id))
  return rows.map(([usn, name, dept, semester, section, a], index) => {
    const id = usn?.toUpperCase()
    const parsed = studentSchema.safeParse({
      id,
      name,
      dept,
      semester: Number(semester),
      section,
      accessible: a?.toLowerCase() === 'yes',
    })
    const error = seen.has(id)
      ? 'Duplicate account ID'
      : !parsed.success
        ? 'Invalid fields'
        : !db.departments.includes(dept)
          ? 'Unknown department'
          : !/^(yes|no)$/i.test(a)
            ? 'Expected Yes or No'
            : ''
    seen.add(id)
    return { id, name, dept, line: index + 2, error, student: parsed.data }
  })
}
export async function qr(text: string) {
  const QR = await import('qrcode')
  return QR.toDataURL(text, { width: 280, margin: 2, color: { dark: '#181534' } })
}
export async function slip(db: DB, e: Exam, student: Student) {
  const { jsPDF } = await import('jspdf')
  const s = e.seats[student.id],
    h = hallOf(db, s.hall)
  const doc = new jsPDF({ format: 'a5' })
  doc.setFillColor('#5f43e7').rect(0, 0, 148, 33, 'F')
  doc.setFontSize(18).setTextColor('#ffffff').text(appName + '   /   Seat slip', 12, 21)
  const values = [
    ['Student', student.name + '  /  ' + student.id],
    ['Subject', e.papers[student.id] + '  ' + subject(db, e.papers[student.id])],
    ['Date', fmt(e.date) + '   ' + times(e)],
    ['Location', h.block + '  /  Floor ' + h.floor],
    ['Hall & seat', h.id + '  /  ' + seatName(h, s.n)],
  ]
  let y = 44
  for (const [label, value] of values) {
    doc.setFontSize(9).setTextColor('#6751c7').text(label.toUpperCase(), 12, y)
    const lines = doc.setFontSize(12).splitTextToSize(value, 122)
    doc.setTextColor('#1e2036').text(lines, 12, y + 7)
    y += 14 + lines.length * 5
  }
  doc.addImage(await qr(ticket(s)), 'PNG', 11, Math.max(y, 144), 36, 36)
  doc
    .setFontSize(10)
    .text(
      ['Verification reference', ticket(s), 'Demo only · Bring your student ID.'],
      52,
      Math.max(y, 144) + 10,
      { lineHeightFactor: 1.6 },
    )
  doc.setFontSize(9).text('Arrive 15 minutes early. Check ' + appName + ' for room changes.', 12, 199)
  doc.save(e.papers[student.id] + '-' + student.id + '-slip.pdf')
}
export function calendarFile(db: DB, e: Exam, id: string) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const escape = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
  const s = e.seats[id],
    h = hallOf(db, s.hall)
  saveFile(
    e.id + '.ics',
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//' + appName + '//Exams//EN',
      'BEGIN:VEVENT',
      'UID:' + e.id + '-' + id + '@seatfinder.local',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(asDate(e)),
      'DTEND:' + stamp(ends(e)),
      'SUMMARY:' + escape(subject(db, e.papers[id])),
      'LOCATION:' + escape(h.block + ' / Hall ' + h.id + ' / ' + seatName(h, s.n)),
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
    'text/calendar',
  )
}
