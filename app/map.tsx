import { useEffect, useId, useState } from 'react'
import { Accessibility, Armchair, ArrowUp, DoorOpen, Info, X } from 'lucide-react'
import { Hall, seatName, cap } from '../lib/model'

function AccessibleInfo() {
  const id = useId()
  const [mode, setMode] = useState<'preview' | 'pinned' | null>(null)
  const open = mode !== null
  useEffect(() => {
    if (!open) return
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMode(null)
      }
    }
    document.addEventListener('keydown', dismiss, true)
    return () => document.removeEventListener('keydown', dismiss, true)
  }, [open])

  return (
    <span
      className="seat-help"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && !open) setMode('preview')
      }}
      onPointerLeave={() => {
        if (mode === 'preview') setMode(null)
      }}
    >
      <button
        type="button"
        aria-label="About accessible seating"
        aria-describedby={id}
        aria-expanded={open}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) setMode('preview')
        }}
        onBlur={() => setMode(null)}
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true })
          setMode(mode === 'pinned' ? null : 'pinned')
        }}
      >
        <Info />
      </button>
      <span id={id} role="tooltip" hidden={!open}>
        Reserved for students who need easier access to a desk or extra space for a wheelchair.
      </span>
    </span>
  )
}

export function DeskMap({
  hall,
  occupied = {},
  mine,
  onClick,
  editable = false,
}: {
  hall: Hall
  occupied?: Record<number, string>
  mine?: number
  onClick?: (n: number) => void
  editable?: boolean
}) {
  const selectable = !!onClick && !editable
  return (
    <div className="map-area">
      <div className="desk-scroll">
        <div style={{ minWidth: hall.cols * 30 }}>
          <div className="board">Front of hall · Board</div>
          <div className="desks" style={{ gridTemplateColumns: `repeat(${hall.cols}, minmax(0,1fr))` }}>
            {Array.from({ length: cap(hall) }, (_, i) => {
              const n = i + 1,
                blocked = hall.blocked.includes(n),
                reserved = hall.accessible.includes(n)
              const status =
                mine === n
                  ? 'yours'
                  : blocked
                    ? 'blocked'
                    : occupied[n]
                      ? 'taken'
                      : reserved
                        ? 'accessible'
                        : 'free'
              const Icon = blocked ? X : reserved ? Accessibility : Armchair
              const text = seatName(hall, n)
              return (
                <button
                  key={n}
                  type="button"
                  className={'desk ' + status}
                  onClick={() => onClick?.(n)}
                  disabled={!onClick || (!editable && blocked)}
                  title={text + ' · ' + (occupied[n] || status)}
                  aria-pressed={selectable ? mine === n : undefined}
                  aria-label={
                    text + ' ' + (selectable && mine === n ? 'selected' : status) + (occupied[n] ? ' ' + occupied[n] : '')
                  }
                >
                  <Icon />
                  {text}
                </button>
              )
            })}
          </div>
          <div className="between exits">
            <span>
              <DoorOpen /> Entrance <ArrowUp />
            </span>
            <span>
              Exit <DoorOpen />
            </span>
          </div>
        </div>
      </div>
      <div className="legend">
        {(mine || selectable) && (
          <span>
            <i className="yours" />
            {selectable ? 'Selected' : 'Your seat'}
          </span>
        )}
        <span>
          <i className="free" />
          Available
        </span>
        {!editable && (
          <span>
            <i className="taken" />
            Assigned
          </span>
        )}
        <span>
          <Accessibility />
          Accessible
          <AccessibleInfo />
        </span>
        <span>
          <X />
          Blocked
        </span>
      </div>
    </div>
  )
}
