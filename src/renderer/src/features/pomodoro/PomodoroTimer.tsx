import * as P from '@radix-ui/react-popover'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useUi } from '../../lib/store'
import { formatRemaining, POMODORO_MINUTES, usePomodoro } from './usePomodoro'

const PRESETS = [5, 15, 25, 50]

/** Milliseconds left, or null when idle. Re-renders every second while running. */
function useRemaining(): number | null {
  const endsAt = usePomodoro((s) => s.endsAt)
  const pausedMs = usePomodoro((s) => s.pausedMs)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (endsAt === null) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [endsAt])
  if (endsAt !== null) return Math.max(0, endsAt - now)
  return pausedMs
}

/** Small focus timer that sits next to the Settings link in the sidebar. */
export function PomodoroTimer() {
  const { minutes, endsAt, setMinutes, start, pause, resume, reset } = usePomodoro()
  const remaining = useRemaining()
  const sidebarWidth = useUi((s) => s.sidebarWidth)
  const running = endsAt !== null
  const active = remaining !== null
  const [draft, setDraft] = useState(String(minutes))
  useEffect(() => setDraft(String(minutes)), [minutes])

  const progress = active ? 1 - remaining / (minutes * 60_000) : 0
  const commitDraft = () => {
    const n = Number(draft)
    if (Number.isFinite(n) && n > 0) setMinutes(n)
    else setDraft(String(minutes))
  }

  return (
    <P.Root>
      <P.Trigger asChild>
        <button
          aria-label="Focus timer"
          title="Focus timer"
          className={cn(
            'flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[12.5px] tabular-nums hover:bg-hover',
            running ? 'text-accent' : active ? 'text-muted' : 'text-faint hover:text-ink'
          )}
        >
          <Timer size={15} />
          {active && formatRemaining(remaining)}
        </button>
      </P.Trigger>
      <P.Portal>
        <P.Content
          side="top"
          align="end"
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          // Spans the sidebar minus its 8px padding on each side; the trigger sits at the right padding edge.
          style={{ width: sidebarWidth - 16 }}
          className="z-50 rounded-lg border border-line bg-raised p-3 shadow-[0_8px_28px_rgba(0,0,0,0.14)]"
        >
          <div className="text-center text-4xl font-medium text-ink tabular-nums">
            {formatRemaining(remaining ?? minutes * 60_000)}
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-hover">
            <div className="h-full bg-accent transition-[width] duration-1000 ease-linear" style={{ width: `${progress * 100}%` }} />
          </div>

          <div className="mt-3 flex gap-1">
            {PRESETS.map((m) => (
              <button
                key={m}
                onClick={() => (active ? start(m) : setMinutes(m))}
                className={cn(
                  'h-7 flex-1 rounded-md text-[12.5px] hover:bg-hover',
                  m === minutes ? 'bg-active font-medium text-ink' : 'text-muted'
                )}
              >
                {m}
              </button>
            ))}
            <input
              type="number"
              min={POMODORO_MINUTES.min}
              max={POMODORO_MINUTES.max}
              value={draft}
              aria-label="Minutes"
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitDraft}
              onKeyDown={(e) => e.key === 'Enter' && commitDraft()}
              className="h-7 w-12 rounded-md border border-line bg-paper px-1 text-center text-[12.5px] tabular-nums outline-none"
            />
          </div>

          <div className="mt-3 flex gap-1.5">
            <button
              onClick={() => (running ? pause() : active ? resume() : start())}
              className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent text-[13px] font-medium text-white hover:opacity-90"
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? 'Pause' : active ? 'Resume' : 'Start'}
            </button>
            <button
              onClick={reset}
              disabled={!active}
              aria-label="Reset"
              title="Reset"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted hover:bg-hover hover:text-ink disabled:opacity-40"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}
