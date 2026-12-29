import { useState } from 'react'
import {
  ArrowRightLeft,
  Bell,
  CheckCheck,
  Download,
  HardDrive,
  Moon,
  RotateCcw,
  Upload,
  LifeBuoy,
  Sun,
} from 'lucide-react'
import { validate, notify, dateKey, DB } from '../lib/model'
import { seed } from '../lib/seed'
import { saveFile } from '../lib/files'
import { filePrefix } from '../lib/brand'
import { useApp, Confirm, Modal, Heading, Empty, timestamp, errorMessage } from './ui'

export function Shared() {
  const { db, now, user, go, page, save, flash, restore, findProfile, toggleTheme, dark, offlineStatus } = useApp()
  const [backup, setBackup] = useState<DB>()
  const [body, set] = useState('')
  const visible = (n: DB['notices'][number]) => n.to === user.id || n.to === 'ALL'
  const notes = db.notices.filter(visible)
  const open = notes.filter((n) => !n.read).length
  const issues = db.issues.filter((i) => i.from === user.id)
  if (page === 'Notifications')
    return (
      <>
        <Heading title="Notifications" sub={open + ' unread updates'}>
          <button
            className="outline"
            disabled={!open}
            onClick={() =>
              save('Messages marked as read', (d) => {
                d.notices.filter(visible).forEach((n) => (n.read = true))
              })
            }
          >
            <CheckCheck />
            Mark all read
          </button>
        </Heading>
        <section className="card pad stack">
          {notes.map((n, i) => (
            <div className="notice row" key={i}>
              <span className={'tile ' + (n.read ? 'quiet' : '')}>
                <Bell />
              </span>
              <div>
                <b>{n.text}</b>
                <small>{timestamp(n.at)}</small>
              </div>
            </div>
          ))}
          {!notes.length && <Empty>You’re up to date.</Empty>}
        </section>
      </>
    )
  if (page === 'Help & Support')
    return (
      <>
        <Heading title="Help & Support" />
        <div className="split">
          <div className="card pad stack">
            <h2>Frequently asked questions</h2>
            {[
              [
                'How do I find my seat?',
                'Open Seat Map in the Student portal and choose your exam. The highlighted desk is yours. Directions shows the route from the main gate.',
              ],
              [
                'How can I see a different portal?',
                'Select the portal menu at the top of the screen. Switch to Admin to manage allocations or Invigilator to verify a seat slip and mark attendance.',
              ],
              [
                'How do I change my allocation?',
                'Report the issue with your exam code. An administrator can review it in More → Issues and move your seat in Seating.',
              ],
              [
                'Can I use a slip offline?',
                'Download a PDF in My exams before leaving campus. Check for changes before the exam. A new seat invalidates the previous QR code.',
              ],
              [
                'Where is my information stored?',
                'This is an independent portfolio demo with fictional records. It only saves data in this browser profile on this site. Export a backup before clearing site data.',
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
            <details>
              <summary>How can I scan a QR code if my phone and laptop have different local storage?</summary>
              <p>
                Each browser creates its own seat references. The scanner needs the same reference as the
                student's slip.
              </p>
              <p>
                <strong>Scan with the laptop webcam.</strong> On the laptop, open Student → My exams,
                select the exam and choose Save QR image. Send the PNG to your phone and open it full screen.
                Use the same laptop browser to scan it.
              </p>
              <p>
                <strong>Scan with the phone camera.</strong> On the laptop, open Admin → initials → Settings →
                Back up data. Transfer the JSON file to your phone. <strong>Back up any phone edits first</strong>
                {' '}because restoring replaces the phone's workspace. In the phone's Admin settings, choose
                Restore backup and select the file. Display the student's slip on the laptop.
              </p>
              <p>
                On the scanning device, switch to the assigned invigilator, check the hall and exam time,
                then open Verify slip → Start camera. Allow camera access and point it at the other screen.
                Attendance stays on the device where you record it.
              </p>
            </details>
          </div>
          <section className="card pad stack">
            <h2 className="row">
              <LifeBuoy />
              Report an issue
            </h2>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                if (
                  body.trim() &&
                  save('Issue submitted', (d) => {
                    d.issues.unshift({
                      from: user.id,
                      at: now.toISOString(),
                      text: body.trim(),
                      closed: false,
                    })
                    notify(d, 'ADMIN', 'New report from ' + user.id + '. Open Issues to review.')
                  })
                )
                  set('')
              }}
            >
              <label>
                Describe the problem
                <textarea
                  value={body}
                  onChange={(e) => set(e.target.value)}
                  required
                  maxLength={500}
                  placeholder="Include the exam code, hall or desk number."
                  rows={4}
                />
              </label>
              <button className="primary" disabled={!body.trim()}>
                Submit report
              </button>
            </form>
            {issues.map((issue, i) => (
              <p key={i}>
                <span className="badge">{issue.closed ? 'Resolved' : 'Open'}</span> {issue.text}
              </p>
            ))}
          </section>
        </div>
      </>
    )
  return (
    <>
      <Heading title="Settings" />
      <div className="grid-two">
        <section className="card pad stack">
          <h2>Preferences</h2>
          <div className="between">
            <div>
              <b>Appearance</b>
              <p>{dark ? 'Dark' : 'Light'} theme</p>
            </div>
            <button className="outline" onClick={toggleTheme}>
              {dark ? <Sun /> : <Moon />}Switch theme
            </button>
          </div>
          <hr />
          <div className="between">
            <div>
              <b>{user.role}</b>
              <p>{user.id}</p>
            </div>
            <button className="outline" onClick={findProfile}>
              <ArrowRightLeft />
              Find a profile
            </button>
          </div>
          <button className="link" onClick={() => go('Help & Support')}>
            Help & Support
          </button>
        </section>
        <section className="card pad stack">
          <h2 className="row">
            <HardDrive />
            Local storage
          </h2>
          <div>
            <b>{((JSON.stringify(db).length * 2) / 1048576).toFixed(2)} MB estimated</b>
            <p>
              {db.students.length} students · {db.exams.length} exam sessions · {db.halls.length} halls
            </p>
            <p role="status">{offlineStatus}</p>
          </div>
          <p>
            Demo records are shared between portals in this browser. Use fictional data only. Clearing site
            data removes the workspace.
          </p>
          {user.role === 'Admin' ? (
            <>
              <div className="row wrap">
                <button
                  className="primary"
                  onClick={() =>
                    saveFile(filePrefix + '-' + dateKey() + '.json', JSON.stringify(db), 'application/json')
                  }
                >
                  <Download />
                  Back up data
                </button>
                <label className="outline file">
                  <Upload />
                  Restore backup
                  <input
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      try {
                        if (file.size > 5000000) throw Error('Backup too large.')
                        setBackup(validate(JSON.parse(await file.text())))
                      } catch (err) {
                        flash('Invalid backup. ' + errorMessage(err))
                      }
                    }}
                  />
                </label>
              </div>
              <Confirm
                text="Replace all local edits, reports and attendance with a fresh sample campus? Download a backup to keep your work."
                action={() => restore(seed())}
                kind="outline danger"
              >
                <RotateCcw />
                Reset demo data
              </Confirm>
            </>
          ) : (
            <p>Switch to Admin for backups, restore and demo reset.</p>
          )}
        </section>
      </div>
      {backup && (
        <Modal title="Restore workspace?" close={() => setBackup(undefined)}>
          <div className="stack">
            <p>
              Replace all current records with {backup.students.length} students, {backup.exams.length}{' '}
              sessions and {backup.halls.length} halls from this file?
            </p>
            <button className="primary" onClick={() => restore(backup)}>
              Replace local data
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
