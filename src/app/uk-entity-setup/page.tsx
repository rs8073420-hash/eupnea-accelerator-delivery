'use client'

import React from 'react'
import Link from 'next/link'
import { Building2, Lock } from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'

function UkEntitySetupContent() {
  const { data } = usePortal()
  if (!data) return null

  const isAdmin = data.participant.role === 'admin'

  return (
    <div className="space-y-6">
      <div className="animate-enter mx-auto max-w-2xl rounded-3xl border border-amber-500/40 bg-card p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 animate-float-slow">
          <Lock className="size-7" />
        </span>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Building2 className="size-3.5" />
            Locked · Participant Access Restricted
          </span>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            UK Entity Setup Services
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {isAdmin
              ? 'This workspace tab is locked for all participants while UK incorporation services, banking checklists, and partner workflows are finalized with Panagiotis.'
              : 'This section is currently locked across participant workspaces and will unlock once your cohort UK incorporation materials and service workflows are published by the program team.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            Back to Program Overview
          </Link>
          <Link
            href="/orientation"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
          >
            Orientation &amp; T&amp;Cs
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function UkEntitySetupPage() {
  return (
    <PortalShell>
      <UkEntitySetupContent />
    </PortalShell>
  )
}
