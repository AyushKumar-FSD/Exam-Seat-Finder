import { Choice, Menu, Action } from './menus'
import { useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Download,
  ChevronDown,
  FileText,
  Sheet,
  ChevronRight,
  ChevronLeft,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react'
import { Exam, Student, dateOrder, examLabel, notify, seatName, hallOf } from '../lib/model'
import { exportTable, importStudents, studentColumns, studentRow } from '../lib/files'
import {
  useApp,
  Modal,
  Confirm,
  Empty,
  Heading,
  SearchBox,
  ExamSelect,
  useSession,
  errorMessage,
  timestamp,
} from './ui'

export function Export({
  name,
  columns,
  rows,
}: {
  name: string
  columns: string[]
  rows: (string | number)[][]
}) {
  const { flash } = useApp()
  return (
    <Menu
      trigger={
        <button className="outline" disabled={!rows.length}>
          <Download />
          Export
          <ChevronDown className="chev" />
        </button>
      }
    >
      <div className="menu-label">Download as</div>
      {['Excel', 'CSV', 'PDF'].map((format, i) => (
        <Action
          key={format}
          icon={[FileSpreadsheet, Sheet, FileText][i]}
          run={() => exportTable(name, columns, rows, format).catch((err) => flash(errorMessage(err)))}
        >
          {format}
        </Action>
      ))}
    </Menu>
  )
}
export function ManageTags({ type }: { type: 'departments' | 'buildings' }) {
  const { db, save } = useApp()
  const [open, set] = useState(false)
  const [value, edit] = useState('')
  const title = type === 'buildings' ? 'Buildings' : 'Departments'
  return (
    <>
      <button className="outline" onClick={() => set(true)}>
        {title}
      </button>
      {open && (
        <Modal title={title} close={() => set(false)}>
          <div className="stack">
            <form
              className="row wrap"
              onSubmit={(e) => {
                e.preventDefault()
                if (value.trim() && save('Added ' + value, (d) => d[type].push(value.trim()))) edit('')
              }}
            >
              <input
                className="grow min-w-0"
                aria-label="New name"
                maxLength={40}
                placeholder="New name"
                required
                value={value}
                onChange={(e) => edit(e.target.value)}
              />
              <button className="primary">
                <Plus />
                Add
              </button>
            </form>
            <small>Only unused entries can be removed.</small>
            {db[type].map((t) => (
              <div key={t} className="between">
                <b>{t}</b>
                <Confirm
                  text={'Remove ' + t + '?'}
                  kind="icon-btn danger"
                  action={() =>
                    save('Removed ' + t, (d) => {
                      d[type] = d[type].filter((x) => x !== t)
                    })
                  }
                >
                  <Trash2 aria-label={'Remove ' + t} />
                </Confirm>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
function Import({ close }: { close: () => void }) {
  const { db, save, flash } = useApp()
  const [preview, set] = useState<Awaited<ReturnType<typeof importStudents>>>([])
  const [busy, wait] = useState(false)
  const errors = preview.filter((r) => r.error).length
  return (
    <Modal title="Import students" close={close} wide>
      <div className="stack">
        <p>
          Use CSV or Excel (.xlsx) with the template headers. Add departments before importing. Accessible
          accepts Yes or No.
        </p>
        <div className="row wrap">
          <label className="outline file">
            <FileSpreadsheet />
            Choose file
            <input
              type="file"
              accept=".csv,.xlsx"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                wait(true)
                set([])
                try {
                  set(await importStudents(f, db))
                } catch (err) {
                  flash(errorMessage(err))
                } finally {
                  wait(false)
                }
              }}
            />
          </label>
          <button
            className="link"
            onClick={() =>
              exportTable(
                'Import template',
                studentColumns,
                [['DEMO001', 'Sample Student', db.departments[0] || 'CSE', 5, 'A', 'No']],
                'CSV',
              )
            }
          >
            Download template
          </button>
        </div>
        {busy && <p>Reading rows…</p>}
        {!!preview.length && (
          <>
            <b>
              {preview.length} rows · {errors} errors
            </b>
            <div className="table-wrap scroll-list">
              <table>
                <thead>
                  <tr>
                    {['Line', 'USN', 'Name', 'Department', 'Check'].map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((r) => (
                    <tr key={r.line}>
                      <td>{r.line}</td>
                      <td>{r.id}</td>
                      <td>{r.name}</td>
                      <td>{r.dept}</td>
                      <td className={r.error ? 'danger' : ''}>{r.error || 'Ready'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              className="primary"
              disabled={!!errors}
              onClick={() => {
                if (
                  save('Imported ' + preview.length + ' students', (d) => {
                    d.students.push(...preview.map((r) => r.student!))
                  })
                )
                  close()
              }}
            >
              Import {preview.length} students
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}
export function Students() {
  const { db, save, go } = useApp()
  const [query, search] = useState('')
  const [dept, filter] = useState('')
  const [sem, semester] = useState('')
  const [section, sec] = useState('')
  const [page, turn] = useState(0)
  const [editing, edit] = useState<Student>()
  const [selected, select] = useState<Student>()
  const [adding, add] = useState(false)
  const [upload, setUpload] = useState(false)
  const matched = db.students.filter(
    (s) =>
      (!dept || s.dept === dept) &&
      (!sem || s.semester === Number(sem)) &&
      (!section || s.section === section) &&
      (s.name + ' ' + s.id).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const start = Math.min(page, Math.max(0, Math.ceil(matched.length / 12) - 1)) * 12
  const filters = [
    ['Department', dept, filter, db.departments],
    ['Semester', sem, semester, [...new Set(db.students.map((s) => String(s.semester)))]],
    ['Section', section, sec, [...new Set(db.students.map((s) => s.section))]],
  ] as const
  return (
    <>
      <Heading
        title="Students"
        sub={
          matched.length === db.students.length
            ? ''
            : matched.length + ' of ' + db.students.length + ' students'
        }
      >
        <ManageTags type="departments" />
        <button className="outline" onClick={() => setUpload(true)}>
          <Upload />
          Import
        </button>
        <button
          className="primary"
          onClick={() => {
            add(true)
            edit({
              id: '',
              name: '',
              dept: db.departments[0] || '',
              semester: 5,
              section: 'A',
              accessible: false,
            })
          }}
        >
          <Plus />
          Add student
        </button>
      </Heading>
      <section className="card pad stack">
        <div className="row wrap student-filters">
          <SearchBox
            value={query}
            set={(q) => {
              search(q)
              turn(0)
            }}
          />
          {filters.map(([name, val, set, choices]) => (
            <Choice
              key={name}
              label={name}
              empty={'All ' + name.toLowerCase() + 's'}
              value={val}
              onChange={(v) => {
                set(v)
                turn(0)
              }}
              options={choices.map((v) => ({ value: v, label: name === 'Department' ? v : name + ' ' + v }))}
            />
          ))}
          <Export name="Students" columns={studentColumns} rows={matched.map(studentRow)} />
        </div>
        <div className="table-wrap">
          <table className="students-table">
            <thead>
              <tr>
                {['Student', 'USN', 'Dept', 'Semester', 'Section', 'Actions'].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matched.slice(start, start + 12).map((s) => (
                <tr key={s.id}>
                  <td>
                    <button className="link" onClick={() => select(s)}>
                      {s.name}
                    </button>
                    <small className="mobile-details">
                      {s.id} · {s.dept} · Sem {s.semester} {s.section}
                    </small>
                  </td>
                  <td>{s.id}</td>
                  <td>
                    <span className="badge">{s.dept}</span>
                  </td>
                  <td>{s.semester}</td>
                  <td>{s.section}</td>
                  <td>
                    <div className="row">
                      <button
                        className="icon-btn"
                        aria-label={'Edit ' + s.id}
                        onClick={() => {
                          add(false)
                          edit(s)
                        }}
                      >
                        <Pencil />
                      </button>
                      <Confirm
                        kind="icon-btn danger"
                        text={
                          'Remove ' +
                          s.name +
                          ' and their exam registrations, seats and attendance from every session?'
                        }
                        action={() =>
                          save('Removed ' + s.id, (d) => {
                            d.students = d.students.filter((x) => x.id !== s.id)
                            for (const e of d.exams) {
                              delete e.papers[s.id]
                              delete e.seats[s.id]
                              delete e.attendance[s.id]
                            }
                            d.notices = d.notices.filter((n) => n.to !== s.id)
                          })
                        }
                      >
                        <Trash2 aria-label={'Delete ' + s.id} />
                      </Confirm>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!matched.length && <Empty>No matches. Try a different name or filter.</Empty>}
        </div>
        <div className="between">
          <small>
            {matched.length ? start + 1 : 0}–{Math.min(start + 12, matched.length)} of {matched.length}
          </small>
          <div className="row">
            <button
              className="icon-btn"
              disabled={!start}
              aria-label="Previous page"
              onClick={() => turn(start / 12 - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon-btn"
              aria-label="Next page"
              disabled={start + 12 >= matched.length}
              onClick={() => turn(start / 12 + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      {selected && (
        <Modal title={selected.name} close={() => select(undefined)}>
          <div className="stack">
            <p>
              {selected.id} · {selected.dept} · {selected.accessible ? 'Accessible desk' : 'Standard desk'}
            </p>
            <b>Exam registrations</b>
            {db.exams
              .filter((e) => e.papers[selected.id])
              .sort(dateOrder)
              .map((e) => {
                const seat = e.seats[selected.id]
                return (
                  <button key={e.id} className="profile-option" onClick={() => go('Seat Allocation', e.id)}>
                    {e.date} · {e.papers[selected.id]} ·{' '}
                    {seat ? seat.hall + ' / ' + seatName(hallOf(db, seat.hall), seat.n) : 'Unassigned'}
                    {!e.published && ' (draft)'}
                    <ChevronRight />
                  </button>
                )
              })}
          </div>
        </Modal>
      )}
      {editing && (
        <Modal title={adding ? 'Add student' : 'Edit student'} close={() => edit(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (
                save(adding ? 'Student added' : 'Student updated', (d) => {
                  if (adding) d.students.push(editing)
                  else d.students[d.students.findIndex((s) => s.id === editing.id)] = editing
                })
              )
                edit(undefined)
            }}
          >
            <label>
              Full name
              <input
                required
                value={editing.name}
                onChange={(e) => edit({ ...editing, name: e.target.value })}
              />
            </label>
            <label>
              USN
              <input
                required
                disabled={!adding}
                value={editing.id}
                onChange={(e) => edit({ ...editing, id: e.target.value.trim().toUpperCase() })}
              />
            </label>
            <label>
              Department
              <Choice
                required
                label="Department"
                value={editing.dept}
                options={db.departments}
                onChange={(dept) => edit({ ...editing, dept })}
              />
            </label>
            <div className="grid-two">
              <label>
                Semester
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  value={editing.semester || ''}
                  onChange={(e) => edit({ ...editing, semester: +e.target.value })}
                />
              </label>
              <label>
                Section
                <input
                  required
                  value={editing.section}
                  onChange={(e) => edit({ ...editing, section: e.target.value })}
                />
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={editing.accessible}
                onChange={(e) => edit({ ...editing, accessible: e.target.checked })}
              />
              Requires accessible seating
            </label>
            <button className="primary">Save student</button>
          </form>
        </Modal>
      )}
      {upload && <Import close={() => setUpload(false)} />}
    </>
  )
}
export function Directory({ staff = false }: { staff?: boolean }) {
  const { db, save } = useApp()
  const type = staff ? 'staff' : 'subjects',
    title = staff ? 'Invigilators' : 'Subjects'
  const [editing, edit] = useState<{ name: string; id: string }>()
  const [adding, add] = useState(false)
  const active = useSession(db.exams)
  const [room, set] = useState('')
  const [query, search] = useState('')
  const filtered = db[type].filter((s) => (s.id + ' ' + s.name).toLowerCase().includes(query.toLowerCase()))
  const hall = active?.rooms.includes(room) ? room : active?.rooms[0]
  function assign(exam: Exam, id: string) {
    save('Hall duties updated', (d) => {
      const e = d.exams.find((s) => s.id === exam.id)!
      if (!id) delete e.duty[hall]
      else {
        e.duty[hall] = id
        notify(d, id, 'Hall ' + hall + ' assigned for ' + examLabel(exam))
      }
    })
  }
  return (
    <>
      <Heading title={title}>
        <button
          className="primary"
          onClick={() => {
            edit({ id: '', name: '' })
            add(true)
          }}
        >
          <Plus />
          Add {staff ? 'invigilator' : 'subject'}
        </button>
      </Heading>
      {staff && active && (
        <section className="card pad stack">
          <h3>Assign hall duties</h3>
          <div className="row wrap">
            <ExamSelect exams={db.exams} value={active.id} />
            <Choice
              label="Hall"
              value={hall}
              options={active.rooms.map((r) => ({ value: r, label: 'Hall ' + r }))}
              onChange={set}
            />
            <Choice
              label="Invigilator"
              value={active.duty[hall] || ''}
              empty="Unassigned"
              onChange={(id) => assign(active, id)}
              options={db.staff
                .map((s) => {
                  const duty = Object.keys(active.duty).find((r) => active.duty[r] === s.id && r !== hall)
                  return {
                    value: s.id,
                    label: s.name,
                    disabled: !!duty,
                    detail: duty ? 'Assigned to ' + duty : s.id,
                  }
                })
                .sort((a, b) => Number(a.disabled) - Number(b.disabled))}
            />
          </div>
          <small>
            {Object.keys(active.duty).length} of {active.rooms.length} halls covered · Changes save
            immediately.
          </small>
        </section>
      )}
      <section className="card pad stack">
        <SearchBox placeholder={'Search ' + title.toLowerCase()} value={query} set={search} />
        <div className="table-wrap">
          <table className="directory-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                {staff && <th>Hall</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>
                    <b>{s.name}</b>
                    <small className="mobile-details">{s.id}</small>
                  </td>
                  {staff && (
                    <td>{Object.entries(active?.duty || {}).find(([, id]) => id === s.id)?.[0] || '—'}</td>
                  )}
                  <td>
                    <div className="row">
                      <button
                        className="icon-btn"
                        aria-label="Edit"
                        onClick={() => {
                          edit(s)
                          add(false)
                        }}
                      >
                        <Pencil />
                      </button>
                      <Confirm
                        kind="icon-btn danger"
                        text={'Remove ' + s.name + '? Scheduled entries cannot be removed.'}
                        action={() =>
                          save('Removed ' + s.id, (d) => {
                            d[type] = d[type].filter((x) => x.id !== s.id)
                          })
                        }
                      >
                        <Trash2 aria-label="Delete" />
                      </Confirm>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <Modal title={title} close={() => edit(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (
                save(title + ' updated', (d) => {
                  if (adding) d[type].push(editing)
                  else d[type][d[type].findIndex((x) => x.id === editing.id)] = editing
                })
              )
                edit(undefined)
            }}
          >
            <label>
              Code
              <input
                required
                disabled={!adding}
                value={editing.id}
                onChange={(e) => edit({ ...editing, id: e.target.value.toUpperCase() })}
              />
            </label>
            <label>
              Name
              <input
                required
                value={editing.name}
                onChange={(e) => edit({ ...editing, name: e.target.value })}
              />
            </label>
            <button className="primary">Save</button>
          </form>
        </Modal>
      )}
    </>
  )
}
export function Issues() {
  const { db, save } = useApp()
  return (
    <>
      <Heading title="Issue reports" />
      <section className="card pad stack">
        {db.issues.map((i, n) => (
          <div key={i.at} className="between notice">
            <div className="min-w-0">
              <small>
                {i.from} · {timestamp(i.at)}
              </small>
              <p>{i.text}</p>
            </div>
            <button
              className="outline"
              onClick={() =>
                save('Report updated', (d) => {
                  d.issues[n].closed = !i.closed
                  notify(
                    d,
                    i.from,
                    'Your report from ' + timestamp(i.at) + ' was ' + (i.closed ? 'reopened.' : 'resolved.'),
                  )
                })
              }
            >
              <CheckCircle2 />
              {i.closed ? 'Reopen' : 'Resolve'}
            </button>
          </div>
        ))}
        {!db.issues.length && <Empty>No issues reported.</Empty>}
      </section>
    </>
  )
}
