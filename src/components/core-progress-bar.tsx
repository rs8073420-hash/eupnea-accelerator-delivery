'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck2,
  Check,
  Clock,
  Download,
  FileUp,
  Sparkles,
  Video,
} from 'lucide-react'
import { formatShortDate } from '@/lib/progress'
import type { ProgressTile, WeekProgressSummary } from '@/lib/types'

interface CoreProgressBarProps {
  summary: WeekProgressSummary
  compact?: boolean
  weekHrefBase?: string // e.g., "/weeks/1" if clicked from overview, or "" when already on week page
}

const TILE_PALETTE = {
  dd: {
    pending:
      'border-sky-400/50 bg-sky-500/12 text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-200 hover:border-sky-500',
    completed:
      'border-sky-600 bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm',
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  sa: {
    pending:
      'border-indigo-400/50 bg-indigo-500/12 text-indigo-900 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-200 hover:border-indigo-500',
    completed:
      'border-indigo-600 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  },
  bw: {
    pending:
      'border-amber-500/55 bg-amber-500/14 text-amber-950 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 hover:border-amber-500',
    completed:
      'border-amber-600 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  w: {
    pending:
      'border-emerald-500/50 bg-emerald-500/12 text-emerald-950 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 hover:border-emerald-500',
    completed:
      'border-emerald-600 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  },
  r: {
    pending:
      'border-rose-400/50 bg-rose-500/12 text-rose-950 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200 hover:border-rose-500',
    completed:
      'border-rose-600 bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white shadow-sm',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-800 dark:text-rose-300',
  },
}

function getCorePalette(tile: ProgressTile) {
  if (tile.key.endsWith('DD')) return TILE_PALETTE.dd
  if (tile.key.endsWith('SA')) return TILE_PALETTE.sa
  if (tile.key.endsWith('BW')) return TILE_PALETTE.bw
  if (tile.key.endsWith('W')) return TILE_PALETTE.w
  return TILE_PALETTE.r
}

function getCoreIcon(tile: ProgressTile) {
  if (tile.key.endsWith('DD')) return Download
  if (tile.key.endsWith('SA')) return FileUp
  if (tile.key.endsWith('BW')) return CalendarCheck2
  if (tile.key.endsWith('W')) return Video
  return Sparkles
}

export function CoreProgressBar({
  summary,
  compact = false,
  weekHrefBase,
}: CoreProgressBarProps) {
  const [selectedTile, setSelectedTile] = useState<ProgressTile | null>(null)

  // Exclude optional mentoring tiles (BM*, M*) from the Progress Bar itself per Panagiotis's guidance;
  // Mentoring sessions are shown directly in each week's Weekly Schedule.
  const barTiles = summary.tiles.filter((t) => t.kind !== 'opt_in')

  const getTileClasses = (tile: ProgressTile, isSelected: boolean) => {
    const ring = isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''

    if (tile.kind === 'day') {
      if (tile.completed) {
        return `bg-slate-300/75 dark:bg-slate-700/75 text-slate-800 dark:text-slate-100 border-slate-400/70 dark:border-slate-600 ${ring}`
      }
      if (tile.isToday) {
        return `bg-sky-500/20 text-sky-900 dark:text-sky-200 border-sky-500/60 font-bold ${ring}`
      }
      return `bg-slate-200/65 dark:bg-slate-800/65 text-slate-600 dark:text-slate-400 border-slate-300/80 dark:border-slate-700/70 ${ring}`
    }

    const palette = getCorePalette(tile)
    if (tile.completed) {
      return `${palette.completed} ${ring}`
    }
    if (tile.isToday) {
      return `${palette.pending} ring-1 ring-amber-400/70 font-bold ${ring}`
    }
    return `${palette.pending} ${ring}`
  }

  const getShortTileTitle = (tile: ProgressTile) => {
    if (tile.kind === 'day') return 'Day'
    if (tile.key.endsWith('DD')) return compact ? 'Materials' : 'Download Pack'
    if (tile.key.endsWith('SA')) return compact ? 'Submit' : 'Submit Work'
    if (tile.key.endsWith('BW')) return compact ? 'Book Fri' : 'Book Workshop'
    if (tile.key.endsWith('W')) return compact ? 'Workshop' : 'Friday Session'
    if (tile.key.endsWith('R')) return compact ? 'Advice' : 'Advisory Notes'
    return tile.label
  }

  return (
    <div className="space-y-2.5">
      {/* Progress bar & crisp multi-colour summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Core Progress
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
              summary.percent === 100
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                : summary.percent > 0
                  ? 'bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-500/40'
                  : 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border border-indigo-500/30'
            }`}
          >
            {summary.percent}%
          </span>
          <span className="text-xs text-muted-foreground">
            {summary.completedCoreCount}/{summary.totalCoreCount} core activities
          </span>
        </div>

        <div className="hidden items-center gap-3 text-[11px] text-muted-foreground md:flex">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-sky-500" />
            Download
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-indigo-500" />
            Submit Work
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-amber-500" />
            Book Workshop
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-emerald-500" />
            Friday Session
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2 rounded-xs bg-rose-500" />
            Advisory Notes
          </span>
        </div>
      </div>

      {/* Multi-spectrum architectural progress meter */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-800/80">
        <div
          className="animate-shimmer-bar h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 via-amber-500 to-emerald-500 transition-all duration-700 ease-out"
          style={{ width: `${summary.percent}%` }}
        />
      </div>

      {/* Core Progress Tiles + Day Markers (Responsive: horizontal swipe on mobile, full-width proportional track on desktop) */}
      <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1 pt-0.5 snap-x md:overflow-visible">
        {barTiles.map((tile) => {
          const isSelected = selectedTile?.key === tile.key
          const isDay = tile.kind === 'day'
          const shortTitle = getShortTileTitle(tile)
          const CoreIcon = isDay ? null : getCoreIcon(tile)
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => setSelectedTile(isSelected ? null : tile)}
              title={`${tile.dayGroup} (${formatShortDate(tile.dueDate)}) — ${tile.label}`}
              className={`group relative flex flex-col items-center justify-center rounded-xl border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer snap-start ${
                isDay
                  ? 'shrink-0 min-w-[44px] px-2 py-1.5 md:flex-[0.65] md:min-w-0 md:px-1.5'
                  : compact
                    ? 'shrink-0 min-w-[74px] px-2.5 py-1.5 md:flex-1 md:min-w-0 md:px-1.5'
                    : 'shrink-0 min-w-[92px] px-2.5 py-2 md:flex-[1.3] md:min-w-0 md:px-2'
              } ${getTileClasses(tile, isSelected)}`}
            >
              <div className="flex items-center gap-1">
                {CoreIcon && !tile.completed && (
                  <CoreIcon className="size-3 shrink-0 opacity-85" />
                )}
                <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
                  {shortTitle}
                </span>
                {tile.completed && (
                  <Check className={`size-3 shrink-0 ${tile.kind === 'core' ? 'text-white' : ''}`} />
                )}
                {!tile.completed && tile.isToday && (
                  <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
                )}
              </div>
              {!compact && (
                <span
                  className={`mt-1 text-[9.5px] leading-none font-medium ${
                    tile.completed && tile.kind === 'core'
                      ? 'text-white/90'
                      : 'text-current/75'
                  }`}
                >
                  {tile.dayGroup === 'Following Tuesday'
                    ? 'Tue+1'
                    : tile.dayGroup.slice(0, 3)}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Inline human-friendly tile inspector when a user clicks any tile */}
      {selectedTile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-surface-stone/75 px-3.5 py-2.5 text-xs">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-foreground">{selectedTile.label}</span>
              <span className="text-muted-foreground">
                · {selectedTile.dayGroup} ({formatShortDate(selectedTile.dueDate)})
              </span>
              {selectedTile.completed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Check className="size-2.5" />
                  Completed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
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
              className="shrink-0 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              Open section →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
