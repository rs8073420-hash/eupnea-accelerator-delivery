'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileUp,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareHeart,
  Moon,
  Settings2,
  Sun,
  X,
} from 'lucide-react'
import { usePortal } from './portal-context'
import { LoginView } from './login-view'
import { formatShortDate } from '@/lib/progress'

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { data, loading, logout } = usePortal()
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/media/eupnea-logo.png" alt="Eupnea" className="size-11 rounded-xl object-contain animate-pulse" />
          <p className="font-serif text-lg font-semibold">Opening Eupnea Accelerator...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return <LoginView />
  }

  const { participant, weeks, overallProgress, settings, referenceDate, isPreRollout, isWeek8Unlocked } = data
  const isAdmin = participant.role === 'admin'
  const canOpenWeek8 = isWeek8Unlocked || isAdmin
  const visibleWeeks = weeks.filter((w) => w.isUnlocked)
  const activeWeekNum = isPreRollout ? 1 : (visibleWeeks[visibleWeeks.length - 1]?.weekNumber ?? 1)

  const primaryNav = [
    { href: '/', label: 'Program Overview', icon: LayoutDashboard, locked: false },
    { href: '/orientation', label: 'Orientation & T&Cs', icon: Compass, locked: false },
    { href: '/calendar', label: 'Calendar & Bookings', icon: CalendarDays, locked: false },
    { href: '/community', label: 'Partners, Speakers & Team', icon: MessageSquareHeart, locked: false },
    { href: '/uk-entity-setup', label: 'UK Entity Setup Services', icon: Building2, locked: true },
    { href: '/survey', label: 'Final Program Survey', icon: ClipboardCheck, locked: !canOpenWeek8 },
    { href: '/certificate', label: 'Completion & Certificate', icon: Award, locked: !canOpenWeek8 },
  ]

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between px-3.5 py-5">
      <div className="space-y-5 overflow-y-auto pr-1">
        {/* Brand lockup */}
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-2.5 px-2"
        >
          <img
            src="/media/eupnea-logo.png"
            alt="Eupnea"
            className="size-9 rounded-xl object-contain border border-[#D4AF6A]/45 bg-[#EAE1CF] p-0.5"
          />
          <div className="leading-tight">
            <p className="font-serif text-lg font-bold tracking-tight text-foreground">EUPNEA</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
              Accelerator Portal
            </p>
          </div>
        </Link>

        {/* Core Navigation */}
        <div className="space-y-1">
          <p className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Program Workspace
          </p>
          {primaryNav.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground/80 hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.locked && <Lock className="ml-auto size-3 shrink-0 text-amber-500" />}
              </Link>
            )
          })}

          {isAdmin && (
            <>
              <Link
                href="/admin?tab=curriculum"
                onClick={() => setMobileNavOpen(false)}
                className="mt-2 flex items-center gap-2.5 rounded-xl border border-indigo-400/50 bg-indigo-500/12 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20 transition-colors"
              >
                <FileUp className="size-4 shrink-0" />
                <span>Upload Program Materials</span>
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileNavOpen(false)}
                className={`mt-1.5 flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  pathname === '/admin'
                    ? 'border-teal bg-teal text-white shadow-xs'
                    : 'border-teal/35 bg-surface-sage text-teal hover:bg-teal/15'
                }`}
              >
                <Settings2 className="size-4 shrink-0" />
                <span>Delivery Team Console</span>
              </Link>
            </>
          )}
        </div>

        {/* Progressive Unlocked Weeks */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5 pb-1">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isPreRollout
                ? 'All Weeks Open (8/8)'
                : visibleWeeks.length === 0
                  ? `Starts ${formatShortDate(participant.startDate)} (0/8)`
                  : `Unlocked Weeks (${visibleWeeks.length}/8)`}
            </span>
            <span className="font-mono text-[10px] font-bold text-teal">
              {overallProgress.overallPercent}%
            </span>
          </div>
          {visibleWeeks.length === 0 ? (
            <div className="mx-1 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/8 px-3 py-2 text-[11px] space-y-1">
              <p className="font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                <Lock className="size-3 shrink-0" />
                Week 1 Unlocks {formatShortDate(weeks[0]?.weekStartDate ?? participant.startDate)}
              </p>
              <Link
                href="/calendar"
                onClick={() => setMobileNavOpen(false)}
                className="block font-bold text-primary hover:underline"
              >
                Book Workshops &amp; Mentoring →
              </Link>
            </div>
          ) : (
            visibleWeeks.map((w, idx) => {
            const href = `/weeks/${w.weekNumber}`
            const active = pathname === href
            const isFresh = !isPreRollout && w.weekNumber > 1 && w.progress.percent === 0
            const dotColors = [
              'bg-sky-400',
              'bg-indigo-400',
              'bg-violet-400',
              'bg-emerald-400',
              'bg-cyan-400',
              'bg-amber-400',
              'bg-rose-400',
              'bg-teal-400',
            ]
            return (
              <Link
                key={w.weekNumber}
                href={href}
                onClick={() => setMobileNavOpen(false)}
                className={`animate-enter flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs transition-all ${
                  active
                    ? 'bg-primary/14 font-bold text-primary shadow-xs'
                    : isFresh
                      ? 'bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/20'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className={`size-2 shrink-0 rounded-full ${dotColors[idx % dotColors.length]} ${isFresh ? 'animate-pulse' : ''}`} />
                  <span className="truncate">
                    W{w.weekNumber}: {w.consultingPillar}
                  </span>
                </span>
                {w.progress.percent === 100 ? (
                  <CheckCircle2 className="size-3.5 shrink-0 text-teal" />
                ) : isFresh ? (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-700 dark:text-emerald-200">
                    NEW
                  </span>
                ) : (
                  <span className="font-mono text-[10px] font-semibold">
                    {w.progress.percent}%
                  </span>
                )}
              </Link>
            )
          })
          )}
        </div>
      </div>

      {/* Bottom founder profile & isolated User ID badge */}
      <div className="mt-4 space-y-2.5 border-t border-border pt-3.5">
        <div className="rounded-xl border border-border bg-background/70 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-1.5">
            <p className="font-bold text-foreground truncate">{participant.name}</p>
            <span className="shrink-0 rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
              {isAdmin ? 'Admin' : 'Private'}
            </span>
          </div>
          <p className="text-[11px] font-medium text-foreground/90 truncate">
            {participant.company}
          </p>
          <p className="text-[10.5px] text-muted-foreground truncate">{participant.email}</p>
          <p className="font-mono text-[10px] text-sky-600 dark:text-sky-300 truncate mt-0.5">
            {isAdmin ? 'Admin ID' : 'Workspace ID'}: {participant.id}
          </p>
          <Link
            href="/community?tab=dm"
            onClick={() => setMobileNavOpen(false)}
            className="mt-1.5 inline-block text-[11px] font-semibold text-primary hover:underline"
          >
            Message our Delivery Team →
          </Link>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-border bg-card lg:block sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-card border-r border-border h-full">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="no-print sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-border p-1.5 text-foreground lg:hidden shrink-0"
              >
                <Menu className="size-4" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden rounded-full bg-surface-mist px-3 py-0.5 font-mono text-[11px] font-semibold text-primary sm:inline-block">
                  {isAdmin ? 'Delivery Console' : 'Eupnea Accelerator · 100% Online'}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {participant.startDate > referenceDate
                    ? `Launches ${formatShortDate(participant.startDate)} · Today ${formatShortDate(referenceDate)}`
                    : `Week ${activeWeekNum} · ${formatShortDate(referenceDate)}`}
                </span>
                {isAdmin && settings.referenceDateOverride && (
                  <span className="hidden sm:inline-block rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                    Sim: {settings.referenceDateOverride}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isAdmin ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/admin?tab=curriculum"
                    className="rounded-full border border-indigo-400/55 bg-indigo-500/15 px-2.5 py-1 text-[11px] sm:text-xs font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/25 inline-flex items-center gap-1.5"
                  >
                    <FileUp className="size-3.5" />
                    <span>Upload Materials</span>
                  </Link>
                  <Link
                    href="/admin"
                    className="rounded-full border border-teal/40 bg-surface-sage px-2.5 py-1 text-[11px] sm:text-xs font-bold text-teal hover:bg-teal/15 inline-flex items-center gap-1.5"
                  >
                    <Settings2 className="size-3.5" />
                    <span className="hidden sm:inline">Operations Console</span>
                    <span className="sm:hidden">Admin</span>
                  </Link>
                </div>
              ) : (
                <Link
                  href="/calendar"
                  className="hidden rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground hover:bg-muted sm:inline-flex items-center gap-1.5"
                >
                  <CalendarDays className="size-3.5 text-primary" />
                  {data.bookings.filter((b) => b.status === 'Confirmed').length} Bookings
                </Link>
              )}
              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle color theme"
                className="rounded-full border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <Sun className="hidden size-3.5 dark:block" />
                <Moon className="block size-3.5 dark:hidden" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 pb-24 sm:px-6 sm:py-8 lg:pb-10">
          <div key={pathname} className="animate-enter">
            {children}
          </div>
        </main>

        {/* Mobile Bottom App Dock Navigation (Phone View Only) */}
        <nav
          aria-label="Mobile quick navigation"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-lg lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 px-1 py-1.5">
            {[
              { href: '/', label: 'Home', icon: LayoutDashboard, match: (p: string) => p === '/' },
              { href: `/weeks/${activeWeekNum}`, label: `Week ${activeWeekNum}`, icon: BookOpen, match: (p: string) => p.startsWith('/weeks') },
              { href: '/calendar', label: 'Calendar', icon: CalendarDays, match: (p: string) => p === '/calendar' },
              { href: '/community', label: 'Partners', icon: MessageSquareHeart, match: (p: string) => p === '/community' },
              { href: '/certificate', label: 'Cert', icon: Award, match: (p: string) => p === '/certificate' },
            ].map((item) => {
              const Icon = item.icon
              const active = item.match(pathname)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition-colors ${
                    active ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="size-4" />
                  <span className="truncate">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
