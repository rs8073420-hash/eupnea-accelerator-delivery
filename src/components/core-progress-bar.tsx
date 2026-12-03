'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Check, Clock, Sparkles } from 'lucide-react'
import { formatShortDate } from '@/lib/progress'
import type { ProgressTile, WeekProgressSummary } from '@/lib/types'

interface CoreProgressBarProps {
  summary: WeekProgressSummary
  compact?: boolean
  weekHrefBase?: string // e.g., "/weeks/1" if clicked from overview, or "" when already on week page
}

export function CoreProgressBar({
  summary,
  compact = false,
  weekHrefBase,
}: CoreProgressBarProps) {
  const [selectedTile, setSelectedTile] = useState<ProgressTile | null>(null)

  const getTileClasses = (tile: ProgressTile, isSelected: boolean) => {
    const ring = isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''

    if (tile.kind === 'day') {
      if (tile.completed) {
        return `bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 ${ring}`
      }
      if (tile.isToday) {
        return `bg-primary/12 text-primary border-primary/40 ${ring}`
      }
      return `bg-muted/50 text-muted-foreground/75 border-border/70 ${ring}`
    }

    if (tile.kind === 'opt_in') {
      if (tile.completed) {
        return `bg-teal/14 text-teal border-teal/45 border-dashed ${ring}`
      }
      return `bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/60 border-dashed ${ring}`
    }

    // Core required tile (DD, SA, BW, W, R)
    if (tile.completed) {
      return `bg-teal text-white border-teal shadow-xs ${ring}`
    }
    if (tile.isToday) {
      return `bg-primary/14 text-primary border-primary font-bold shadow-xs ${ring}`
    }
    return `bg-card text-foreground border-border hover:border-primary/50 ${ring}`
  }

  const getShortTileTitle = (tile: ProgressTile) => {
    if (tile.kind === 'day') return 'Day'
    if (tile.key.endsWith('DD')) return compact ? 'Materials' : 'Download Pack'
    if (tile.key.endsWith('BM*')) return compact ? 'Book Mentor' : 'Book Mentoring'
    if (tile.key.endsWith('M*')) return compact ? 'Mentoring' : 'Attend Mentor'
    if (tile.key.endsWith('SA')) return compact ? 'Submit' : 'Submit Work'
    if (tile.key.endsWith('BW')) return compact ? 'Book Fri' : 'Book Workshop'
    if (tile.key.endsWith('W')) return compact ? 'Workshop' : 'Friday Session'
    if (tile.key.endsWith('R')) return compact ? 'Advice' : 'Advisory Notes'
    return tile.label
  }

  return (
    <div className="space-y-2.5">
      {/* Progress bar & crisp percentage summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Core Progress
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
              summary.percent === 100
                ? 'bg-teal/15 text-teal'
                : summary.percent > 0
                  ? 'bg-primary/12 text-primary'
                  : 'bg-muted text-muted-foreground'
            }`}
          >
            {summary.percent}%
          </span>
          <span className="text-xs text-muted-foreground">
            {summary.completedCoreCount}/{summary.totalCoreCount} core activities
            {!compact && ' · Optional mentoring excluded from %'}
          </span>
        </div>

        <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-slate-300 dark:bg-slate-700" />
            Day Passed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-teal" />
            Required Complete
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs border border-dashed border-amber-600" />
            Optional Opt-in
          </span>
        </div>
      </div>

      {/* Slim architectural progress meter */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-teal transition-all duration-500"
          style={{ width: `${summary.percent}%` }}
        />
      </div>

      {/* The 13 ordered progress tiles */}
      <div className="flex items-stretch gap-1 overflow-x-auto pb-1 pt-0.5">
        {summary.tiles.map((tile) => {
          const isSelected = selectedTile?.key === tile.key
          const isDay = tile.kind === 'day'
          const shortTitle = getShortTileTitle(tile)
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => setSelectedTile(isSelected ? null : tile)}
              title={`${tile.dayGroup} (${formatShortDate(tile.dueDate)}) — ${tile.label}`}
              className={`group relative flex shrink-0 flex-col items-center justify-center rounded-lg border transition-all cursor-pointer ${
                isDay ? 'min-w-[42px] px-2 py-1.5' : compact ? 'min-w-[68px] px-2.5 py-1.5' : 'min-w-[82px] px-2.5 py-1.5'
              } ${getTileClasses(tile, isSelected)}`}
            >
              <div className="flex items-center gap-1">
                <span className="text-[10.5px] font-bold leading-tight whitespace-nowrap">
                  {shortTitle}
                </span>
                {tile.completed && (
                  <Check className={`size-2.5 shrink-0 ${tile.kind === 'core' ? 'text-white' : ''}`} />
                )}
                {!tile.completed && tile.isToday && (
                  <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                )}
              </div>
              {!compact && (
                <span
                  className={`mt-1 text-[9.5px] leading-none ${
                    tile.completed && tile.kind === 'core'
                      ? 'text-white/85'
                      : 'text-current/75'
                  }`}
                >
                  {tile.dayGroup === 'Following Tuesday'
                    ? 'Tue+1'
                    : tile.dayGroup.slice(0, 3)}
                  {tile.kind === 'opt_in' ? ' · Opt-in' : ''}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Inline human-friendly tile inspector when a user clicks any tile */}
      {selectedTile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-stone/60 px-3.5 py-2.5 text-xs">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-foreground">{selectedTile.label}</span>
              <span className="text-muted-foreground">
                · {selectedTile.dayGroup} ({formatShortDate(selectedTile.dueDate)})
              </span>
              {selectedTile.kind === 'opt_in' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  <Sparkles className="size-2.5" />
                  Opt-in (Not counted in %)
                </span>
              )}
              {selectedTile.completed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-semibold text-teal">
                  <Check className="size-2.5" />
                  Completed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  <Clock className="size-2.5" />
                  {selectedTile.isToday ? 'Due Today' : 'Pending'}
                </span>
              )}
            </div>
            <p className="text-muted-foreground">{selectedTile.description}</p>
          </div>

          {selectedTile.actionAnchor && (
            <Link
              href={
                weekHrefBase
                  ? `${weekHrefBase}${selectedTile.actionAnchor}`
                  : selectedTile.actionAnchor
              }
              onClick={() => setSelectedTile(null)}
              className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open section →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
