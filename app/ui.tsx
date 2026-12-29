import { Choice } from './menus'
import { createContext, useContext, useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Search, CalendarDays, ArrowRight, Inbox } from 'lucide-react'
import { DB, Profile, Exam, asDate, clock, codes, sessionsByPriority, fmt, subject, ends } from '../lib/model'

type Context = {
  db: DB
  user: Profile
  now: Date
  dark: boolean
  offlineStatus: string
  toggleTheme: () => void
  save: (text: string, edit: (db: DB) => void) => boolean
  restore: (data: DB) => void
  flash: (text: string) => void
  go: (page: string, id?: string) => void
  page: string
  examId: string
  setExam: (id: string) => void
  findProfile: () => void
}
export const AppContext = createContext<Context>(null!)
export const useApp = () => useContext(AppContext)
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content aria-describedby={undefined} className={'modal ' + (wide ? 'wide' : '')}>
          <div className="between modal-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function Confirm({
  text,
  action,
  children,
  kind = 'outline',
  disabled = false,
}: {
  text: string
  action: () => void
  children: ReactNode
  kind?: string
  disabled?: boolean
}) {
  const [open, set] = useState(false)
  return (
    <>
      <button type="button" className={kind} disabled={disabled} onClick={() => set(true)}>
        {children}
      </button>
      {open && (
        <Modal title="Confirm action" close={() => set(false)}>
          <p>{text}</p>
          <div className="row end mt-5">
            <button className="outline" onClick={() => set(false)}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                set(false)
                action()
              }}
            >
              Confirm
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function Heading({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="between title-line">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row wrap">{children}</div>
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  )
}
export function SearchBox({
  value,
  set,
  placeholder = 'Search by name or USN',
}: {
  value: string
  set: (q: string) => void
  placeholder?: string
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function ExamSelect({
  exams,
  value,
  onChange,
  student,
}: {
  exams: Exam[]
  value?: string
  onChange?: (id: string) => void
  student?: string
}) {
  const { setExam, db, now } = useApp()
  return (
    <Choice
      label="Exam session"
      icon={CalendarDays}
      className="select-exam"
      value={value || ''}
      onChange={onChange || setExam}
      options={sessionsByPriority(exams, now).map((e) => ({
        value: e.id,
        label:
          fmt(e.date, { day: 'numeric', month: 'short', year: 'numeric' }) +
          ' · ' +
          clock(asDate(e)) +
          (!e.published ? ' · Draft' : ends(e) <= now ? ' · Past' : ''),
        detail: student ? subject(db, e.papers[student]) : codes(e).join(' · '),
      }))}
    />
  )
}
export function LinkButton({ page, children, id }: { page: string; children: ReactNode; id?: string }) {
  const { go } = useApp()
  return (
    <button className="link" onClick={() => go(page, id)}>
      {children}
      <ArrowRight />
    </button>
  )
}
export function Stat({ name, value, icon }: { name: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="stat">
      <span className="tile">{icon}</span>
      <div>
        <small>{name}</small>
        <strong>{value}</strong>
      </div>
    </div>
  )
}
export function useSession(list: Exam[]) {
  const { now, examId } = useApp()
  return list.find((e) => e.id === examId) || sessionsByPriority(list, now)[0]
}
export const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : 'Unable to complete this action.'
export const timestamp = (at: string) =>
  new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
