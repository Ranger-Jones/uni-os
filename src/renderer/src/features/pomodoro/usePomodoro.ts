import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Allowed timer length in minutes. */
export const POMODORO_MINUTES = { min: 1, max: 180 }

interface PomodoroState {
  /** Last chosen length in minutes. */
  minutes: number
  /** Timestamp the running timer ends at, null while paused or idle. */
  endsAt: number | null
  /** Time left while paused, null while running or idle. */
  pausedMs: number | null
  setMinutes: (minutes: number) => void
  start: (minutes?: number) => void
  pause: () => void
  resume: () => void
  reset: () => void
}

let doneTimer: ReturnType<typeof setTimeout> | null = null

function schedule(endsAt: number | null): void {
  if (doneTimer) clearTimeout(doneTimer)
  doneTimer = null
  if (endsAt === null) return
  doneTimer = setTimeout(finish, Math.max(0, endsAt - Date.now()))
}

function finish(): void {
  const { minutes } = usePomodoro.getState()
  usePomodoro.setState({ endsAt: null, pausedMs: null })
  doneTimer = null
  chime()
  try {
    new Notification('Timer done', { body: `${minutes} min are up. Time for a break.`, silent: true })
  } catch {
    // Notifications unavailable — the chime still plays.
  }
}

/** Three short soft beeps. */
function chime(): void {
  try {
    const ctx = new AudioContext()
    for (let i = 0; i < 3; i++) {
      const t = ctx.currentTime + i * 0.35
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.3)
    }
    setTimeout(() => void ctx.close(), 1500)
  } catch {
    // No audio output available.
  }
}

const clampMinutes = (m: number): number =>
  Math.round(Math.min(POMODORO_MINUTES.max, Math.max(POMODORO_MINUTES.min, m)))

export const usePomodoro = create<PomodoroState>()(
  persist(
    (set, get) => ({
      minutes: 25,
      endsAt: null,
      pausedMs: null,
      setMinutes: (minutes) => set({ minutes: clampMinutes(minutes) }),
      start: (minutes) => {
        const m = clampMinutes(minutes ?? get().minutes)
        const endsAt = Date.now() + m * 60_000
        set({ minutes: m, endsAt, pausedMs: null })
        schedule(endsAt)
      },
      pause: () => {
        const { endsAt } = get()
        if (endsAt === null) return
        set({ endsAt: null, pausedMs: Math.max(0, endsAt - Date.now()) })
        schedule(null)
      },
      resume: () => {
        const { pausedMs } = get()
        if (pausedMs === null) return
        const endsAt = Date.now() + pausedMs
        set({ endsAt, pausedMs: null })
        schedule(endsAt)
      },
      reset: () => {
        set({ endsAt: null, pausedMs: null })
        schedule(null)
      }
    }),
    {
      name: 'unios-pomodoro',
      partialize: (s) => ({ minutes: s.minutes, endsAt: s.endsAt, pausedMs: s.pausedMs }),
      onRehydrateStorage: () => (state) => {
        // A timer that ran out while the app was closed ends quietly.
        if (state?.endsAt && state.endsAt <= Date.now()) usePomodoro.setState({ endsAt: null })
        else schedule(state?.endsAt ?? null)
      }
    }
  )
)

/** 25:00, 4:09 or 1:05:00. */
export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(h ? 2 : 1, '0')
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}
