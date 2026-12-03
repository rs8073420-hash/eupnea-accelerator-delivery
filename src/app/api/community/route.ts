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
    action?: 'create_post' | 'reply_post' | 'send_dm'
    channel?: CommunityChannel
    title?: string
    body?: string
    tags?: string[]
    postId?: string
    targetParticipantId?: string
  }

  const now = new Date().toISOString()

  if (body.action === 'create_post') {
    const title = (body.title || '').trim()
    const content = (body.body || '').trim()
    const channel = body.channel || 'peers'
    if (!title || !content) {
      return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 })
    }

    updateDb((db) => {
      db.communityPosts.unshift({
        id: `post-${Date.now()}`,
        channel,
        authorId: participant.id,
        authorName: participant.name,
        authorRoleLabel:
          participant.role === 'admin'
            ? `${participant.title} · Eupnea`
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

    updateDb((db) => {
      const post = db.communityPosts.find((p) => p.id === postId)
      if (!post) return
      post.replies.push({
        id: `rep-${Date.now()}`,
        authorId: participant.id,
        authorName: participant.name,
        authorRoleLabel:
          participant.role === 'admin'
            ? `${participant.title} · Eupnea`
            : `${participant.title} · ${participant.company}`,
        body: content,
        createdAt: now,
      })
    })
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

    updateDb((db) => {
      db.directMessages.push({
        id: `dm-${Date.now()}`,
        participantId: threadParticipantId,
        senderId: participant.id,
        senderName: participant.name,
        senderRole: participant.role,
        body: content,
        createdAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported community action' }, { status: 400 })
}
