'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Presentation,
  X,
} from 'lucide-react'
import { usePortal } from '@/components/portal-context'
import { LoginView } from '@/components/login-view'

interface InspectMetadata {
  title: string
  description: string
  sessionType: string
  fileType: string
  fileSize: string
  fileName: string
  ext: string
  isPdf: boolean
  isPptx: boolean
  isPowerPoint: boolean
  isImage: boolean
  textPreview?: string | null
  slides: Array<{
    slideNumber: number
    title: string
    bullets: string[]
  }>
}

function ViewerInner() {
  const { data, loading } = usePortal()
  const params = useSearchParams()

  const kind = params.get('kind') || 'material'
  const week = params.get('week') || ''
  const id = params.get('id') || ''
  const file = params.get('file') || ''
  const customName = params.get('name') || ''
  const participantId = params.get('participantId') || ''

  const [meta, setMeta] = useState<InspectMetadata | null>(null)
  const [fetchErr, setFetchErr] = useState('')
  const [busy, setBusy] = useState(true)
  const [activeSlideIdx, setActiveSlideIdx] = useState(0)

  let rawBaseUrl = ''
  if (kind === 'material' && week && id) {
    rawBaseUrl = `/api/downloads/material/${encodeURIComponent(week)}/${encodeURIComponent(id)}`
  } else if (kind === 'orientation') {
    rawBaseUrl = '/api/downloads/orientation'
  } else if (kind === 'certificate') {
    rawBaseUrl = participantId
      ? `/api/downloads/certificate?participantId=${encodeURIComponent(participantId)}`
      : '/api/downloads/certificate'
  } else if (kind === 'submission' && file) {
    rawBaseUrl = `/api/downloads/submission/${encodeURIComponent(file)}`
  }

  const sep = rawBaseUrl.includes('?') ? '&' : '?'
  const inspectUrl = rawBaseUrl
    ? `${rawBaseUrl}${sep}inspect=1${customName ? `&name=${encodeURIComponent(customName)}` : ''}`
    : ''
  const inlineUrl = rawBaseUrl ? `${rawBaseUrl}${sep}inline=1` : ''
  const downloadUrl = rawBaseUrl ? `${rawBaseUrl}${sep}download=1` : ''

  useEffect(() => {
    if (!data || !inspectUrl) {
      setBusy(false)
      return
    }
    let alive = true
    setBusy(true)
    setFetchErr('')
    fetch(inspectUrl)
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok) throw new Error(json?.error || 'Could not load document.')
        return json as InspectMetadata
      })
      .then((json) => {
        if (!alive) return
        setMeta(json)
        setActiveSlideIdx(0)
      })
      .catch((err) => {
        if (!alive) return
        setFetchErr(err instanceof Error ? err.message : 'Unable to open document.')
      })
      .finally(() => {
        if (alive) setBusy(false)
      })
    return () => {
      alive = false
    }
  }, [data, inspectUrl])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground text-sm">
        Opening document viewer...
      </div>
    )
  }

  if (!data) {
    return <LoginView />
  }

  const slides = meta?.slides ?? []
  const currentSlide = slides[activeSlideIdx] ?? slides[0]

  return (
    <div className="min-h-screen flex flex-col bg-[#070E1A] text-slate-100">
      {/* Top Toolbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A1628]/95 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300">
            {meta?.isPowerPoint ? (
              <Presentation className="size-4" />
            ) : meta?.isPdf ? (
              <FileText className="size-4" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-base sm:text-lg font-bold text-white truncate">
                {meta?.title || 'Document Preview'}
              </h1>
              {meta?.fileType && (
                <span className="rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  {meta.isPowerPoint ? 'PowerPoint (.pptx)' : meta.fileType}
                </span>
              )}
              {meta?.fileSize && (
                <span className="font-mono text-[10.5px] text-slate-400">
                  {meta.fileSize}
                </span>
              )}
            </div>
            {meta?.description && (
              <p className="text-xs text-slate-400 truncate max-w-2xl">
                {meta.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {meta?.isPdf && inlineUrl && (
            <a
              href={inlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <ExternalLink className="size-3.5" />
              Raw PDF
            </a>
          )}
          {downloadUrl && (
            <a
              href={downloadUrl}
              download={meta?.fileName || undefined}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Download className="size-3.5" />
              {meta?.isPowerPoint ? 'Download PowerPoint' : 'Download File'}
            </a>
          )}
          <button
            type="button"
            onClick={() => window.close()}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="size-3.5" />
            Close Tab
          </button>
        </div>
      </header>

      {/* Main Viewer Canvas */}
      <main className="flex-1 flex flex-col">
        {busy ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-300">
            Loading document preview...
          </div>
        ) : fetchErr ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="max-w-md rounded-2xl border border-rose-500/40 bg-rose-950/40 p-6 text-center space-y-3">
              <p className="font-serif text-xl font-bold text-white">Unable to Open Document</p>
              <p className="text-xs text-rose-200">{fetchErr}</p>
            </div>
          </div>
        ) : meta?.isPdf ? (
          <iframe
            src={inlineUrl}
            title={meta.title}
            className="w-full flex-1 min-h-[calc(100vh-70px)] bg-white border-0"
          />
        ) : meta?.isImage ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <img
              src={inlineUrl}
              alt={meta.title}
              className="max-h-[82vh] max-w-full rounded-2xl border border-white/15 shadow-2xl object-contain"
            />
          </div>
        ) : meta?.textPreview ? (
          <div className="mx-auto w-full max-w-4xl p-6">
            <pre className="rounded-2xl border border-white/15 bg-[#0F1B2E] p-6 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap font-mono overflow-x-auto">
              {meta.textPreview}
            </pre>
          </div>
        ) : meta?.isPptx && slides.length > 0 ? (
          <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 grid gap-5 lg:grid-cols-12 flex-1 items-start">
            {/* Slide Strip */}
            <aside className="lg:col-span-3 space-y-2 rounded-2xl border border-white/10 bg-[#0C172B] p-3">
              <p className="px-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Slides ({slides.length})
              </p>
              <div className="space-y-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.slideNumber}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`w-full text-left rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                      idx === activeSlideIdx
                        ? 'border-sky-400 bg-sky-500/20 text-white font-bold'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-sky-300 block">Slide {s.slideNumber}</span>
                    <span className="line-clamp-2">{s.title}</span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Active 16:9 Slide Canvas */}
            <section className="lg:col-span-9 space-y-4">
              {currentSlide && (
                <div
                  className={`relative overflow-hidden rounded-3xl border shadow-2xl p-8 sm:p-12 min-h-[420px] flex flex-col justify-between ${
                    currentSlide.slideNumber === 1
                      ? 'border-sky-500/40 bg-[#0A1628] text-white'
                      : 'border-slate-300 bg-white text-slate-900'
                  }`}
                >
                  <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500" />
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-500">
                        PowerPoint Workshop Presentation · Slide {currentSlide.slideNumber} of {slides.length}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-4xl font-bold leading-tight">
                      {currentSlide.title}
                    </h2>
                    <ul className="space-y-3 text-sm sm:text-base leading-relaxed">
                      {currentSlide.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="mt-2 size-2 shrink-0 rounded-full bg-sky-500" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-8 mt-6 border-t border-current/15 flex items-center justify-between text-xs opacity-70 font-mono">
                    <span>Eupnea Accelerator · {meta.fileName}</span>
                    <span>Slide {currentSlide.slideNumber} / {slides.length}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={activeSlideIdx <= 0}
                  onClick={() => setActiveSlideIdx((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-white/10 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                  Previous Slide
                </button>
                <span className="font-mono text-xs text-slate-400">
                  Slide {activeSlideIdx + 1} / {slides.length}
                </span>
                <button
                  type="button"
                  disabled={activeSlideIdx >= slides.length - 1}
                  onClick={() => setActiveSlideIdx((p) => Math.min(slides.length - 1, p + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-white/10 cursor-pointer"
                >
                  Next Slide
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-lg w-full rounded-3xl border border-white/15 bg-[#0C172B] p-8 text-center space-y-4 shadow-xl">
              <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
                <Presentation className="size-7" />
              </span>
              <h2 className="font-serif text-2xl font-bold text-white">{meta?.title}</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {meta?.isPowerPoint
                  ? 'This PowerPoint presentation is ready to save locally using the Download button below.'
                  : `File (${meta?.fileName || 'Document'}) is ready to download from this tab if you want a local copy.`}
              </p>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={meta?.fileName || undefined}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-2.5 text-xs font-bold text-white hover:opacity-95"
                >
                  <Download className="size-4" />
                  Download {meta?.fileName || 'File'}
                </a>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function DocumentViewerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#070E1A] text-slate-200 text-sm">
          Loading document viewer...
        </div>
      }
    >
      <ViewerInner />
    </Suspense>
  )
}
