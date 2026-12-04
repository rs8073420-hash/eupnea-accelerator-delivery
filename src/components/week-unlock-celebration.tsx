'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, PartyPopper, Sparkles, Trophy, X } from 'lucide-react'
import type { WeekWithProgress } from './portal-context'

interface WeekUnlockCelebrationProps {
  participantId: string
  weeks: WeekWithProgress[]
  isPreRollout?: boolean
}

const CONFETTI_PIECES = [
  { left: '6%', color: 'bg-sky-400', dur: '3.1s', delay: '0.05s', w: 'w-2.5 h-4' },
  { left: '12%', color: 'bg-emerald-400', dur: '2.8s', delay: '0.18s', w: 'w-2 h-3' },
  { left: '18%', color: 'bg-amber-400', dur: '3.4s', delay: '0.1s', w: 'w-3 h-3 rounded-full' },
  { left: '24%', color: 'bg-violet-400', dur: '2.9s', delay: '0.25s', w: 'w-2.5 h-4' },
  { left: '31%', color: 'bg-rose-400', dur: '3.3s', delay: '0.08s', w: 'w-2 h-3.5' },
  { left: '38%', color: 'bg-cyan-400', dur: '2.7s', delay: '0.22s', w: 'w-2.5 h-2.5 rounded-full' },
  { left: '45%', color: 'bg-amber-300', dur: '3.5s', delay: '0.12s', w: 'w-2.5 h-4' },
  { left: '52%', color: 'bg-emerald-400', dur: '3.0s', delay: '0.28s', w: 'w-2 h-3' },
  { left: '59%', color: 'bg-sky-500', dur: '3.2s', delay: '0.04s', w: 'w-3 h-3 rounded-full' },
  { left: '66%', color: 'bg-indigo-400', dur: '2.85s', delay: '0.19s', w: 'w-2.5 h-4' },
  { left: '73%', color: 'bg-amber-400', dur: '3.35s', delay: '0.14s', w: 'w-2 h-3.5' },
  { left: '80%', color: 'bg-teal-400', dur: '2.95s', delay: '0.24s', w: 'w-2.5 h-2.5 rounded-full' },
  { left: '87%', color: 'bg-violet-400', dur: '3.15s', delay: '0.09s', w: 'w-2.5 h-4' },
  { left: '93%', color: 'bg-rose-400', dur: '2.9s', delay: '0.21s', w: 'w-2 h-3' },
]

export function WeekUnlockCelebration({
  participantId,
  weeks,
  isPreRollout = false,
}: WeekUnlockCelebrationProps) {
  const unlockedWeeks = weeks.filter((w) => w.isUnlocked)
  const highestUnlocked = unlockedWeeks[unlockedWeeks.length - 1]
  const highestWeekNum = highestUnlocked?.weekNumber ?? 1

  const [showCelebration, setShowCelebration] = useState(false)
  const [celebratedWeek, setCelebratedWeek] = useState<WeekWithProgress | null>(null)

  useEffect(() => {
    if (isPreRollout || !participantId || highestWeekNum <= 1 || !highestUnlocked) return
    const storageKey = `eupnea-celebrated-unlock-max-${participantId}`
    let seenMax = 1
    try {
      const raw = window.localStorage.getItem(storageKey)
      seenMax = raw ? Number(raw) : 1
    } catch {
      seenMax = 1
    }

    if (highestWeekNum > seenMax) {
      setCelebratedWeek(highestUnlocked)
      setShowCelebration(true)
      try {
        window.localStorage.setItem(storageKey, String(highestWeekNum))
      } catch {
        // ignore storage errors
      }
      const timer = window.setTimeout(() => {
        setShowCelebration(false)
      }, 6500)
      return () => window.clearTimeout(timer)
    }
  }, [isPreRollout, participantId, highestWeekNum, highestUnlocked])

  if (isPreRollout) return null

  // Also show a rich persistent unlock toast banner whenever a new week (Week 2+) is unlocked with 0% progress
  const activeFreshUnlock =
    highestWeekNum > 1 && highestUnlocked && highestUnlocked.progress.percent === 0
      ? highestUnlocked
      : celebratedWeek

  if (!showCelebration && !activeFreshUnlock) return null

  const targetWeek = celebratedWeek ?? activeFreshUnlock
  if (!targetWeek || targetWeek.weekNumber <= 1) return null

  return (
    <>
      {showCelebration && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className={`animate-confetti-piece absolute top-0 ${piece.w} ${piece.color} opacity-90 shadow-sm`}
              style={
                {
                  left: piece.left,
                  '--fall-duration': piece.dur,
                  '--fall-delay': piece.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="animate-unlock-card relative overflow-hidden rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-emerald-500/18 via-sky-500/16 to-amber-500/18 p-4 sm:p-5 shadow-lg">
        <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="animate-float-slow flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
              {showCelebration ? <PartyPopper className="size-5" /> : <Trophy className="size-5" />}
            </span>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Sparkles className="size-3" />
                Scheduled Monday Unlock · Stage {targetWeek.weekNumber}
              </span>
              <h2 className="mt-1 font-serif text-lg sm:text-xl font-bold text-foreground">
                Week {targetWeek.weekNumber} Now Open: {targetWeek.title}
              </h2>
              <p className="text-xs text-muted-foreground">
                Materials, mentoring slots, assignment brief &amp; scheduled workshop are now available.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/weeks/${targetWeek.weekNumber}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-4 py-2 text-xs font-bold text-white shadow-md hover:opacity-95 transition-opacity"
            >
              Open Week {targetWeek.weekNumber}
              <ArrowRight className="size-3.5" />
            </Link>
            {showCelebration && (
              <button
                type="button"
                onClick={() => setShowCelebration(false)}
                aria-label="Dismiss celebration"
                className="rounded-lg border border-border bg-background/60 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
