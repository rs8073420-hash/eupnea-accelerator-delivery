import { NextResponse } from 'next/server'

// Public self-registration is disabled: participant User IDs are issued exclusively by the Delivery Team via /admin.
export async function POST() {
  return NextResponse.json(
    {
      error:
        'Public registration is disabled. Participant User IDs are issued exclusively by the Eupnea Delivery Team.',
    },
    { status: 403 }
  )
}
