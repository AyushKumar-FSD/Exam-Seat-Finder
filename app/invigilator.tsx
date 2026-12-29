import { Choice } from './menus'
import { useEffect, useRef, useState } from 'react'
import {
  Users,
  UserCheck,
  UserMinus,
  Clock3,
  ScanLine,
  Camera,
  ImagePlus,
  ClipboardCheck,
  CircleCheck,
  ArrowRight,
} from 'lucide-react'
import {
  useApp,
  Heading,
  Stat,
  ExamSelect,
  SearchBox,
  useSession,
  Empty,
  errorMessage,
  LinkButton,
} from './ui'
import { dateOrder, ends, fmt, hallOf, seatName, ticket, times } from '../lib/model'
import { DeskMap } from './map'
import { Export } from './people'

function Scanner({ verify }: { verify: (value: string) => void }) {
  const { flash } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  const upload = useRef<File | null>(null)
  const [camera, set] = useState(false)
  const [ref, edit] = useState('')
  async function read(frame: ImageBitmap | HTMLVideoElement, w: number, h: number) {
    if (!w || !h) return
    const { default: scan } = await import('jsqr')
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1300 / Math.max(w, h))
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return scan(pixels.data, pixels.width, pixels.height)?.data
  }
  useEffect(() => {
    if (!camera) return
    let stream: MediaStream | undefined,
      stopped = false,
      task: ReturnType<typeof setTimeout>
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          flash('Camera access requires HTTPS or localhost and a supported browser. Try a QR image.')
          set(false)
          return
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const player = video.current!
        stream.getVideoTracks()[0].onended = () => {
          if (stopped) return
          flash('Camera disconnected. Try again or upload a QR image.')
          set(false)
        }
        player.srcObject = stream
        await player.play()
        async function detect() {
          if (stopped) return
          try {
            const code = await read(player, player.videoWidth, player.videoHeight)
            if (code && !stopped) {
              verify(code)
              set(false)
              return
            }
            if (!stopped) task = setTimeout(detect, 400)
          } catch {
            if (stopped) return
            flash('Camera scan failed. Try an image or reference.')
            set(false)
          }
        }
        detect()
      } catch (err) {
        if (!stopped) {
          const reason = err instanceof DOMException ? err.name : ''
          const message =
            reason === 'NotAllowedError' ? 'Camera permission denied.' :
            reason === 'NotFoundError' ? 'No camera found.' :
            reason === 'NotReadableError' ? 'Camera busy or disconnected.' :
            'Camera unavailable.'
          flash(message + ' Upload a QR image or enter the reference.')
          set(false)
        }
      }
    }
    start()
    return () => {
      stopped = true
      clearTimeout(task)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [camera])
  return (
    <div className="stack">
      <p>Scan the QR code or enter the reference on the seat slip.</p>
      <div className="row wrap">
        <button
          className="outline"
          onClick={() => {
            upload.current = null
            verify('')
            edit('')
            set(!camera)
          }}
        >
          <Camera />
          {camera ? 'Stop camera' : 'Start camera'}
        </button>
        <label className="outline file">
          <ImagePlus />
          QR image
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const input = e.currentTarget
              const file = input.files?.[0]
              input.value = ''
              if (!file) return
              upload.current = file
              set(false)
              verify('')
              edit('')
              let bitmap: ImageBitmap | undefined
              try {
                if (file.size > 10000000) throw Error('Use an image smaller than 10 MB.')
                bitmap = await createImageBitmap(file)
                const code = await read(bitmap, bitmap.width, bitmap.height)
                if (!input.isConnected || upload.current !== file) return
                if (!code) throw Error('No QR code found. Crop the image around the code.')
                verify(code)
              } catch (err) {
                if (input.isConnected && upload.current === file) {
                  flash(err instanceof DOMException ? 'Use a readable QR image, such as PNG or JPG.' : errorMessage(err))
                }
              } finally {
                bitmap?.close()
                if (upload.current === file) upload.current = null
              }
            }}
          />
        </label>
      </div>
      {camera && <video muted playsInline ref={video} className="w-full rounded-xl" />}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          upload.current = null
          set(false)
          verify(ref.trim())
        }}
      >
        <label>
          Verification reference
          <input
            required
            placeholder="ESF2-…"
            value={ref}
            onChange={(e) => {
              upload.current = null
              set(false)
              verify('')
              edit(e.target.value)
            }}
          />
        </label>
        <button className="primary">
          <ScanLine />
          Verify seat
        </button>
      </form>
    </div>
  )
}
export function Invigilator() {
  const { db, user, now, page, save, go } = useApp()
  const exams = db.exams.filter((e) => e.published && Object.values(e.duty).includes(user.id)).sort(dateOrder)
  const exam = useSession(exams)
  const [query, search] = useState('')
  const [result, verify] = useState('')
  const [filter, set] = useState('')
  if (!exam) return <Empty>No published hall duties yet. Assign a hall in the Admin portal first.</Empty>
  const room = Object.keys(exam.duty).find((h) => exam.duty[h] === user.id)!
  const hall = hallOf(db, room)
  const roster = db.students
    .filter((s) => exam.seats[s.id]?.hall === room)
    .sort((a, b) => exam.seats[a.id].n - exam.seats[b.id].n)
  const present = roster.filter((s) => exam.attendance[s.id] === 'Present').length
  const absent = roster.filter((s) => exam.attendance[s.id] === 'Absent').length
  const desk = (id: string) => seatName(hall, exam.seats[id].n)
  const match = roster.find((s) => ticket(exam.seats[s.id]) === result)
  const filtered = roster.filter(
    (s) =>
      (s.name + ' ' + s.id + ' ' + desk(s.id)).toLowerCase().includes(query.trim().toLowerCase()) &&
      (!filter || (exam.attendance[s.id] || 'Pending') === filter),
  )
  const status = (id: string) => (
    <Choice
      label={'Attendance for ' + id}
      className={'status-' + (exam.attendance[id] || 'Pending')}
      value={exam.attendance[id] || 'Pending'}
      options={['Pending', 'Present', 'Absent']}
      onChange={(value) => {
        save('Attendance updated for ' + id, (d) => {
          const record = d.exams.find((e) => e.id === exam.id)!.attendance
          if (value === 'Present' || value === 'Absent') record[id] = value
          else delete record[id]
        })
      }}
    />
  )
  return (
    <>
      <Heading title={'Hall ' + room} sub={hall.block + ' · Floor ' + hall.floor + ' · ' + times(exam)}>
        <ExamSelect
          exams={exams}
          value={exam.id}
          onChange={(id) => {
            verify('')
            search('')
            go(page, id)
          }}
        />
      </Heading>
      {page === 'Verify Slip' ? (
        <div className="grid-two">
          <section className="card pad stack">
            <h2>Verify a seat slip</h2>
            <Scanner key={exam.id} verify={verify} />
          </section>
          <section className="card pad stack">
            <h2>Verification result</h2>
            {!result ? (
              <Empty>Waiting for a slip</Empty>
            ) : match ? (
              <>
                <span className="badge green">
                  <CircleCheck />
                  Matches this session and hall
                </span>
                <h2>{match.name}</h2>
                <p>
                  {match.id} · {exam.papers[match.id]} · Seat {desk(match.id)}
                </p>
                <p>Check the student’s ID before marking attendance.</p>
                {status(match.id)}
              </>
            ) : (
              <p className="danger">
                No match. Check the selected exam and hall, or ask for the latest slip.
              </p>
            )}
          </section>
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat name="Assigned" value={roster.length} icon={<Users />} />
            <Stat name="Present" value={present} icon={<UserCheck />} />
            <Stat name="Absent" value={absent} icon={<UserMinus />} />
            <Stat name="Pending" value={roster.length - present - absent} icon={<Clock3 />} />
          </div>
          {page === 'Dashboard' ? (
            <div className="split">
              <section className="card pad stack">
                <h2>Hall layout</h2>
                <DeskMap
                  hall={hall}
                  occupied={Object.fromEntries(roster.map((s) => [exam.seats[s.id].n, s.name]))}
                />
              </section>
              <section className="card pad stack compact-list">
                <button className="primary" onClick={() => go('Verify Slip', exam.id)}>
                  <ScanLine />
                  Verify seat slip
                </button>
                <button className="outline" onClick={() => go('Attendance', exam.id)}>
                  <ClipboardCheck />
                  Mark attendance
                </button>
                <h3>Upcoming duties</h3>
                {exams
                  .filter((e) => ends(e) > now)
                  .map((e) => (
                    <button key={e.id} className="profile-option" onClick={() => go('Attendance', e.id)}>
                      <div>
                        <b>
                          {fmt(e.date)} · {Object.keys(e.duty).find((r) => e.duty[r] === user.id)}
                        </b>
                        <small>{times(e)}</small>
                      </div>
                      <ArrowRight />
                    </button>
                  ))}
                <LinkButton page="Help & Support">Report an incident</LinkButton>
              </section>
            </div>
          ) : (
            <section className="card pad stack">
              <div className="between">
                <h2>Attendance</h2>
                <Export
                  name={'Attendance ' + exam.date + ' ' + room}
                  columns={['Desk', 'Student', 'USN', 'Subject', 'Attendance']}
                  rows={filtered.map((s) => [
                    desk(s.id),
                    s.name,
                    s.id,
                    exam.papers[s.id],
                    exam.attendance[s.id] || 'Pending',
                  ])}
                />
              </div>
              <div className="row wrap">
                <SearchBox value={query} set={search} placeholder="Name, USN or desk" />
                <Choice
                  label="Attendance filter"
                  value={filter}
                  onChange={set}
                  empty="All statuses"
                  options={['Pending', 'Present', 'Absent']}
                />
              </div>
              <div className="table-wrap">
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Desk</th>
                      <th>Student</th>
                      <th>USN</th>
                      <th>Subject</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <span className="badge">{desk(s.id)}</span>
                        </td>
                        <td>
                          <b>{s.name}</b>
                          <small className="mobile-details">
                            {s.id} · {exam.papers[s.id]}
                          </small>
                        </td>
                        <td>{s.id}</td>
                        <td>{exam.papers[s.id]}</td>
                        <td>{status(s.id)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filtered.length && <Empty>No matching students.</Empty>}
              </div>
            </section>
          )}
        </>
      )}
    </>
  )
}
