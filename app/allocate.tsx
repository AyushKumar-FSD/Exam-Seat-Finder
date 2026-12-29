import { Choice } from './menus'
import { useMemo, useState } from 'react'
import { Armchair, CheckCircle2, CircleAlert, DoorClosed, Send, Users, WandSparkles } from 'lucide-react'
import {
  allocate,
  cap,
  Exam,
  hallOf,
  notifyChanges,
  overlaps,
  seatIssues,
  seatName,
  uniqueId,
  available,
  ends,
} from '../lib/model'
import { Confirm, Empty, ExamSelect, Heading, Modal, SearchBox, Stat, useApp, useSession } from './ui'
import { DeskMap } from './map'

export function Allocation() {
  const { db } = useApp()
  const e = useSession(db.exams)
  return e ? <Planner original={e} key={e.id} /> : <Empty>Schedule an exam first.</Empty>
}
function Planner({ original }: { original: Exam }) {
  const { db, save, flash, now, setExam } = useApp()
  const [draft, stage] = useState<Exam>()
  const [comparing, compare] = useState(!original.published && !Object.keys(original.seats).length)
  const [hallId, view] = useState('')
  const [closed, shut] = useState('')
  const [query, search] = useState('')
  const [usn, pick] = useState('')
  const [desk, choose] = useState<number>()
  const e = draft || original
  const expired = ends(e) < now
  const hall = hallOf(db, e.rooms.includes(hallId) ? hallId : e.rooms[0])
  const stats = useMemo(() => seatIssues(db, e), [db, e])
  const capacity = e.rooms.reduce((n, r) => {
    const h = hallOf(db, r)
    return n + cap(h) - h.blocked.length
  }, 0)
  const entries = Object.entries(e.seats)
  const total = Object.keys(e.papers).length
  const occupied = Object.fromEntries(
    entries.filter(([, s]) => s.hall === hall.id).map(([id, s]) => [s.n, id]),
  )
  const changed = entries.filter(([id, s]) => s.token !== original.seats[id]?.token).length
  const free = db.halls.filter(
    (h) => !e.rooms.includes(h.id) && !db.exams.some((b) => overlaps(e, b) && b.rooms.includes(h.id)),
  )
  const people = db.students.filter((s) => e.papers[s.id])
  const selected = people.find((s) => s.id === usn)
  const matches = people.filter((s) =>
    (s.id + ' ' + s.name).toLowerCase().includes(query.toLowerCase().trim()),
  )
  const plan = useMemo(
    () =>
      !comparing
        ? []
        : (['Sequential', 'Alternate', 'Strict'] as const).map((rule) => {
            const sample = { ...e, rule, seats: allocate(db, e, rule) }
            return {
              sample,
              halls: new Set(Object.values(sample.seats).map((s) => s.hall)).size,
              ...seatIssues(db, sample),
            }
          }),
    [db, e, comparing],
  )
  function show(next: Exam) {
    const seats = { ...next.seats }
    for (const [id, s] of Object.entries(seats)) {
      const old = original.seats[id]
      if (old && old.hall === s.hall && old.n === s.n) seats[id] = old
    }
    stage({ ...next, seats })
    pick('')
    choose(undefined)
  }
  function commit(publish: boolean) {
    if (
      save(publish ? 'Seating plan published' : 'Draft saved', (d) => {
        const updated = { ...e, published: publish }
        d.exams[d.exams.findIndex((o) => o.id === e.id)] = updated
        if (publish) notifyChanges(d, original, updated)
      })
    ) {
      stage(undefined)
      pick('')
      choose(undefined)
    }
  }
  function move(n: number) {
    if (!selected || expired) return
    if (!available(hall, n, selected))
      return flash('Select an available desk matching the accessibility requirement.')
    const other = occupied[n],
      old = e.seats[usn]
    if (other === usn) return
    const seats = { ...e.seats }
    if (other) {
      const person = people.find((s) => s.id === other)!
      if (!old || !available(hallOf(db, old.hall), old.n, person))
        return flash('Choose an empty desk or a compatible swap.')
      seats[other] = { ...old, token: uniqueId() }
    }
    seats[usn] = { hall: hall.id, n, token: uniqueId() }
    show({ ...e, seats })
  }
  function relocate() {
    const remaining = e.rooms.filter((r) => r !== closed)
    const kept = Object.fromEntries(entries.filter(([, s]) => s.hall !== closed))
    const rooms = [...remaining, ...free.map((h) => h.id)]
    if (!rooms.length) return flash('No other hall is available. Add a hall first.')
    const seats = allocate(db, { ...e, rooms }, e.rule, kept)
    const duty = { ...e.duty }
    const used = rooms.filter((r) => remaining.includes(r) || Object.values(seats).some((s) => s.hall === r))
    const replacement = used.find((r) => !remaining.includes(r))
    if (replacement && duty[closed]) duty[replacement] = duty[closed]
    delete duty[closed]
    if (!used.length) return flash('No suitable seats. Add another hall first.')
    show({ ...e, seats, rooms: used, duty })
    view(replacement || used[0])
    shut('')
  }
  const invalid = !!stats.errors.length || !!stats.missing.length
  return (
    <>
      <Heading
        title="Seat allocation"
        sub={
          expired
            ? 'Completed session · Read only'
            : draft
              ? 'Preview · Review changes before publishing.'
              : original.published
                ? 'Published · Students can see their seats.'
                : 'Draft · Choose a plan to preview.'
        }
      >
        <ExamSelect
          exams={db.exams}
          value={original.id}
          onChange={(id) => {
            if (!draft || confirm('Discard this preview?')) setExam(id)
          }}
        />
      </Heading>
      <div className="stats">
        <Stat name="Registered" value={total} icon={<Users />} />
        <Stat name="Usable seats" value={capacity} icon={<Armchair />} />
        <Stat name="Assigned" value={entries.length} icon={<CheckCircle2 />} />
        <Stat name="Unassigned" value={stats.missing.length} icon={<CircleAlert />} />
      </div>
      {!expired && (
        <section className="card pad stack">
          <div className="between">
            <button
              className={entries.length ? 'outline' : 'primary'}
              onClick={() => compare(!comparing)}
              aria-expanded={comparing}
            >
              <WandSparkles />
              {comparing ? 'Hide comparison' : 'Compare plans'}
            </button>
            {!!entries.length && (
              <button className="outline danger" onClick={() => shut(hall.id)}>
                <DoorClosed />
                Close a hall
              </button>
            )}
          </div>
          {comparing && (
            <>
              <p>
                Sequential fills desks in order. Alternate mixes papers and departments. Strict keeps students
                taking the same paper apart.
              </p>
              <div className="table-wrap">
                <table className="plan-table">
                  <thead>
                    <tr>
                      {[
                        'Strategy',
                        'Halls used',
                        'Empty desks',
                        'Same-paper pairs',
                        'Unassigned',
                        'Action',
                      ].map((t) => (
                        <th key={t}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {plan.map(({ sample, halls, neighbors, missing }) => (
                      <tr key={sample.rule}>
                        <td>
                          <b>{sample.rule}</b>
                          <small className="mobile-details">
                            {halls} halls · {capacity - total + missing.length} empty desks
                            <br />
                            {neighbors} same-paper pairs · {missing.length} unassigned
                          </small>
                        </td>
                        <td>{halls}</td>
                        <td>{capacity - total + missing.length}</td>
                        <td>{neighbors}</td>
                        <td>{missing.length}</td>
                        <td>
                          <button
                            className="outline"
                            aria-label={'Preview ' + sample.rule}
                            onClick={() => {
                              show(sample)
                              compare(false)
                            }}
                          >
                            Preview
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div className="between">
            <b>
              {e.rule} plan {draft && ' · ' + changed + ' seats changed'}
            </b>
            <div className="row wrap">
              {draft && (
                <button className="link" onClick={() => stage(undefined)}>
                  Discard preview
                </button>
              )}
              {!original.published && (
                <button
                  className="outline"
                  onClick={() => commit(false)}
                  disabled={!draft || !!stats.errors.length}
                >
                  Save draft
                </button>
              )}
              {(draft || (!original.published && entries.length > 0)) && (
                <Confirm
                  kind="primary"
                  disabled={invalid || (!draft && original.published)}
                  action={() => commit(true)}
                  text={`Publish this plan and notify ${original.published ? changed : total} students? Superseded slips will expire.`}
                >
                  <Send />
                  Publish plan
                </Confirm>
              )}
            </div>
          </div>
          {(invalid || stats.neighbors > 0 || e.rooms.length > Object.keys(e.duty).length || draft) && (
            <div className="hint">
              <b>{invalid ? 'Review required' : 'No blocking conflicts'}</b> · {stats.neighbors} adjacent
              same-paper pairs · {e.rooms.length - Object.keys(e.duty).length} halls without invigilators
              {stats.errors.slice(0, 4).map((err) => (
                <p className="danger" key={err}>
                  {err}
                </p>
              ))}
              {stats.missing.length > 0 && (
                <details>
                  <summary>
                    {stats.missing.length} unassigned · Check capacity, reserved desks and seating rules
                  </summary>
                  <p>{stats.missing.join(', ')}</p>
                </details>
              )}
            </div>
          )}
          {!!free.length && (
            <details>
              <summary>Add another hall</summary>
              <div className="row wrap mt-4">
                {free.map((h) => (
                  <button
                    className="outline"
                    key={h.id}
                    onClick={() => {
                      show({ ...e, rooms: [...e.rooms, h.id] })
                      view(h.id)
                    }}
                  >
                    + {h.id}
                  </button>
                ))}
              </div>
            </details>
          )}
        </section>
      )}
      <div className="split">
        <section className="card pad stack">
          <div className="between">
            <h3>Room layout</h3>
            <Choice
              label="Preview hall"
              value={hall.id}
              options={e.rooms.map((r) => ({ value: r, label: 'Hall ' + r }))}
              onChange={(r) => {
                view(r)
                choose(undefined)
              }}
            />
          </div>
          <small>
            {hall.block} · Floor {hall.floor} · {Object.keys(occupied).length} assigned
          </small>
          <DeskMap
            hall={hall}
            occupied={occupied}
            mine={e.seats[usn]?.hall === hall.id ? e.seats[usn].n : undefined}
            onClick={(n) => {
              if (selected && !expired) move(n)
              else {
                choose(n)
                if (occupied[n]) pick(occupied[n])
              }
            }}
          />
          {desk && !selected && <p>{seatName(hall, desk)} · No occupant</p>}
        </section>
        <section className="card pad stack">
          <h3>{expired ? 'Student lookup' : 'Move or swap a seat'}</h3>
          <SearchBox value={query} set={search} />
          {selected ? (
            <div className="hint stack">
              <b>
                {selected.name} · {selected.id}
              </b>
              <p>
                {e.papers[usn]} · {selected.accessible ? 'Accessible' : 'Standard'} desk ·{' '}
                {e.seats[usn]
                  ? e.seats[usn].hall + ' / ' + seatName(hallOf(db, e.seats[usn].hall), e.seats[usn].n)
                  : 'No seat'}
              </p>
              {!expired && (
                <p>
                  Select a hall and click a compatible desk to move this student or swap with its occupant.
                </p>
              )}
              <button
                className="link"
                onClick={() => {
                  pick('')
                  choose(undefined)
                }}
              >
                Clear selection
              </button>
            </div>
          ) : (
            <div className="stack scroll-list">
              {matches.slice(0, 24).map((s) => (
                <button
                  className="between text-left"
                  key={s.id}
                  onClick={() => {
                    pick(s.id)
                    if (e.seats[s.id]) view(e.seats[s.id].hall)
                  }}
                >
                  <div>
                    <b>{s.name}</b>
                    <small>{s.id}</small>
                  </div>
                  <span className="badge">{e.seats[s.id]?.hall || 'Unassigned'}</span>
                </button>
              ))}
              <small>
                Showing {Math.min(24, matches.length)} of {matches.length}. Search by USN for a specific
                student.
              </small>
            </div>
          )}
        </section>
      </div>
      {closed && (
        <Modal title="Emergency reallocation" close={() => shut('')}>
          <div className="stack">
            <p>
              Select an unavailable hall for this session. Keep other students in place, move affected
              students to free desks, then review the changes before publishing.
            </p>
            <Choice label="Unavailable hall" value={closed} onChange={shut} options={e.rooms} />
            <button className="primary" onClick={relocate}>
              Preview reallocation
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
