import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { getEcho } from '../lib/echo'
import { useToast } from '../lib/toast'

// Live notifications (movie night invites…) pushed over the WebSocket to the logged-in user.
// Nothing is stored: only users on the site at that moment see them.
export default function NotificationListener() {
  const { user } = useAuth()
  const toast = useToast()

  useEffect(() => {
    if (!user) return undefined
    const name = `user.${user.id}`
    const echo = getEcho()
    echo.private(name).listen('.notification', (n) => {
      toast(n.link ? <span>{n.message} · <Link to={n.link}>Open</Link></span> : n.message, 'info')
    })
    return () => echo.leave(name)
  }, [user?.id, toast])

  return null
}
