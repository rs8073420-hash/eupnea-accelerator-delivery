'use client'

import React, { useState } from 'react'
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react'
import { usePortal } from './portal-context'

export function LoginView() {
  const { refresh } = usePortal()
  const [mode, setMode] = useState<'signin' | 'register'>('signin')

  // Sign In fields
  const [email, setEmail] = useState('')
  const [accessCode, setAccessCode] = useState('')

  // Create User ID fields
  const [regName, setRegName] = useState('')
  const [regCompany, setRegCompany] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regSector, setRegSector] = useState('')
  const [regCustomCode, setRegCustomCode] = useState('')

  const [issuedCreds, setIssuedCreds] = useState<{
    userId: string
    name: string
    email: string
    accessCode: string
  } | null>(null)
  const [copied, setCopied] = useState(false)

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
        setError(json.error || 'Could not sign in with those details.')
      } else {
        await refresh()
      }
    } catch {
      setError('Network error while connecting to the portal.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          company: regCompany,
          email: regEmail,
          sector: regSector || 'Technology',
          accessCode: regCustomCode,
        }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        userId?: string
        email?: string
        accessCode?: string
        error?: string
      }
      if (!res.ok || !json.email || !json.accessCode || !json.userId) {
        setError(json.error || 'Could not create your participant access.')
      } else {
        setIssuedCreds({
          userId: json.userId,
          name: regName.trim(),
          email: json.email,
          accessCode: json.accessCode,
        })
      }
    } catch {
      setError('Network error while creating participant access.')
    } finally {
      setSubmitting(false)
    }
  }

  const copyCredentials = async () => {
    if (!issuedCreds) return
    const text = `Eupnea Accelerator Access\nName: ${issuedCreds.name}\nUser ID: ${issuedCreds.userId}\nEmail: ${issuedCreds.email}\nAccess Code: ${issuedCreds.accessCode}\nPortal: ${window.location.origin}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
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
        {/* Left compact editorial panel */}
        <div className="relative overflow-hidden rounded-3xl border border-[#1B2B45] bg-[#0A1628] text-white p-7 sm:p-9 lg:col-span-5 flex flex-col justify-between shadow-lg">
          <img
            src="/media/hero-mayfair-salon.jpg"
            alt="Eupnea Mayfair studio"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/80 to-[#0A1628]/40" />
          <div className="relative z-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-3">
                <img
                  src="/media/eupnea-logo.png"
                  alt="Eupnea"
                  className="size-10 rounded-xl bg-[#EAE1CF] p-1 object-contain shadow-xs"
                />
                <div>
                  <p className="font-serif text-xl font-bold tracking-tight text-white">EUPNEA</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300/90">
                    Mayfair · London
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 font-mono text-[10px] tracking-wider text-sky-200">
                8-Week Program
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <h1 className="font-serif text-3xl font-bold leading-[1.15] tracking-tight text-white">
                Where Strategy Meets Disciplined Growth.
              </h1>
              <p className="text-sm leading-relaxed text-slate-200/90">
                Your private workspace for weekly materials, workshop &amp; mentoring bookings, partner introductions, and completion certification.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-200 pt-1">
              <li className="flex items-center gap-2">
                <Lock className="size-3.5 shrink-0 text-amber-300" />
                Strictly isolated private venture workspace
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-300" />
                Weekly materials unlock each Monday
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-sky-300" />
                Tue–Thu mentoring &amp; Friday workshops
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-8 border-t border-white/15 pt-4 text-[11px] text-slate-300">
            Support · clientservices@eupnea.co.uk
          </div>
        </div>

        {/* Right glass auth card: Sign In OR Create Private User ID */}
        <div className="rounded-3xl border border-sky-400/30 bg-[#0A1629]/90 backdrop-blur-xl p-7 sm:p-9 lg:col-span-7 flex flex-col justify-between space-y-6 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.75)]">
          {issuedCreds ? (
            <div className="my-auto space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="size-3.5" />
                Private Participant Access Created
              </div>

              <div className="space-y-1.5">
                <h2 className="font-serif text-2xl font-bold text-[#F5EFE4]">
                  Save Your Personal Login Details
                </h2>
                <p className="text-xs text-slate-300">
                  Only you can access your workspace, submissions, bookings, and messages with these credentials.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/35 bg-[#060E1C]/90 p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">User ID</span>
                  <span className="font-mono font-bold text-sky-300">{issuedCreds.userId}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Email</span>
                  <span className="font-mono font-bold text-[#F5EFE4]">{issuedCreds.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Access Code</span>
                  <span className="rounded-md bg-amber-500/20 px-2.5 py-0.5 font-mono text-sm font-bold text-amber-300">
                    {issuedCreds.accessCode}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void copyCredentials()}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
                >
                  {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
                  {copied ? 'Copied!' : 'Copy Credentials'}
                </button>
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-2.5 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                >
                  Enter My Private Workspace
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Switcher */}
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-[#060E1C]/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setError('')
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="size-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setError('')
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-violet-500 to-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <UserPlus className="size-3.5" />
                  Create User ID
                </button>
              </div>

              {mode === 'signin' ? (
                <>
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#F5EFE4]">
                      Sign in to your workspace
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Use your email and personal access code.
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
                        Access Code
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
                        <input
                          type="password"
                          required
                          value={accessCode}
                          onChange={(e) => setAccessCode(e.target.value)}
                          placeholder="Enter your personal access code"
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
                </>
              ) : (
                <>
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#F5EFE4]">
                      Create your private User ID
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Generate your own private login so your files, bookings, and messages stay 100% separate.
                    </p>
                  </div>

                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-200 mb-1">
                          Full Name *
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
                          <input
                            type="text"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Alex Mercer"
                            className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2 pl-9 pr-3 text-xs text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-violet-400 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-200 mb-1">
                          Startup / Venture *
                        </label>
                        <div className="relative">
                          <Building2 className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
                          <input
                            type="text"
                            required
                            value={regCompany}
                            onChange={(e) => setRegCompany(e.target.value)}
                            placeholder="Acme Ventures Ltd"
                            className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2 pl-9 pr-3 text-xs text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-violet-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="alex@acmeventures.co.uk"
                          className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2 pl-9 pr-3 text-xs text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-violet-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-200 mb-1">
                          Sector (Optional)
                        </label>
                        <input
                          type="text"
                          value={regSector}
                          onChange={(e) => setRegSector(e.target.value)}
                          placeholder="B2B SaaS, FinTech..."
                          className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2 px-3 text-xs text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-violet-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-200 mb-1">
                          Custom Access Code (Optional)
                        </label>
                        <input
                          type="text"
                          value={regCustomCode}
                          onChange={(e) => setRegCustomCode(e.target.value)}
                          placeholder="Auto-generate if blank"
                          className="w-full rounded-xl border border-white/15 bg-[#060E1C]/90 py-2 px-3 font-mono text-xs text-[#F5EFE4] placeholder:text-slate-400/80 focus:border-violet-400 focus:outline-none"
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
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Creating User ID...' : 'Generate My Private User ID'}
                      <UserPlus className="size-4" />
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          <p className="border-t border-white/10 pt-3 text-[11px] text-slate-400">
            Program Team can also issue, reset, or revoke participant IDs from the Delivery Console.
          </p>
        </div>
      </div>
    </div>
  )
}
