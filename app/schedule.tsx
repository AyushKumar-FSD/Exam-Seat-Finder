import { Choice } from './menus'
import { useState } from 'react'
import { Plus, Pencil, Trash2, Building2, CalendarDays, Armchair } from 'lucide-react'
import { useApp, Modal, Heading, Empty, Confirm, LinkButton, SearchBox } from './ui'
import { Exam, Hall, dateKey, fmt, times, dateOrder, codes, uniqueId, cap, subject } from '../lib/model'
import { ManageTags } from './people'
import { DeskMap } from './map'

function toggle<T>(list: T[], x: T) {
  return list.includes(x) ? list.filter((v) => v !== x) : [...list, x]
}
export function Halls() {
  const { db, save } = useApp()
  const [room, edit] = useState<Hall>()
  const [adding, add] = useState(false)
  const [block, set] = useState('')
  const used =
    !!room && !adding && db.exams.some((e) => e.rooms.includes(room.id) && Object.keys(e.seats).length)
  return (
    <>
      <Heading title="Halls">
        <ManageTags type="buildings" />
        <button
          className="primary"
          onClick={() => {
            add(true)
            edit({
              id: '',
              block: db.buildings[0] || '',
              floor: 0,
              rows: 6,
              cols: 7,
              blocked: [],
              accessible: [],
            })
          }}
        >
          <Plus />
          Add hall
        </button>
      </Heading>
      <div className="row wrap">
        <Choice label="Building" value={block} onChange={set} options={db.buildings} empty="All buildings" />
        <span className="badge">
          {db.halls.reduce((t, h) => t + cap(h) - h.blocked.length, 0)} usable desks on campus
        </span>
      </div>
      <div className="grid-two halls-grid">
        {db.halls
          .filter((h) => !block || h.block === block)
          .map((h) => (
            <div key={h.id} className="card pad stack hall-card">
              <div className="between">
                <div className="row">
                  <span className="tile">
                    <Building2 />
                  </span>
                  <div>
                    <h3>Hall {h.id}</h3>
                    <small>
                      {h.block} · Floor {h.floor}
                    </small>
                  </div>
                </div>
                <div className="row">
                  <button
                    className="icon-btn"
                    title="Edit floor plan"
                    onClick={() => {
                      edit(h)
                      add(false)
                    }}
                  >
                    <Pencil />
                  </button>
                  <Confirm
                    kind="icon-btn danger"
                    text={'Remove Hall ' + h.id + '? Halls in use cannot be removed.'}
                    action={() =>
                      save('Hall removed', (d) => {
                        d.halls = d.halls.filter((r) => r.id !== h.id)
                      })
                    }
                  >
                    <Trash2 aria-label="Remove hall" />
                  </Confirm>
                </div>
              </div>
              <div className="between">
                <span className="badge">
                  <Armchair />
                  {cap(h) - h.blocked.length} usable
                </span>
                <small>
                  {h.rows} × {h.cols} · {h.accessible.length} accessible · {h.blocked.length} blocked
                </small>
              </div>
            </div>
          ))}
      </div>
      {room && (
        <Modal title={adding ? 'New hall' : 'Hall ' + room.id} close={() => edit(undefined)} wide>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (
                save('Hall saved', (d) => {
                  if (adding) d.halls.push(room)
                  else d.halls[d.halls.findIndex((h) => h.id === room.id)] = room
                })
              )
                edit(undefined)
            }}
          >
            <div className="grid-two">
              <label>
                Hall ID
                <input
                  required
                  value={room.id}
                  disabled={!adding}
                  onChange={(e) => edit({ ...room, id: e.target.value.toUpperCase() })}
                />
              </label>
              <label>
                Building
                <Choice
                  label="Building"
                  value={room.block}
                  onChange={(block) => edit({ ...room, block })}
                  options={db.buildings}
                  required
                  disabled={used}
                />
              </label>
              {(['floor', 'rows', 'cols'] as const).map((k) => (
                <label key={k}>
                  {k === 'cols' ? 'Columns' : k === 'rows' ? 'Rows' : 'Floor'}
                  <input
                    type="number"
                    disabled={used}
                    min={k === 'floor' ? 0 : 1}
                    max={k === 'floor' ? 30 : 20}
                    required
                    value={room[k]}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (n >= 0 && n <= (k === 'floor' ? 30 : 20))
                        edit({ ...room, [k]: n, ...(k === 'floor' ? {} : { blocked: [], accessible: [] }) })
                    }}
                  />
                </label>
              ))}
            </div>
            <p>
              {used
                ? 'Location and dimensions are locked for allocated halls. Move affected assignments before blocking a desk.'
                : 'Changing dimensions clears desk markings.'}{' '}
              Select a desk to cycle through standard, accessible and blocked.
            </p>
            {!!room.cols && !!room.rows && (
              <DeskMap
                hall={room}
                editable
                onClick={(n) => {
                  const accessible = room.accessible.includes(n),
                    blocked = room.blocked.includes(n)
                  edit({
                    ...room,
                    blocked: accessible || blocked ? toggle(room.blocked, n) : room.blocked,
                    accessible: blocked ? room.accessible : toggle(room.accessible, n),
                  })
                }}
              />
            )}
            <button className="primary">Save hall</button>
          </form>
        </Modal>
      )}
    </>
  )
}
function EditSession({ original, close }: { original: Exam; close: () => void }) {
  const { db, save } = useApp()
  const [session, set] = useState(structuredClone(original))
  const [dept, choose] = useState('')
  const [sem, semester] = useState('')
  const [query, search] = useState('')
  const [code, pick] = useState(db.subjects[0]?.id || '')
  const students = db.students.filter(
    (s) =>
      (!dept || s.dept === dept) &&
      (!sem || s.semester === +sem) &&
      (s.name + ' ' + s.id).toLowerCase().includes(query.trim().toLowerCase()),
  )
  function register(ids: string[], add: boolean) {
    const papers = { ...session.papers }
    ids.forEach((id) => {
      if (add) papers[id] = code
      else delete papers[id]
    })
    set({ ...session, papers })
  }
  return (
    <Modal title="Schedule exam session" close={close} wide>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (
            save('Exam draft saved', (d) => {
              const i = d.exams.findIndex((ex) => ex.id === session.id)
              const draft = {
                ...session,
                seats: {},
                duty: Object.fromEntries(
                  Object.entries(session.duty).filter(([r]) => session.rooms.includes(r)),
                ),
              }
              if (i < 0) d.exams.push(draft)
              else d.exams[i] = draft
            })
          )
            close()
        }}
      >
        <div className="row wrap">
          <label className="grow">
            Date
            <input
              type="date"
              required
              value={session.date}
              onChange={(e) => set({ ...session, date: e.target.value })}
            />
          </label>
          <label className="grow">
            Start
            <input
              type="time"
              required
              value={session.start}
              onChange={(e) => set({ ...session, start: e.target.value })}
            />
          </label>
          <label className="grow">
            Duration in minutes
            <input
              type="number"
              min="15"
              max="480"
              required
              value={session.minutes || ''}
              onChange={(e) => set({ ...session, minutes: +e.target.value })}
            />
          </label>
        </div>
        <div>
          <b>Register students by paper</b>
          <p>Filter a group, select a subject and assign it. Repeat for other papers in the same session.</p>
        </div>
        <div className="row wrap">
          <SearchBox value={query} set={search} />
          <Choice
            label="Department"
            value={dept}
            onChange={choose}
            options={db.departments}
            empty="All departments"
          />
          <Choice
            label="Semester"
            value={sem}
            onChange={semester}
            options={[...new Set(db.students.map((s) => String(s.semester)))].map((v) => ({
              value: v,
              label: 'Semester ' + v,
            }))}
            empty="All semesters"
          />
        </div>
        <div className="row wrap">
          <Choice
            label="Subject"
            required
            value={code}
            onChange={pick}
            options={db.subjects.map((s) => ({ value: s.id, label: s.name, detail: s.id }))}
          />
          <button
            type="button"
            className="outline"
            disabled={!code}
            onClick={() =>
              register(
                students.map((s) => s.id),
                true,
              )
            }
          >
            Assign {students.length}
          </button>
          <button
            type="button"
            className="link"
            onClick={() =>
              register(
                students.map((s) => s.id),
                false,
              )
            }
          >
            Remove matches
          </button>
        </div>
        <details>
          <summary>
            {Object.keys(session.papers).length} registered ·{' '}
            {codes(session).join(', ') || 'Select individual students'}
          </summary>
          <div className="scroll-list stack mt-4">
            {students.map((s) => (
              <label className="check" key={s.id}>
                <input
                  type="checkbox"
                  checked={!!session.papers[s.id]}
                  onChange={(e) => register([s.id], e.target.checked)}
                />
                {s.id} · {s.name} · {session.papers[s.id]}
              </label>
            ))}
          </div>
        </details>
        <div className="between">
          <b>Select halls</b>
          <small>
            {session.rooms.reduce((v, id) => {
              const h = db.halls.find((r) => r.id === id)!
              return v + cap(h) - h.blocked.length
            }, 0)}{' '}
            usable seats
          </small>
        </div>
        <div className="choice-list">
          {db.halls.map((h) => (
            <label key={h.id} className="check">
              <input
                type="checkbox"
                checked={session.rooms.includes(h.id)}
                onChange={() => set({ ...session, rooms: toggle(session.rooms, h.id) })}
              />
              {h.id}
            </label>
          ))}
        </div>
        {!!Object.keys(original.seats).length && (
          <p className="danger">
            Saving a schedule change clears the draft seating plan. Generate a fresh plan afterwards.
          </p>
        )}
        <button className="primary">Save draft</button>
      </form>
    </Modal>
  )
}
export function Sessions() {
  const { db, save, now } = useApp()
  const [editing, edit] = useState<Exam>()
  const [filter, set] = useState('Upcoming')
  const list = db.exams
    .filter((e) =>
      filter === 'Drafts'
        ? !e.published
        : filter === 'Upcoming'
          ? e.date >= dateKey(now)
          : e.date < dateKey(now),
    )
    .sort(dateOrder)
  return (
    <>
      <Heading title="Exam sessions">
        <button
          className="primary"
          onClick={() =>
            edit({
              id: uniqueId(),
              date: dateKey(),
              start: '09:30',
              minutes: 180,
              rule: 'Alternate',
              published: false,
              papers: {},
              rooms: [],
              seats: {},
              duty: {},
              attendance: {},
            })
          }
        >
          <Plus />
          New session
        </button>
      </Heading>
      <div className="segmented self-start">
        {['Upcoming', 'Drafts', 'Past'].map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="card session-list">
        {list.map((e) => (
          <section key={e.id} className="session-line">
            <div className="between">
              <div className="row">
                <span className="tile">
                  <CalendarDays />
                </span>
                <div>
                  <h3>{fmt(e.date)}</h3>
                  <small>{times(e)}</small>
                </div>
              </div>
              <div className="row">
                <span className={'badge ' + (e.published ? 'green' : '')}>
                  {e.published ? 'Published' : 'Draft'}
                </span>
                {!e.published && (
                  <>
                    <button className="icon-btn" aria-label="Edit schedule" onClick={() => edit(e)}>
                      <Pencil />
                    </button>
                    <Confirm
                      kind="icon-btn danger"
                      text="Remove this draft and all draft placements?"
                      action={() =>
                        save('Draft removed', (d) => {
                          d.exams = d.exams.filter((o) => o.id !== e.id)
                        })
                      }
                    >
                      <Trash2 aria-label="Delete draft" />
                    </Confirm>
                  </>
                )}
              </div>
            </div>
            <p>
              {codes(e)
                .map((c) => subject(db, c))
                .join(' · ')}
            </p>
            <div className="between">
              <small>
                {Object.keys(e.papers).length} {Object.keys(e.papers).length === 1 ? 'student' : 'students'} ·{' '}
                {e.rooms.length} {e.rooms.length === 1 ? 'hall' : 'halls'}
              </small>
              <LinkButton page="Seat Allocation" id={e.id}>
                {e.published ? 'View seating' : 'Allocate seats'}
              </LinkButton>
            </div>
          </section>
        ))}
        {!list.length && <Empty>No sessions in this view.</Empty>}
      </div>
      {editing && <EditSession original={editing} close={() => edit(undefined)} />}
    </>
  )
}
