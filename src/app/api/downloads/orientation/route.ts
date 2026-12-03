import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { generateOrientationPdf } from '@/lib/pdf-generator'

export async function GET() {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const pdfBytes = await generateOrientationPdf()
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Eupnea-Accelerator-Orientation-Guide.pdf"',
      'Cache-Control': 'no-store',
    },
  })
}
