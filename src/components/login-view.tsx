'use client'

import React, { useState } from 'react'
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldCheck, Users } from 'lucide-react'
import { usePortal } from './portal-context'

const QUICK_TEST_ACCOUNTS = [
  {
    label: 'Elena Vance · Monday New Enrollee',
    detail: 'Veridian Grid AI (Starts Mon 7 Dec)',
    email: 'elena@veridiangrid.co.uk',
    code: 'EUPNEA-MON26',
    badge: 'Monday Intake',
  },
  {
    label: 'Marcus Thorne · Active Week 3 Founder',
    detail: 'Kestrel BioLogistics (Weeks 1–2 at 100%)',
    email: 'marcus@kestrelbio.io',
    code: 'EUPNEA-W3',
    badge: 'Week 3',
  },
  {
    label: 'Priya Nair · Graduating Founder',
    detail: 'Aurelia Treasury (Weeks 1–8 Complete)',
    email: 'priya@aureliapay.com',
    code: 'EUPNEA-W8',
    badge: 'Certificate Ready',
  },
  {
    label: 'Sree · Program Operations & Bookings',
    detail: 'Communications, Bookings, Feedback & Reports',
    email: 'sree@eupnea.co.uk',
    code: 'SREE-OPS-2026',
    badge: 'Team Admin',
  },
  {
    label: 'Panagiotis Dimitrelis · Program Director',
    detail: 'Consulting Reviews, Curriculum & Cohort Desk',
    email: 'pdimitrelis@eupnea.co.uk',
    code: 'PANAGIOTIS-2026',
    badge: 'Director Admin',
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
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left editorial welcome panel */}
        <div className="relative overflow-hidden rounded-3xl border border-border bg-[#0A1628] text-white p-7 sm:p-10 lg:col-span-6 flex flex-col justify-between">
          <img
            src="/media/london-tower-bridge.jpg"
            alt="London Thames skyline"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-3">
              <img
                src="/media/eupnea-logo.png"
                alt="Eupnea"
                className="size-10 rounded-xl bg-white/95 p-1 object-contain"
              />
              <div>
                <p className="font-serif text-xl font-bold tracking-tight text-white">EUPNEA</p>
                <p className="font-mono text-[11px] uppercase tracking-widest text-sky-300">
                  Accelerator Delivery Platform
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h1 className="font-serif text-3xl font-bold leading-tight text-white sm:text-4xl">
                A calm, structured home for your 8-week venture journey.
              </h1>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Sign in with your participant credentials to access orientation materials, weekly consulting packs,
                submissions, mentoring &amp; workshop bookings, advisor recommendations, and your cohort peer network.
              </p>
            </div>

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              {[
                { title: 'Weekly Core Rhythm', desc: 'Mon Material → Wed Assignment → Fri Workshop → Tue Recommendations' },
                { title: 'Direct Advisory', desc: 'Tailored consulting reviews from Panagiotis & Eupnea practice leads' },
                { title: 'Live Calendar & Bookings', desc: 'Mentoring slots, Friday workshops, guest speakers & partner clinics' },
                { title: 'Partner Ecosystem', desc: 'HubSpot, IWG, WISE & papayaglobal GTM support & partner requests' },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 backdrop-blur-xs"
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <CheckCircle2 className="size-3.5 shrink-0" />
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-8 border-t border-white/15 pt-5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>Program Operations: Sree · clientservices@eupnea.co.uk</span>
            <span>London, United Kingdom · +44 203 026 1523</span>
          </div>
        </div>

        {/* Right sign-in & quick test accounts panel */}
        <div className="rounded-3xl border border-border bg-card p-7 sm:p-10 lg:col-span-6 flex flex-col justify-between space-y-6 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-primary">
              <ShieldCheck className="size-4" />
              Participant Sign In
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-foreground sm:text-3xl">
              Enter your participant details
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use the email and participant access code issued in your Eupnea Accelerator welcome note.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Participant Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@yourstartup.co.uk"
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Participant Access Code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Enter your participant code"
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Open My Program Workspace'}
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>

          {/* Sandbox quick sign-in section for Panagiotis, Sree & testing ahead of Monday */}
          <div className="border-t border-border pt-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Users className="size-3.5 text-primary" />
                Pre-Monday Review &amp; Testing Quick Sign-In
              </span>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">1-Click Demo</span>
            </div>
            <div className="grid gap-2">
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
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 px-3.5 py-2 text-left transition-all hover:border-primary/60 hover:bg-surface-mist/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground group-hover:text-primary">
                      {acc.label}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{acc.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
