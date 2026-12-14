import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { generateOrientationPdf } from '@/lib/pdf-generator'

export async function GET(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const forceDownload = url.searchParams.get('download') === '1'
  const inspectOnly = url.searchParams.get('inspect') === '1'

  if (inspectOnly) {
    return NextResponse.json({
      title: 'Eupnea Accelerator Orientation Guide',
      description: 'December 2026 Cohort Onboarding Guide, Weekly Rhythm & Partner Directory',
      sessionType: 'Orientation Guide',
      fileType: 'PDF Guide',
      fileSize: 'PDF Document',
      fileName: 'Eupnea-Accelerator-Orientation-Guide.pdf',
      ext: '.pdf',
      isPdf: true,
      isPptx: false,
      isPowerPoint: false,
      isImage: false,
      slides: [],
    })
  }

  const pdfBytes = await generateOrientationPdf()
  const disposition = forceDownload ? 'attachment' : 'inline'
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="Eupnea-Accelerator-Orientation-Guide.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
