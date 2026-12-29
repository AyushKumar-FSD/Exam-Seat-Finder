import { useState, useEffect } from 'react'
import {
  CalendarDays,
  Building2,
  Clock3,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Armchair,
  MapPin,
  Download,
  CalendarPlus,
  QrCode,
  Network,
  CodeXml,
  Cpu,
  Database,
  BookOpen,
  Layers,
  Navigation,
  Expand,
  CheckCircle2,
  Route,
  Timer,
} from 'lucide-react'
import { useApp, Heading, Modal, LinkButton, Empty, ExamSelect, errorMessage } from './ui'
import {
  asDate,
  clock,
  dateKey,
  sessionsByPriority,
  ends,
  Exam,
  fmt,
  hallOf,
  seatName,
  subject,
  ticket,
  times,
} from '../lib/model'
import { slip, calendarFile, qr } from '../lib/files'
import { DeskMap } from './map'

function usePaper(e: Exam) {
  const { db, user, flash } = useApp()
  const seat = e.seats[user.id],
    hall = hallOf(db, seat.hall),
    code = e.papers[user.id]
  const student = db.students.find((s) => s.id === user.id)!
  return {
    hall,
    seat,
    code,
    title: subject(db, code),
    desk: seatName(hall, seat.n),
    download: () => slip(db, e, student).catch((err) => flash(errorMessage(err))),
  }
}
function Countdown({ exam }: { exam: Exam }) {
  const { now } = useApp()
  const minutes = Math.ceil((+asDate(exam) - +now) / 60000)
  const hours = Math.floor(minutes / 60)
  return (
    <span className="countdown">
      <Timer />
      {minutes <= 0
        ? 'In progress'
        : minutes >= 1440
          ? `In ${Math.floor(hours / 24)}d ${hours % 24}h`
          : `In ${hours ? hours + 'h ' : ''}${minutes % 60}m`}
    </span>
  )
}
function SeatInfo({ exam }: { exam: Exam }) {
  const { desk, hall } = usePaper(exam)
  return (
    <dl className="seat-info">
      <div>
        <dt>Block</dt>
        <dd>{hall.block.replace(/ Block$/, '')}</dd>
      </div>
      <div>
        <dt>Hall</dt>
        <dd>{hall.id}</dd>
      </div>
      <div>
        <dt>Seat</dt>
        <dd>{desk}</dd>
      </div>
    </dl>
  )
}
function Hero({ exam, open }: { exam: Exam; open: () => void }) {
  const { title } = usePaper(exam)
  const { go } = useApp()
  return (
    <section className="hero">
      <div className="art" style={{ backgroundImage: "url('./campus.svg')" }} aria-hidden="true" />
      <div className="hero-content">
        <div className="row">
          <div className="next-label">
            <i />
            Next exam
          </div>
          <Countdown exam={exam} />
        </div>
        <h2>{title}</h2>
        <div className="exam-time">
          <span>
            <CalendarDays />
            {fmt(exam.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </span>

          <span>
            <Clock3 />
            {times(exam)}
          </span>
        </div>
        <SeatInfo exam={exam} />
        <div className="row hero-actions">
          <button className="primary" onClick={() => go('Seat Map', exam.id)}>
            <Armchair />
            View seat map
          </button>
          <button className="outline" onClick={open}>
            <QrCode />
            Seat slip
          </button>
        </div>
      </div>
    </section>
  )
}
function Details({ exam, close }: { exam: Exam; close: () => void }) {
  const { db, user, go } = useApp()
  const { seat, code, title, download } = usePaper(exam)
  const [url, set] = useState<string | null>('')
  useEffect(() => {
    qr(ticket(seat)).then(set, () => set(null))
  }, [seat.token])
  return (
    <Modal title="Seat slip" close={close}>
      <div className="stack">
        <div>
          <span className="badge">{code}</span>
          <h2 className="mt-3">{title}</h2>
          <p>
            {fmt(exam.date)} · {times(exam)}
          </p>
        </div>
        <SeatInfo exam={exam} />
        <div className="row qr-box">
          {url && <img src={url} width="106" height="106" alt="Seat verification QR" />}
          <div>
            <b>
              {db.students.find((s) => s.id === user.id)?.name} · {user.id}
            </b>
            <small>{ticket(seat)}</small>
            <small>
              {url === null
                ? 'QR unavailable. Show the reference above and your student ID.'
                : 'Show this QR code and your student ID at the entrance.'}
            </small>
            {url && (
              <a className="link mt-1" href={url} download={code + '-' + user.id + '-qr.png'}>
                Save QR image
              </a>
            )}
          </div>
        </div>
        <div className="grid-two slip-actions">
          <button className="outline" onClick={() => go('Seat Map', exam.id)}>
            <Expand />
            Seat map
          </button>
          <button className="primary" onClick={download}>
            <Download />
            Download PDF
          </button>
          <button className="outline" onClick={() => go('Campus Guide', exam.id)}>
            <Navigation />
            Directions
          </button>
          <button className="outline" onClick={() => calendarFile(db, exam, user.id)}>
            <CalendarPlus />
            Add to calendar
          </button>
        </div>
      </div>
    </Modal>
  )
}
function ExamRow({ exam, open, slips = false }: { exam: Exam; open: () => void; slips?: boolean }) {
  const { db, now } = useApp()
  const { title, code, hall, desk, download } = usePaper(exam)
  const index = db.subjects.findIndex((s) => s.id === code) % 6
  const Icon = [CodeXml, Database, Cpu, Network, Layers, BookOpen][index]
  return (
    <div className="exam-row">
      <button className="exam-main" onClick={open}>
        <span className={'tile color' + index}>
          <Icon />
        </span>
        <span className="exam-subject">
          <b>{title}</b>
          <small>
            {code}
            <i />
            Hall {hall.id}
            {' · Seat ' + desk}
          </small>
        </span>
        <span className="when">
          <b>{fmt(exam.date, { day: 'numeric', month: 'short', weekday: 'short' })}</b>
          <small>{clock(asDate(exam))}</small>
        </span>
        {slips ? <QrCode /> : ends(exam) < now ? <CheckCircle2 /> : <ChevronRight />}
      </button>
      {slips && (
        <button className="icon-btn" title="Download slip" aria-label={'Download ' + code} onClick={download}>
          <Download />
        </button>
      )}
    </div>
  )
}
function Calendar({ exams, open }: { exams: Exam[]; open: (e: Exam) => void }) {
  const { now } = useApp()
  const [offset, move] = useState(0)
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const before = (first.getDay() + 6) % 7
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const [day, select] = useState('')
  return (
    <section className="card calendar">
      <div className="between">
        <h3>{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <div className="row gap-1">
          {[-1, 1].map((n) => (
            <button
              key={n}
              className="icon-btn"
              aria-label={n === 1 ? 'Next month' : 'Previous month'}
              onClick={() => {
                move(offset + n)
                select('')
              }}
            >
              {n === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </div>
      <div className="days">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((v) => (
          <small key={v}>{v}</small>
        ))}
        {Array.from({ length: Math.ceil((before + count) / 7) * 7 }, (_, i) => {
          const d = new Date(first.getFullYear(), first.getMonth(), i + 1 - before),
            key = dateKey(d)
          const found = exams.filter((e) => e.date === key)
          return (
            <button
              className={[
                first.getMonth() !== d.getMonth() ? 'muted' : '',
                key === dateKey(now) ? 'today' : '',
                found.length ? 'has-exam' : '',
                day === key ? 'selected' : '',
              ].join(' ')}
              key={i}
              aria-label={fmt(key) + (found.length ? ' · Exam' : '')}
              onClick={() => {
                select(key)
                if (found.length === 1) open(found[0])
              }}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
      <div className="cal-foot">
        {day ? (
          <div className="row wrap">
            {fmt(day)}
            {exams.some((e) => e.date === day)
              ? exams
                  .filter((e) => e.date === day)
                  .map((e) => (
                    <button className="link" key={e.id} onClick={() => open(e)}>
                      {clock(asDate(e))}
                      <ArrowUpRight />
                    </button>
                  ))
              : ' · No exams'}
            <button className="link" onClick={() => select('')}>
              Clear
            </button>
          </div>
        ) : (
          <>
            <span>
              <i />
              Today
            </span>
            <span>
              <i />
              Exam day
            </span>
          </>
        )}
      </div>
    </section>
  )
}
function Location({ exam, guide }: { exam: Exam; guide: boolean }) {
  const { hall, seat, title, desk } = usePaper(exam)
  const { go, db } = useApp()
  const index = db.buildings.indexOf(hall.block)
  const route = ['Left path', 'Central path', 'Right path'][index] || 'Building ' + (index + 1) + ' path'
  const occupied = Object.fromEntries(
    Object.values(exam.seats)
      .filter((s) => s.hall === hall.id)
      .map((s) => [s.n, 'Assigned']),
  )
  return (
    <div className="split">
      <section className="card pad stack">
        <div className="between">
          <h2>{guide ? 'Campus overview' : 'Hall ' + hall.id}</h2>
          <span className="badge">
            <MapPin />
            {hall.block}
          </span>
        </div>
        {guide ? (
          <div className="campus-map">
            <div className="blocks">
              {db.buildings.map((b, i) => (
                <div key={b} className={b === hall.block ? 'target' : ''}>
                  <Building2 />
                  <b>{b}</b>
                  <small>{['Left', 'Central', 'Right'][i] || i + 1}</small>
                </div>
              ))}
            </div>
            <div className="path" />
            <span>
              <MapPin />
              Main gate
            </span>
            <small>Illustrative campus · Facing north</small>
          </div>
        ) : (
          <DeskMap hall={hall} occupied={occupied} mine={seat.n} />
        )}
      </section>
      <section className="card pad stack">
        <span className="badge">
          {fmt(exam.date)} · {clock(asDate(exam))}
        </span>
        <h2>{title}</h2>
        <SeatInfo exam={exam} />
        <h3 className="row">
          <Route />
          From the main gate
        </h3>
        <ol className="steps">
          {[
            route + ' to ' + hall.block,
            (hall.floor === 0 ? 'Ground floor' : 'Floor ' + hall.floor + ' · Use the lift or stairs') +
              ', Hall ' +
              hall.id,
            `Desk ${desk} · Row ${desk[0]}, column ${Number(desk.slice(1))}`,
          ].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <button className="primary" onClick={() => go(guide ? 'Seat Map' : 'Campus Guide', exam.id)}>
          {guide ? <Armchair /> : <Navigation />}
          {guide ? 'View seat map' : 'Directions'}
        </button>
      </section>
    </div>
  )
}
export function StudentPortal() {
  const { db, user, now, page, examId } = useApp()
  const exams = sessionsByPriority(
    db.exams.filter((e) => e.published && e.seats[user.id]),
    now,
  )
  const next = exams.filter((e) => ends(e) > now)
  const upcoming = next.slice(1, 5)
  const recent = exams.filter((e) => ends(e) <= now)
  const displayed = upcoming.length ? upcoming : recent.slice(0, 4)
  const [detail, show] = useState('')
  const opened = exams.find((e) => e.id === detail)
  const [filter, set] = useState(upcoming.length ? 'Upcoming' : 'All')
  const active = exams.find((e) => e.id === examId) || exams[0]
  const student = db.students.find((s) => s.id === user.id)!
  const list = filter === 'All' ? exams : filter === 'Upcoming' ? next : recent
  const hour = now.getHours()
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  return (
    <>
      {page === 'Dashboard' ? (
        <>
          <div className="between welcome">
            <h1>
              Good {greeting}, {student.name.split(' ')[0]}
            </h1>
            <div className="date">
              <CalendarDays />
              {fmt(dateKey(now), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          {next.length ? (
            <Hero exam={next[0]} open={() => show(next[0].id)} />
          ) : (
            <section className="card">
              <Empty>No upcoming published exams. Check back when your timetable is released.</Empty>
            </section>
          )}
          <div className="split dashboard">
            <section className="card exam-list">
              <div className="between card-head">
                <h3>{upcoming.length ? 'Coming up' : 'Recent exams'}</h3>
                <LinkButton page="My Exams">View all</LinkButton>
              </div>
              {displayed.map((e) => (
                <ExamRow exam={e} key={e.id} open={() => show(e.id)} />
              ))}
              {!displayed.length && <Empty>No earlier exams.</Empty>}
            </section>
            <Calendar exams={exams} open={(e) => show(e.id)} />
          </div>
        </>
      ) : ['Seat Map', 'Campus Guide'].includes(page) ? (
        <>
          <Heading title={page === 'Campus Guide' ? 'Directions' : 'Seat map'}>
            {active && <ExamSelect exams={exams} value={active.id} student={user.id} />}
          </Heading>
          {active ? (
            <Location exam={active} guide={page === 'Campus Guide'} />
          ) : (
            <Empty>No published seats yet.</Empty>
          )}
        </>
      ) : (
        <>
          <Heading title="My exams" sub="Select an exam to open its QR slip and directions.">
            <div className="segmented">
              {['Upcoming', 'Past', 'All'].map((k) => (
                <button key={k} aria-pressed={filter === k} onClick={() => set(k)}>
                  {k}
                </button>
              ))}
            </div>
          </Heading>
          <section className="card exam-list">
            {list.map((e) => (
              <ExamRow key={e.id} exam={e} open={() => show(e.id)} slips />
            ))}
            {!list.length && <Empty>No matching exams.</Empty>}
          </section>
        </>
      )}
      {opened && <Details exam={opened} close={() => show('')} />}
    </>
  )
}
