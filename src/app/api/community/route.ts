import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { updateDb } from '@/lib/db'
import type { CommunityChannel } from '@/lib/types'

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as {
    action?:
      | 'create_post'
      | 'reply_post'
      | 'send_dm'
      | 'submit_partner_support'
      | 'express_partner_interest'
    channel?: CommunityChannel
    title?: string
    body?: string
    tags?: string[]
    postId?: string
    targetParticipantId?: string
    supportAreas?: string[]
    otherSpecify?: string
    notes?: string
    partnerId?: string
    partnerName?: string
    note?: string
  }

  const now = new Date().toISOString()

  if (body.action === 'create_post') {
    const title = (body.title || '').trim()
    const content = (body.body || '').trim()
    const rawChannel = body.channel || 'team'
    const channel: CommunityChannel =
      participant.role !== 'admin' && rawChannel === 'peers' ? 'team' : rawChannel
    if (!title || !content) {
      return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 })
    }

    const displayRoleName =
      participant.id === 'admin-sree'
        ? 'Accelerator Program Manager'
        : participant.id === 'admin-panagiotis'
          ? 'Founder of Eupnea'
          : participant.name

    updateDb((db) => {
      db.communityPosts.unshift({
        id: `post-${Date.now()}`,
        channel,
        authorId: participant.id,
        authorName: displayRoleName,
        authorRoleLabel:
          participant.role === 'admin'
            ? 'Eupnea Delivery Team'
            : `${participant.title} · ${participant.company}`,
        authorCompany: participant.company,
        title,
        body: content,
        tags: Array.isArray(body.tags) && body.tags.length ? body.tags : [channel],
        createdAt: now,
        replies: [],
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'reply_post') {
    const postId = String(body.postId || '')
    const content = (body.body || '').trim()
    if (!postId || !content) {
      return NextResponse.json({ error: 'Reply content is required.' }, { status: 400 })
    }

    const displayRoleName =
      participant.id === 'admin-sree'
        ? 'Accelerator Program Manager'
        : participant.id === 'admin-panagiotis'
          ? 'Founder of Eupnea'
          : participant.name

    let allowed = true
    updateDb((db) => {
      const post = db.communityPosts.find((p) => p.id === postId)
      if (!post) {
        allowed = false
        return
      }
      if (
        participant.role !== 'admin' &&
        post.authorId !== participant.id &&
        !post.authorId.startsWith('admin-')
      ) {
        allowed = false
        return
      }
      post.replies.push({
        id: `rep-${Date.now()}`,
        authorId: participant.id,
        authorName: displayRoleName,
        authorRoleLabel:
          participant.role === 'admin'
            ? 'Eupnea Delivery Team'
            : `${participant.title} · ${participant.company}`,
        body: content,
        createdAt: now,
      })
    })
    if (!allowed) {
      return NextResponse.json({ error: 'Cannot reply to this post.' }, { status: 403 })
    }
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'send_dm') {
    const content = (body.body || '').trim()
    if (!content) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 })
    }
    const threadParticipantId =
      participant.role === 'admin' && body.targetParticipantId
        ? body.targetParticipantId
        : participant.id

    const dmSenderName =
      participant.id === 'admin-sree'
        ? 'Accelerator Program Manager'
        : participant.id === 'admin-panagiotis'
          ? 'Founder of Eupnea'
          : participant.name

    updateDb((db) => {
      db.directMessages.push({
        id: `dm-${Date.now()}`,
        participantId: threadParticipantId,
        senderId: participant.id,
        senderName: dmSenderName,
        senderRole: participant.role,
        body: content,
        createdAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'submit_partner_support') {
    const areas = Array.isArray(body.supportAreas)
      ? body.supportAreas.map((a) => String(a).trim()).filter(Boolean)
      : []
    const otherSpecify = String(body.otherSpecify || '').trim()
    const notes = String(body.notes || '').trim()

    if (areas.length === 0 && !otherSpecify) {
      return NextResponse.json(
        { error: 'Please select at least one support area or specify under Other.' },
        { status: 400 }
      )
    }

    updateDb((db) => {
      db.partnerSupportRequests = db.partnerSupportRequests.filter(
        (r) => r.participantId !== participant.id
      )
      db.partnerSupportRequests.unshift({
        id: `psup-${Date.now()}`,
        participantId: participant.id,
        supportAreas: areas,
        otherSpecify,
        notes,
        submittedAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'express_partner_interest') {
    const partnerId = String(body.partnerId || '').trim()
    const partnerName = String(body.partnerName || '').trim()
    const note = String(body.note || '').trim()
    if (!partnerId || !partnerName) {
      return NextResponse.json({ error: 'Partner details are required.' }, { status: 400 })
    }

    updateDb((db) => {
      const existing = db.partnerInterests.find(
        (i) => i.participantId === participant.id && i.partnerId === partnerId
      )
      if (existing) {
        existing.note = note || existing.note
        existing.expressedAt = now
      } else {
        db.partnerInterests.unshift({
          id: `pint-${Date.now()}`,
          participantId: participant.id,
          partnerId,
          partnerName,
          note: note || `Requested interaction with ${partnerName}`,
          expressedAt: now,
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported community action' }, { status: 400 })
}
