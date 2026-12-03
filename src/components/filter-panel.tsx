'use client'

import React from 'react'
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'

export interface QueueTabItem<T extends string = string> {
  id: T
  label: string
  count: number
  tone?: 'neutral' | 'cerulean' | 'teal' | 'amber' | 'rose'
}

export function QueueTabsBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: QueueTabItem<T>[]
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="tablist"
      aria-label="Filter queue states"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active
        const toneActive =
          tab.tone === 'teal'
            ? 'bg-teal text-white border-teal dark:text-slate-950'
            : tab.tone === 'amber'
              ? 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-400 dark:text-slate-950'
              : tab.tone === 'cerulean'
                ? 'bg-primary text-primary-foreground border-primary'
                : tab.tone === 'rose'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-foreground text-background border-foreground'

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              isActive
                ? toneActive
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                isActive
                  ? 'bg-black/15 text-current dark:bg-white/20'
                  : 'bg-surface-stone text-foreground'
              }`}
            >
              {tab.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function FilterGroupCard({
  stepLabel,
  title,
  subtitle,
  accent = 'cerulean',
  children,
}: {
  stepLabel: string
  title: string
  subtitle?: string
  accent?: 'cerulean' | 'teal' | 'ink'
  children: React.ReactNode
}) {
  const accentText =
    accent === 'teal'
      ? 'text-teal'
      : accent === 'ink'
        ? 'text-foreground'
        : 'text-primary'

  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface-stone/65 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${accentText}`}>
          {stepLabel} · {title}
        </span>
        {subtitle && (
          <span className="font-mono text-[10px] text-muted-foreground truncate">{subtitle}</span>
        )}
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  )
}

export function FilterField({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-[11px] font-semibold text-foreground/85"
      >
        {label}
      </label>
      {children}
    </div>
  )
}

export function FilterSearchInput({
  id,
  value,
  onChange,
  placeholder = 'Search by keyword...',
}: {
  id?: string
  value: string
  onChange: (val: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-border bg-card py-1.5 pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export function FilterSelect({
  id,
  value,
  onChange,
  options,
}: {
  id?: string
  value: string
  onChange: (val: string) => void
  options: Array<{ value: string; label: string }>
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

export interface ActiveFilterChip {
  key: string
  label: string
  onClear: () => void
}

export function ActiveFiltersSummary({
  matchedCount,
  totalCount,
  entityLabel,
  chips,
  onResetAll,
  rightExtra,
}: {
  matchedCount: number
  totalCount: number
  entityLabel: string
  chips: ActiveFilterChip[]
  onResetAll: () => void
  rightExtra?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-surface-mist px-2.5 py-1 font-mono text-[11px] font-semibold text-primary">
          <SlidersHorizontal className="h-3 w-3" />
          {matchedCount} of {totalCount} {entityLabel}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onClear}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary transition cursor-pointer"
            title="Click to remove filter"
          >
            <span>{chip.label}</span>
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        ))}
        {chips.length > 0 && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] text-muted-foreground hover:bg-surface-stone hover:text-foreground transition cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset All Filters
          </button>
        )}
      </div>
      {rightExtra && <div className="flex flex-wrap items-center gap-2">{rightExtra}</div>}
    </div>
  )
}
