import { useEffect, useRef, useState } from 'react'
import { MessageCircle, SendHorizontal, Trash2 } from 'lucide-react'
import { chatApi, errorMessage } from '../lib/api'
import { getEcho } from '../lib/echo'
import { useAuth } from '../lib/auth'
import { fmtTime } from '../lib/format'
import Avatar from './Avatar'
import { LoginPrompt, Alert, Button, IconButton, Skeleton } from './Ui'

export default function Chat({ room, title = 'Chat', onReaction, onViewers, height, readOnly = false }) {
  const [closed, setClosed] = useState(false)
  const locked = readOnly || closed
  const { user } = useAuth()
  const [messages, setMessages] = useState(null)
  const [viewers, setViewers] = useState({ count: 0, viewers: [] })
  const [text, setText] = useState('')
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(null)
  const listRef = useRef(null)
  const reactionRef = useRef(onReaction)
  const viewersRef = useRef(onViewers)
  reactionRef.current = onReaction
  viewersRef.current = onViewers

  useEffect(() => {
    if (!user) return
    let alive = true
    const echo = getEcho()
    const pusher = echo.connector.pusher

    chatApi.get(`/rooms/${room}/messages`)
      .then((res) => alive && setMessages(res.data))
      .catch((e) => { if (alive) { setMessages([]); setError(errorMessage(e)) } })

    const channel = echo.private(`room.${room}`)
    channel
      .listen('.message.sent', (e) => setMessages((m) => (m?.some((x) => x.id === e.message.id) ? m : [...(m || []), e.message])))
      .listen('.message.deleted', (e) => setMessages((m) => (m || []).filter((x) => x.id !== e.id)))
      .listen('.presence.updated', (e) => { setViewers(e); viewersRef.current?.(e) })
      .listen('.reaction.sent', (e) => reactionRef.current?.(e))
      .error(() => setError('Live chat is reconnecting. Messages will appear when it’s back.'))

    const onState = ({ current }) => { setConnected(current === 'connected'); if (current === 'connected') setError(null) }
    pusher.connection.bind('state_change', onState)
    setConnected(pusher.connection.state === 'connected')

    const beat = () => chatApi.post(`/rooms/${room}/heartbeat`)
      .then((res) => { if (alive) { setViewers(res.data); viewersRef.current?.(res.data) } })
      .catch(() => {})
    beat()
    const id = setInterval(beat, 20000)

    return () => {
      alive = false
      clearInterval(id)
      pusher.connection.unbind('state_change', onState)
      echo.leave(`room.${room}`)
      chatApi.post(`/rooms/${room}/leave`).catch(() => {})
    }
  }, [room, user])

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const send = async (e) => {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setText('')
    try {
      const { data } = await chatApi.post(`/rooms/${room}/messages`, { body })
      setMessages((m) => (m?.some((x) => x.id === data.id) ? m : [...(m || []), data]))
    } catch (err) {
      if (err.response?.status === 423) { setClosed(true); return }
      setError(errorMessage(err))
      setText(body)
    }
  }

  const remove = async (id) => {
    try {
      await chatApi.delete(`/messages/${id}`)
      setMessages((m) => m.filter((x) => x.id !== id))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <section className="card chat" style={height ? { height } : undefined} aria-label={title}>
      <div className="chat__head">
        <span className="chat__title"><MessageCircle size={18} aria-hidden />{title}</span>
        {user && <span className={`conn ${connected ? 'conn--on' : ''}`}>{connected ? `${viewers.count} here` : 'Connecting…'}</span>}
      </div>
      {!user ? (
        <div className="chat__list"><LoginPrompt>to join the conversation.</LoginPrompt></div>
      ) : (
        <>
          <div className="chat__list" ref={listRef} role="log" aria-live="polite" aria-label="Messages">
            {messages === null && [1, 2, 3].map((i) => <div key={i} className="msg"><Skeleton variant="circle" width={28} height={28} /><div><Skeleton width="30%" /><Skeleton width="80%" style={{ marginTop: 6 }} /></div></div>)}
            {messages?.length === 0 && <p className="text-sm muted">No messages yet. Say hello!</p>}
            {messages?.map((m) => (
              <div key={m.id} className={`msg ${m.user_id === user.id ? 'msg--mine' : ''}`}>
                <Avatar user={{ name: m.user_name, username: m.username, avatar_url: m.avatar_url, is_admin: m.is_admin }} size="sm" />
                <div>
                  <div className="msg__name">
                    {m.user_name}<span className="msg__time">{fmtTime(m.created_at)}</span>
                    {(m.user_id === user.id || user.is_admin) && (
                      <IconButton className="msg__del" size="sm" icon={Trash2} label="Delete message" tip={false} onClick={() => remove(m.id)} />
                    )}
                  </div>
                  <div className="msg__body">{m.body}</div>
                </div>
              </div>
            ))}
          </div>
          {error && <div style={{ padding: '0 12px' }}><Alert tone="warning">{error}</Alert></div>}
          {locked ? (
            <p className="chat__form text-sm muted">This chat is closed. You can still read the messages.</p>
          ) : (
            <form className="chat__form" onSubmit={send}>
              <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Write a message…" aria-label="Message" />
              <Button type="submit" variant="primary" icon={SendHorizontal} aria-label="Send message" disabled={!text.trim()} />
            </form>
          )}
        </>
      )}
    </section>
  )
}
