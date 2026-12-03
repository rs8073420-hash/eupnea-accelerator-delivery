import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { updateDb } from '@/lib/db'
import { generateTermsPdf } from '@/lib/pdf-generator'

export async function GET() {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  updateDb((db) => {
    const target = db.participants.find((p) => p.id === participant.id)
    if (target && !target.termsDownloadedAt) {
      target.termsDownloadedAt = new Date().toISOString()
    }
  })

  const pdfBytes = await generateTermsPdf()
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Eupnea-Accelerator-Terms-and-Conditions.pdf"',
      'Cache-Control': 'no-store',
    },
  })
}
