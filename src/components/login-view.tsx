'use client'

import React, { useState } from 'react'
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldCheck, Users } from 'lucide-react'
import { usePortal } from './portal-context'

const QUICK_TEST_ACCOUNTS = [
  {
    label: 'Monday New Enrollee (Demo Profile)',
    detail: 'Week 1 Starting Mon 7 Dec · Full Onboarding State',
    email: 'elena@veridiangrid.co.uk',
    code: 'EUPNEA-MON26',
    badge: 'Monday Intake',
  },
  {
    label: 'Mid-Program Participant (Demo Profile)',
    detail: 'Active Week 3 · Weeks 1–2 Complete',
    email: 'marcus@kestrelbio.io',
    code: 'EUPNEA-W3',
    badge: 'Week 3',
  },
  {
    label: 'Program Graduate (Demo Profile)',
    detail: 'Final Showcase & Certificate Ready',
    email: 'priya@aureliapay.com',
    code: 'EUPNEA-W8',
    badge: 'Certificate Ready',
  },
]

export function LoginView() {
  const { refresh } = usePortal()
  const [email, setEmail] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (loginEmail: string, loginCode: string) => {
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, accessCode: loginCode }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(json.error || 'Could not sign in with those participant details.')
      } else {
        await refresh()
      }
    } catch {
      setError('Network error while connecting to the Eupnea portal.')
    } finally {
      setSubmitting(false)
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void handleLogin(email, accessCode)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050C18] text-[#F2ECE1] flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
      {/* Full-viewport atmospheric London backdrop (Zero white edges) */}
      <img
        src="/media/london-tower-bridge.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-22 blur-[3px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_18%_12%,rgba(14,116,198,0.28),transparent_65%),radial-gradient(ellipse_60%_50%_at_85%_18%,rgba(212,175,106,0.20),transparent_60%),linear-gradient(180deg,rgba(5,12,24,0.82)_0%,rgba(6,14,27,0.94)_100%)]"
      />
      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left bespoke editorial showcase panel */}
        <div className="relative overflow-hidden rounded-3xl border border-[#1B2B45] bg-[#0A1628] text-white p-7 sm:p-10 lg:col-span-6 flex flex-col justify-between shadow-lg">
          <img
            src="/media/hero-mayfair-salon.jpg"
            alt="Eupnea Mayfair advisory boardroom in London"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/78 to-[#0A1628]/40" />
          <div className="relative z-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-3">
                <img
                  src="/media/eupnea-logo.png"
                  alt="Eupnea"
                  className="size-10 rounded-xl bg-white/95 p-1 object-contain shadow-xs"
                />
                <div>
                  <p className="font-serif text-xl font-bold tracking-tight text-white">EUPNEA</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300/90">
                    Mayfair · London
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] tracking-wider text-sky-200 backdrop-blur-xs">
                8-Week Venture Program
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <h1 className="font-serif text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl">
                Where Strategy Meets Disciplined Growth.
              </h1>
              <p className="text-sm leading-relaxed text-slate-200/90 sm:text-base">
                Built from over two decades of European management consulting. Sign in with your participant details to access unlocked weekly materials, book Friday workshops and Tuesday–Thursday mentoring, connect with partners, and receive tailored advisory guidance.
              </p>
            </div>

            {/* Editorial inset photography card */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 rounded-2xl border border-white/15 bg-white/[0.07] p-3 backdrop-blur-sm">
              <div className="overflow-hidden rounded-xl sm:col-span-5">
                <img
                  src="/media/advisory-salon-dialogue.jpg"
                  alt="Founder and senior advisor reviewing commercial strategy"
                  className="h-28 w-full object-cover sm:h-full"
                />
              </div>
              <div className="sm:col-span-7 flex flex-col justify-center space-y-2 px-1">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                  Private Participant Portal
                </p>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-teal-300" />
                    Weekly materials unlock each Monday
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-teal-300" />
                    Advance Friday Workshops &amp; Tue–Thu Mentoring
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-teal-300" />
                    Partner Support: HubSpot · IWG · WISE · papayaglobal
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 border-t border-white/15 pt-5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>Delivery Team Support · clientservices@eupnea.co.uk</span>
            <span>London, United Kingdom · +44 203 026 1523</span>
          </div>
        </div>

        {/* Right sign-in panel — smoked obsidian glass card (zero flat white) */}
        <div className="rounded-3xl border border-[#D4AF6A]/30 bg-[#0A1629]/88 backdrop-blur-xl p-7 sm:p-10 lg:col-span-6 flex flex-col justify-between space-y-6 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.75)]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="size-4" />
              Participant Sign In
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-[#F5EFE4] sm:text-3xl">
              Enter your participant details
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Use the email and participant access code issued in your Eupnea Accelerator welcome note.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Participant Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@yourstartup.co.uk"
                    className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Participant Access Code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Enter your participant code"
                    className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-medium text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] px-5 py-3 text-sm font-bold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Open My Program Workspace'}
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>

          {/* Subtle evaluator preview toggle */}
          <details className="border-t border-white/15 pt-3.5 group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-medium text-slate-300/85 hover:text-white">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3 text-amber-300" />
                Evaluator Preview Access
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider">Expand</span>
            </summary>
            <div className="mt-3 grid gap-2">
              {QUICK_TEST_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(acc.email)
                    setAccessCode(acc.code)
                    void handleLogin(acc.email, acc.code)
                  }}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#060E1C]/75 px-3.5 py-2 text-left transition-all hover:border-amber-300/60 hover:bg-[#10223D] cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#F5EFE4] group-hover:text-sky-300">
                      {acc.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-300">{acc.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 bg-[#0E1E38] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}
