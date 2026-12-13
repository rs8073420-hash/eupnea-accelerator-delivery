import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { updateDb } from '@/lib/db'
import { parseJsonObject } from '@/lib/request-safety'
import type { CommunityChannel } from '@/lib/types'

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const action = typeof body.action === 'string' ? body.action : ''

  const now = new Date().toISOString()

  if (action === 'create_post') {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const content = typeof body.body === 'string' ? body.body.trim() : ''
    const rawChannel =
      typeof body.channel === 'string' ? (body.channel as CommunityChannel) : 'team'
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
        tags: Array.isArray(body.tags) && body.tags.length ? body.tags.map((t) => String(t)) : [channel],
        createdAt: now,
        replies: [],
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'reply_post') {
    const postId = typeof body.postId === 'string' ? body.postId.trim() : ''
    const content = typeof body.body === 'string' ? body.body.trim() : ''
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

  if (action === 'send_dm') {
    const content = typeof body.body === 'string' ? body.body.trim() : ''
    if (!content) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 })
    }
    const threadParticipantId =
      participant.role === 'admin' && typeof body.targetParticipantId === 'string' && body.targetParticipantId.trim()
        ? body.targetParticipantId.trim()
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

  if (action === 'submit_partner_support') {
    const areas = Array.isArray(body.supportAreas)
      ? body.supportAreas.map((a) => String(a).trim()).filter(Boolean)
      : []
    const otherSpecify = typeof body.otherSpecify === 'string' ? body.otherSpecify.trim() : ''
    const notes = typeof body.notes === 'string' ? body.notes.trim() : ''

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

  if (action === 'express_partner_interest') {
    const partnerId = typeof body.partnerId === 'string' ? body.partnerId.trim() : ''
    const partnerName = typeof body.partnerName === 'string' ? body.partnerName.trim() : ''
    const note = typeof body.note === 'string' ? body.note.trim() : ''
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
