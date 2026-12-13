'use client'

import React, { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { usePortal } from './portal-context'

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
        setError(json.error || 'Invalid email or participant access code.')
      } else {
        await refresh()
      }
    } catch {
      setError('Network error while connecting to the portal.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050C18] text-[#F2ECE1] flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
      <img
        src="/media/london-tower-bridge.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-22 blur-[3px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_18%_12%,rgba(14,165,233,0.28),transparent_65%),radial-gradient(ellipse_60%_50%_at_85%_18%,rgba(139,92,246,0.22),transparent_60%),linear-gradient(180deg,rgba(5,12,24,0.82)_0%,rgba(6,14,27,0.95)_100%)]"
      />
      <div className="relative z-10 mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left compact editorial showcase */}
        <div className="animate-enter relative overflow-hidden rounded-3xl border border-[#1B2B45] bg-[#0A1628] text-white p-7 sm:p-9 lg:col-span-6 flex flex-col justify-between shadow-lg">
          <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-violet-400 to-emerald-400" />
          <img
            src="/media/hero-mayfair-salon.jpg"
            alt="Eupnea online accelerator workspace"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/80 to-[#0A1628]/40" />
          <div className="relative z-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-3">
                <img
                  src="/media/eupnea-logo.png"
                  alt="Eupnea"
                  className="animate-float-slow size-10 rounded-xl bg-[#EAE1CF] p-1 object-contain shadow-xs"
                />
                <div>
                  <p className="font-serif text-xl font-bold tracking-tight text-white">EUPNEA</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300/90">
                    100% Online · Accelerator
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 font-mono text-[10px] tracking-wider text-sky-200">
                9-Week Holiday Track
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                December 2026 Cohort · UK Market Expansion
              </p>
              <h1 className="font-serif text-3xl font-bold leading-[1.15] tracking-tight text-white">
                Your Journey to UK Market Entry Starts Here.
              </h1>
              <p className="text-sm text-slate-200/90">
                Starts Monday, Dec 14, 2026 (9-Week Extended Holiday Track · Week 2 workshop on Wed, Dec 30 · 8–10 hrs/week).
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-200 pt-1">
              <li className="flex items-center gap-2">
                <Lock className="size-3.5 shrink-0 text-amber-300" />
                Private isolated workspace per enrolled venture
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-300" />
                Modules unlock Monday · Upload pre-work before workshop
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-sky-300" />
                Tue–Thu Strategic Advisor 1:1 · Friday workshops
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-8 border-t border-white/15 pt-4 text-[11px] text-slate-300">
            Program Manager: Sreelakshmi Ajith K (Sree) · sreelakshmi.ajithk@eupnea.co.uk
          </div>
        </div>

        {/* Right glass Sign-In ONLY card (No public self-signup) */}
        <div className="rounded-3xl border border-sky-400/30 bg-[#0A1629]/90 backdrop-blur-xl p-7 sm:p-10 lg:col-span-6 flex flex-col justify-between space-y-6 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.75)]">
          <div className="space-y-5 my-auto">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="size-4" />
              Invitation-Only Participant Portal
            </div>

            <div>
              <h2 className="font-serif text-2xl font-bold text-[#F5EFE4] sm:text-3xl">
                Sign in to your workspace
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Enter the email and personal access code issued to you by the Eupnea team.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void handleLogin(email, accessCode)
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@startup.co.uk"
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
                    placeholder="Enter your issued access code"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Open My Workspace'}
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>

          <p className="border-t border-white/10 pt-3 text-[11px] text-slate-400">
            Need help? Contact Sreelakshmi Ajith K (Sree) at{' '}
            <a href="mailto:sreelakshmi.ajithk@eupnea.co.uk" className="text-sky-300 hover:underline">
              sreelakshmi.ajithk@eupnea.co.uk
            </a>{' '}
            or{' '}
            <a href="mailto:clientservices@eupnea.co.uk" className="text-sky-300 hover:underline">
              clientservices@eupnea.co.uk
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
