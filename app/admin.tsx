import { Choice } from './menus'
import { useState } from 'react'
import { Armchair, Building2, CalendarDays, CircleAlert, Users, WandSparkles, FileText } from 'lucide-react'
import {
  cap,
  codes,
  dateOrder,
  ends,
  Exam,
  fmt,
  hallOf,
  seatIssues,
  seatName,
  subject,
  times,
} from '../lib/model'
import { useApp, Heading, ExamSelect, Stat, Empty, useSession, LinkButton, timestamp } from './ui'
import { Students, Directory, Issues, Export } from './people'
import { Sessions, Halls } from './schedule'
import { Allocation } from './allocate'

function Reports({ exam }: { exam: Exam }) {
  const { db } = useApp()
  const [report, select] = useState('Seating plan')
  const [room, view] = useState('')
  const [dept, filter] = useState('')
  const [paper, code] = useState('')
  const rows = db.students
    .filter(
      (s) =>
        exam.papers[s.id] &&
        (!dept || s.dept === dept) &&
        (!paper || exam.papers[s.id] === paper) &&
        (!room || exam.seats[s.id]?.hall === room) &&
        (report !== 'Unassigned' || !exam.seats[s.id]),
    )
    .sort((a, b) => {
      const x = exam.seats[a.id],
        y = exam.seats[b.id]
      if (report === 'Department summary') return a.dept.localeCompare(b.dept)
      return (x?.hall || '').localeCompare(y?.hall || '') || (x?.n || 0) - (y?.n || 0)
    })
  const assignments = report === 'Duty roster'
  const door = report === 'Door notice'
  const attendance = report === 'Attendance'
  const columns = assignments
    ? ['Block', 'Hall', 'Invigilator', 'Assigned seats']
    : door
      ? ['Hall', 'Desk', 'USN', 'Subject']
      : [
          'USN',
          'Name',
          'Department',
          'Paper',
          'Hall',
          'Seat',
          ...(attendance ? ['Attendance', 'Signature'] : []),
        ]
  const data = assignments
    ? exam.rooms
        .filter((h) => !room || h === room)
        .map((h) => [
          hallOf(db, h).block,
          h,
          db.staff.find((x) => x.id === exam.duty[h])?.name || 'Unassigned',
          Object.values(exam.seats).filter((s) => s.hall === h).length,
        ])
    : rows.map((s) => {
        const seat = exam.seats[s.id],
          desk = seat ? seatName(hallOf(db, seat.hall), seat.n) : '—',
          h = seat?.hall || '—'
        return door
          ? [h, desk, s.id, exam.papers[s.id]]
          : [
              s.id,
              s.name,
              s.dept,
              exam.papers[s.id],
              h,
              desk,
              ...(attendance ? [exam.attendance[s.id] || 'Pending', ''] : []),
            ]
      })
  return (
    <section className="card pad stack">
      <div className="between">
        <Choice
          label="Report"
          icon={FileText}
          value={report}
          options={[
            'Seating plan',
            'Attendance',
            'Door notice',
            'Duty roster',
            'Department summary',
            'Unassigned',
          ]}
          onChange={(v) => {
            select(v)
            view('')
            filter('')
            code('')
          }}
        />
        <Export
          columns={columns}
          rows={data}
          name={[report, exam.date, exam.start, room, exam.published ? '' : 'DRAFT']
            .filter(Boolean)
            .join(' ')}
        />
      </div>
      <div className="row wrap">
        {report !== 'Unassigned' && (
          <Choice label="Room" value={room} options={exam.rooms} empty="All rooms" onChange={view} />
        )}
        {!assignments && (
          <>
            <Choice
              label="Department"
              value={dept}
              options={db.departments}
              empty="All departments"
              onChange={filter}
            />
            <Choice
              label="Paper"
              value={paper}
              options={codes(exam).map((id) => ({ value: id, label: subject(db, id) }))}
              empty="All papers"
              onChange={code}
            />
          </>
        )}
      </div>
      <p>
        {data.length} records · {times(exam)}
        {attendance && ' · ' + rows.filter((s) => exam.attendance[s.id] === 'Present').length + ' present'}
      </p>
      {data.length ? (
        <div className="table-wrap scroll-list">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No matching records.</Empty>
      )}
    </section>
  )
}
function Overview() {
  const { db, now, page, go } = useApp()
  const e = useSession(db.exams)
  const next = db.exams.filter((x) => ends(x) > now).sort(dateOrder)
  const missing = e ? seatIssues(db, e).missing.length : 0
  const count = e ? Object.keys(e.seats).length : 0
  const percent = Math.round((count * 100) / (count + missing || 1))
  const dashboard = page === 'Dashboard'
  return (
    <>
      <Heading
        title={dashboard ? 'Exam overview' : 'Reports'}
        sub={
          dashboard
            ? next.length +
              ' upcoming sessions · ' +
              db.issues.filter((i) => !i.closed).length +
              ' open issues'
            : ''
        }
      >
        {e && <ExamSelect exams={db.exams} value={e.id} />}
      </Heading>
      {dashboard ? (
        <>
          <div className="stats">
            <Stat icon={<Users />} value={db.students.length} name="Students" />
            <Stat icon={<Building2 />} value={db.halls.length} name="Total halls" />
            <Stat icon={<Armchair />} value={count} name="Assigned seats" />
            <Stat icon={<CircleAlert />} value={missing} name="Unassigned" />
          </div>
          {e && (
            <div className="split">
              <section className="card pad stack">
                <div className="between">
                  <h3>Hall occupancy</h3>
                  <span className="badge">{e.published ? 'Published' : 'Draft'}</span>
                </div>
                <div className="bars">
                  {e.rooms.map((id) => {
                    const h = hallOf(db, id),
                      n = Object.values(e.seats).filter((x) => x.hall === id).length,
                      total = cap(h) - h.blocked.length
                    const occupancy = Math.round((100 * n) / (total || 1))
                    return (
                      <div key={id} className="bar" title={n + ' of ' + total + ' occupied'}>
                        <b>{occupancy}%</b>
                        <div>
                          <i style={{ height: occupancy + '%' }} />
                        </div>
                        {id}
                      </div>
                    )
                  })}
                </div>
                <div className="between">
                  <small>
                    {e.rooms.reduce((t, r) => t + cap(hallOf(db, r)) - hallOf(db, r).blocked.length, 0) -
                      count}{' '}
                    free desks · {e.rooms.length} halls
                  </small>
                  <LinkButton page="Reports" id={e.id}>
                    View report
                  </LinkButton>
                </div>
              </section>
              <section className="card pad stack">
                <h3>Allocation progress</h3>
                <div
                  className="ring"
                  style={{ background: `conic-gradient(var(--accent) ${percent}%,var(--tint) 0)` }}
                >
                  <b>{percent}%</b>
                </div>
                <button className="primary" onClick={() => go('Seat Allocation', e.id)}>
                  <WandSparkles />
                  Manage seats
                </button>
              </section>
            </div>
          )}
          <div className="split">
            <section className="card pad stack compact-list">
              <div className="between">
                <h3>Upcoming sessions</h3>
                <LinkButton page="Exam Sessions">View all</LinkButton>
              </div>
              {next.slice(0, 4).map((v) => (
                <button className="profile-option" key={v.id} onClick={() => go('Seat Allocation', v.id)}>
                  <span className="tile">
                    <CalendarDays />
                  </span>
                  <div>
                    <b>
                      {fmt(v.date)} · {times(v)}
                    </b>
                    <small>
                      {codes(v).join(' · ')} · {v.published ? 'Published' : 'Draft'}
                    </small>
                  </div>
                </button>
              ))}
              {!next.length && <Empty>Schedule an exam to start seating.</Empty>}
            </section>
            <section className="card pad stack">
              <h3>Recent activity</h3>
              {db.log.slice(0, 4).map((l, i) => (
                <div key={i} className="notice">
                  <b>{l.text}</b>
                  <small>{timestamp(l.at)}</small>
                </div>
              ))}
            </section>
          </div>
        </>
      ) : e ? (
        <Reports key={e.id} exam={e} />
      ) : (
        <Empty>No sessions to export.</Empty>
      )}
    </>
  )
}
export function Admin() {
  switch (useApp().page) {
    case 'Students':
      return <Students />
    case 'Subjects':
      return <Directory />
    case 'Exam Sessions':
      return <Sessions />
    case 'Halls':
      return <Halls />
    case 'Seat Allocation':
      return <Allocation />
    case 'Invigilators':
      return <Directory staff />
    case 'Issues':
      return <Issues />
    default:
      return <Overview />
  }
}
