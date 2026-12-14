'use client'

import React, { useState } from 'react'
import { FileUp, Trash2, CheckCircle2 } from 'lucide-react'
import type { MaterialSessionType, WeekDownloadItem } from '@/lib/types'

interface AdminMaterialUploaderProps {
  weekNumber: number
  downloads: WeekDownloadItem[]
  defaultSessionType?: MaterialSessionType
  onSaved: () => Promise<void> | void
  allowDelete?: boolean
  compact?: boolean
}

export function AdminMaterialUploader({
  weekNumber,
  downloads,
  defaultSessionType = 'Workshop Material',
  onSaved,
  allowDelete = true,
  compact = false,
}: AdminMaterialUploaderProps) {
  const [sessionType, setSessionType] = useState<MaterialSessionType>(defaultSessionType)
  const [replaceId, setReplaceId] = useState('')
  const [fileType, setFileType] = useState<WeekDownloadItem['fileType']>(
    defaultSessionType === 'Workshop Material' ? 'PowerPoint (.pptx)' : 'PDF Guide'
  )
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [isCore, setIsCore] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() && !replaceId) return
    setBusy(true)
    setMsg(null)
    try {
      const fd = new FormData()
      fd.append('weekNumber', String(weekNumber))
      if (replaceId) fd.append('replaceMaterialId', replaceId)
      fd.append('fileType', fileType)
      fd.append('sessionType', sessionType)
      fd.append('title', title.trim())
      fd.append('description', desc.trim())
      fd.append('isCoreMaterial', String(isCore))
      if (file) fd.append('file', file)
      const res = await fetch('/api/admin', { method: 'POST', body: fd })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setMsg({ ok: false, text: json.error || 'Could not upload material.' })
        return
      }
      const actionVerb = replaceId ? 'Updated' : 'Uploaded & published'
      setReplaceId('')
      setTitle('')
      setDesc('')
      setFile(null)
      setMsg({ ok: true, text: `${actionVerb} ${sessionType} for Week ${weekNumber}.` })
      await onSaved()
    } catch {
      setMsg({ ok: false, text: 'Network error while uploading material.' })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (materialId: string, matTitle: string) => {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_week_material', weekNumber, materialId }),
      })
      if (res.ok) {
        setMsg({ ok: true, text: `Removed "${matTitle}" from Week ${weekNumber}.` })
        await onSaved()
      } else {
        setMsg({ ok: false, text: 'Failed to remove material.' })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-indigo-400/45 bg-indigo-500/5 ${compact ? 'p-4' : 'p-5'} space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 font-serif text-base sm:text-lg font-bold text-foreground">
          <FileUp className="size-4 text-primary" />
          Upload Week {weekNumber} Materials (Workshop, Mentoring &amp; Pack)
        </h3>
        <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
          Admin Upload
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          value={sessionType}
          onChange={(e) => {
            const nextSession = e.target.value as MaterialSessionType
            setSessionType(nextSession)
            if (nextSession === 'Workshop Material') {
              setFileType('PowerPoint (.pptx)')
            }
          }}
          className="rounded-xl border border-indigo-400/60 bg-background px-3 py-2 text-xs font-bold text-foreground"
        >
          <option value="Workshop Material">For: Workshop Material (PowerPoint)</option>
          <option value="Mentoring Material">For: Mentoring Session Material</option>
          <option value="General Week Pack">For: General Week Pack</option>
        </select>

        <select
          value={replaceId}
          onChange={(e) => {
            const id = e.target.value
            setReplaceId(id)
            const existing = downloads.find((d) => d.id === id)
            if (existing) {
              const nextSess = existing.sessionType || 'General Week Pack'
              setTitle(existing.title)
              setDesc(existing.description)
              setSessionType(nextSess)
              setFileType(nextSess === 'Workshop Material' ? 'PowerPoint (.pptx)' : existing.fileType)
              setIsCore(existing.isCoreMaterial)
            }
          }}
          className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
        >
          <option value="">+ Add New Material Item</option>
          {downloads.map((d) => (
            <option key={d.id} value={d.id}>
              Replace: {d.title}
            </option>
          ))}
        </select>

        <select
          value={sessionType === 'Workshop Material' ? 'PowerPoint (.pptx)' : fileType}
          disabled={sessionType === 'Workshop Material'}
          onChange={(e) => setFileType(e.target.value as WeekDownloadItem['fileType'])}
          className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground disabled:opacity-80"
        >
          <option value="PowerPoint (.pptx)">PowerPoint (.pptx)</option>
          <option value="PDF Guide">PDF Guide</option>
          <option value="Slides / Deck">Slides / Deck (PPTX/PDF)</option>
          <option value="Workbook">Workbook</option>
          <option value="Deck Template">Deck Template</option>
          <option value="Checklist">Checklist</option>
        </select>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          required={!replaceId}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`Document Title (e.g., Week ${weekNumber} Workshop Slides)`}
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
        />
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Short description..."
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <input
            type="file"
            accept={
              sessionType === 'Workshop Material'
                ? '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation'
                : undefined
            }
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block text-xs text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary-foreground hover:file:opacity-90 cursor-pointer"
          />
          {sessionType === 'Workshop Material' && (
            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Workshop materials are always uploaded in PowerPoint (.ppt / .pptx).
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <input
            type="checkbox"
            checked={isCore}
            onChange={(e) => setIsCore(e.target.checked)}
          />
          <span>Core Material ({weekNumber}DD)</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          <FileUp className="size-3.5" />
          {busy ? 'Uploading...' : replaceId ? 'Save & Replace Material' : `Upload Material to Week ${weekNumber}`}
        </button>

        {msg && (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              msg.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'
            }`}
          >
            {msg.ok && <CheckCircle2 className="size-3.5" />}
            {msg.text}
          </span>
        )}
      </div>

      {allowDelete && downloads.length > 0 && (
        <div className="border-t border-border/80 pt-2.5 space-y-1.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Uploaded / Existing Week {weekNumber} Materials ({downloads.length})
          </p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {downloads.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/80 px-2.5 py-1.5 text-[11px]"
              >
                <span className="truncate font-medium text-foreground">
                  <span className="mr-1.5 rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-700 dark:text-indigo-300">
                    {d.sessionType || 'Week Pack'}
                  </span>
                  {d.title} ({d.fileSize})
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(d.id, d.title)}
                  className="shrink-0 inline-flex items-center gap-1 text-rose-500 hover:underline font-bold cursor-pointer"
                >
                  <Trash2 className="size-3" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  )
}
