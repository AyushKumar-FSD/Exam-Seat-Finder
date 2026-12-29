'use client'
import { useEffect, useRef, useState } from 'react'
import {
  X,
  Settings,
  CircleHelp,
  ChevronDown,
  GraduationCap,
  Moon,
  Bell,
  Sun,
  LogOut,
  Building2,
  ChartColumnBig,
  ShieldCheck,
  ClipboardList,
  ArrowRightLeft,
  BookOpen,
  Check,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react'
import { Menu, Action } from './menus'
import { appName, filePrefix } from '../lib/brand'
import { DB, Profile, Role, key, validate, who } from '../lib/model'
import { seed, upgradeDemo } from '../lib/seed'
import { AppContext, Modal, SearchBox, errorMessage } from './ui'
import { StudentPortal } from './student'
import { Admin } from './admin'
import { Invigilator } from './invigilator'
import { Shared } from './shared'
import { saveFile } from '../lib/files'

const navigation: Record<Role, [string, string][]> = {
  Student: [
    ['Dashboard', 'Overview'],
    ['My Exams', 'My exams'],
    ['Seat Map', 'Seat map'],
    ['Campus Guide', 'Directions'],
  ],
  Admin: [
    ['Dashboard', 'Overview'],
    ['Students', 'Students'],
    ['Exam Sessions', 'Exams'],
    ['Seat Allocation', 'Seating'],
  ],
  Invigilator: [
    ['Dashboard', 'Overview'],
    ['Attendance', 'Attendance'],
    ['Verify Slip', 'Verify slip'],
  ],
}
const more: [string, LucideIcon][] = [
  ['Halls', Building2],
  ['Subjects', BookOpen],
  ['Invigilators', UserRoundCheck],
  ['Reports', ChartColumnBig],
  ['Issues', ClipboardList],
]
const icons = { Student: GraduationCap, Admin: ShieldCheck, Invigilator: UserRoundCheck }
const roleNames: Role[] = ['Student', 'Admin', 'Invigilator']
const defaultUser = (db: DB): Profile =>
  db.students.length ? { role: 'Student', id: db.students[0].id } : { role: 'Admin', id: 'ADMIN' }
const userKey = 'esf_profile'
function Brand() {
  return (
    <span className="brand">
      <img width="37" height="37" src="./icon.svg" alt="" />
      <span>{appName}</span>
    </span>
  )
}
function PortalOptions({ db, user, login }: { db: DB; user: Profile | null; login: (p: Profile) => void }) {
  return roleNames.map((role) => {
    const Icon = icons[role]
    const id = role === 'Student' ? db.students[0]?.id : role === 'Admin' ? 'ADMIN' : db.staff[0]?.id
    const choose = () => {
      if (user?.role !== role) login({ role, id })
    }
    return user ? (
      <Action key={role} disabled={!id} selected={user.role === role} icon={Icon} run={choose}>
        {role}
      </Action>
    ) : (
      <button className="profile-option" key={role} disabled={!id} onClick={choose}>
        <span className="tile">
          <Icon />
        </span>
        <span>
          <b>{role}</b>
          <small>{id ? who(db, { role, id }) : 'No profiles'}</small>
        </span>
      </button>
    )
  })
}
function Profiles({ db, user, login }: { db: DB; user: Profile | null; login: (p: Profile) => void }) {
  const [query, set] = useState('')
  const [role, choose] = useState<'Student' | 'Invigilator'>(
    user?.role === 'Invigilator' ? 'Invigilator' : 'Student',
  )
  const roster = role === 'Student' ? db.students : db.staff
  const matches = roster.filter((p) =>
    (p.name + ' ' + p.id).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className="stack">
      <div className="segmented self-start">
        {(['Student', 'Invigilator'] as const).map((r) => (
          <button
            key={r}
            aria-pressed={role === r}
            onClick={() => {
              choose(r)
              set('')
            }}
          >
            {r}
          </button>
        ))}
      </div>
      <SearchBox
        value={query}
        set={set}
        placeholder={role === 'Student' ? 'Search by name or USN' : 'Search by name or staff ID'}
      />
      <div className="profile-list" key={role + query}>
        {matches.map((p) => (
          <button key={p.id} className="menu-option" onClick={() => login({ role, id: p.id })}>
            <span>
              {p.name}
              <small>{p.id}</small>
            </span>
            {user?.id === p.id && <Check className="selected-tick" />}
          </button>
        ))}
        {!matches.length && <p>No matching profiles.</p>}
      </div>
    </div>
  )
}
export default function Home() {
  const [db, setDB] = useState<DB>()
  const [user, setUser] = useState<Profile | null>(null)
  const [page, setPage] = useState('Dashboard')
  const [examId, setExam] = useState('')
  const [profile, setProfile] = useState(false)
  const [dark, setDark] = useState(false)
  const [offlineStatus, setOfflineStatus] = useState('Offline access unavailable')
  const [now, setNow] = useState(() => new Date())
  const [failure, setFailure] = useState('')
  const [message, setMessage] = useState('')
  const raw = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  function flash(text: string) {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(''), 4200)
  }
  function persist(data: DB) {
    if (raw.current !== localStorage.getItem(key))
      throw Error('This workspace changed in another tab. Reload before saving.')
    const json = JSON.stringify(data)
    localStorage.setItem(key, json)
    raw.current = json
    setDB(data)
  }
  useEffect(() => {
    const load = () => {
      try {
        raw.current = localStorage.getItem(key)
        const data = raw.current ? validate(JSON.parse(raw.current)) : seed()
        if (!raw.current || upgradeDemo(data)) persist(data)
        else setDB(data)
        const saved = sessionStorage.getItem(userKey)
        let current: Profile | null = saved ? JSON.parse(saved) : defaultUser(data)
        if (current && (!roleNames.includes(current.role) || !who(data, current))) {
          current = defaultUser(data)
          sessionStorage.setItem(userKey, JSON.stringify(current))
        }
        setUser(current)
        setDark(localStorage.getItem('esf_theme') === 'dark')
        setFailure('')
      } catch (err) {
        setFailure(errorMessage(err))
      }
    }
    load()
    const refresh = (e: StorageEvent) => {
      if (e.key === key || e.key === null) {
        load()
        go('Dashboard')
        setProfile(false)
        flash('Workspace updated in another tab.')
      }
    }
    window.addEventListener('storage', refresh)
    const tick = setInterval(() => setNow(new Date()), 30000)
    return () => {
      clearInterval(tick)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  useEffect(() => {
    const worker = process.env.NODE_ENV === 'production' && navigator.serviceWorker
    if (worker) {
      const update = () =>
        setOfflineStatus(worker.controller ? 'Ready for offline use' : 'Preparing offline access…')
      const failed = () => {
        if (worker.controller) return
        setOfflineStatus('Offline access unavailable')
        flash('Offline access unavailable. Download a seat slip before leaving.')
      }
      update()
      worker.addEventListener('controllerchange', update)
      worker.register('./sw.js').then((registration) => {
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'redundant') failed()
        })
      }, failed)
      return () => worker.removeEventListener('controllerchange', update)
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  function go(next: string, id = '') {
    setExam(id)
    setPage(next)
    window.scrollTo(0, 0)
  }
  function login(p: Profile | null) {
    sessionStorage.setItem(userKey, JSON.stringify(p))
    setUser(p)
    setProfile(false)
    go('Dashboard')
  }
  function restore(data: DB) {
    try {
      const next = validate(data)
      upgradeDemo(next)
      persist(next)
      login(defaultUser(next))
      setFailure('')
      flash('Workspace loaded.')
    } catch (err) {
      flash(errorMessage(err))
    }
  }
  function save(text: string, edit: (data: DB) => void) {
    try {
      const next = structuredClone(db!)
      edit(next)
      next.log = [{ text: user!.id + ' · ' + text, at: new Date().toISOString() }, ...next.log.slice(0, 99)]
      persist(validate(next))
      flash(text)
      return true
    } catch (err) {
      flash(errorMessage(err))
      return false
    }
  }
  function toggleTheme() {
    localStorage.setItem('esf_theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }
  const toast = message && (
    <div role="status" className="toast">
      {message}
      <button aria-label="Dismiss" onClick={() => setMessage('')}>
        <X />
      </button>
    </div>
  )
  if (failure)
    return (
      <main className="center">
        <section className="card pad stack">
          <h2>Can’t load the workspace</h2>
          <p>{failure}</p>
          <p>Allow local storage and reload, or download the current data before resetting.</p>
          <button
            className="outline"
            onClick={() => saveFile(filePrefix + '-recovery.json', raw.current || '', 'application/json')}
          >
            Download stored data
          </button>
          <button
            className="primary"
            onClick={() => {
              if (confirm('Replace stored data with the sample campus?')) restore(seed())
            }}
          >
            Reset demo
          </button>
          {toast}
        </section>
      </main>
    )
  if (!db)
    return (
      <main className="center">
        <Brand />
        <p>Opening your workspace…</p>
      </main>
    )
  if (!user)
    return (
      <main className="center login">
        <section className="card pad stack">
          <Brand />
          <h1>Choose your portal</h1>
          <p>Demo accounts use sample data saved in this browser.</p>
          <PortalOptions db={db} login={login} user={null} />
          <details>
            <summary>Find another profile</summary>
            <div className="mt-3">
              <Profiles db={db} login={login} user={null} />
            </div>
          </details>
        </section>
      </main>
    )
  const PortalIcon = icons[user.role]
  const name = who(db, user) || 'Demo user'
  const unread = db.notices.filter((n) => (n.to === 'ALL' || n.to === user.id) && !n.read).length
  const initials = name
    .replace('Dr. ', '')
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
  const morePage = more.some(([target]) => page === target)
  return (
    <AppContext.Provider
      value={{
        db,
        user,
        now,
        dark,
        offlineStatus,
        toggleTheme,
        save,
        restore,
        flash,
        go,
        page,
        examId,
        setExam,
        findProfile: () => setProfile(true),
      }}
    >
      <header className="site-header">
        <div className="topbar">
          <button aria-label={appName + ' home'} onClick={() => go('Dashboard')}>
            <Brand />
          </button>
          <nav aria-label="Main">
            {navigation[user.role].map(([target, label]) => (
              <button
                key={target}
                aria-current={target === page ? 'page' : undefined}
                onClick={() => go(target, examId)}
              >
                {label}
              </button>
            ))}
            {user.role === 'Admin' && (
              <Menu
                trigger={
                  <button aria-current={morePage ? 'page' : undefined}>
                    More
                    <ChevronDown className="chev" />
                  </button>
                }
              >
                {more.map(([target, Icon]) => (
                  <Action key={target} icon={Icon} run={() => go(target, examId)} selected={target === page}>
                    {target}
                  </Action>
                ))}
              </Menu>
            )}
          </nav>
          <div className="row tools">
            <Menu
              trigger={
                <button className="role" aria-label={'Switch portal, ' + user.role}>
                  <PortalIcon />
                  {user.role}
                  <ChevronDown className="chev" />
                </button>
              }
            >
              <div className="menu-label">Switch portal</div>
              <PortalOptions db={db} user={user} login={login} />
              <hr />
              <Action icon={ArrowRightLeft} run={() => setProfile(true)}>
                Find a profile
              </Action>
            </Menu>
            <button
              className="icon-btn relative"
              aria-label={`Notifications, ${unread} unread`}
              onClick={() => go('Notifications')}
            >
              <Bell />
              {unread > 0 && <i className="dot" />}
            </button>
            <Menu
              trigger={
                <button className="avatar" aria-label={'Account, ' + name}>
                  {initials}
                </button>
              }
            >
              <div className="menu-label">
                <b>{name}</b>
                <small>{user.id}</small>
              </div>
              <hr />
              <Action icon={Settings} run={() => go('Settings')}>
                Settings
              </Action>
              <Action icon={dark ? Sun : Moon} run={toggleTheme}>
                {dark ? 'Light mode' : 'Dark mode'}
              </Action>
              <Action icon={CircleHelp} run={() => go('Help & Support')}>
                Help & support
              </Action>
              <hr />
              <Action icon={LogOut} run={() => login(null)}>
                Log out
              </Action>
            </Menu>
          </div>
        </div>
      </header>
      <main className="content" key={page + user.id}>
        {['Settings', 'Help & Support', 'Notifications'].includes(page) ? (
          <Shared />
        ) : user.role === 'Student' ? (
          <StudentPortal />
        ) : user.role === 'Admin' ? (
          <Admin />
        ) : (
          <Invigilator />
        )}
      </main>
      {profile && (
        <Modal title="Find a profile" close={() => setProfile(false)}>
          <Profiles db={db} user={user} login={login} />
        </Modal>
      )}
      {toast}
    </AppContext.Provider>
  )
}
