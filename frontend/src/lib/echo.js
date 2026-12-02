import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { chatApi, getToken } from './api'

let echo = null
let echoToken = null

export function getEcho() {
  const token = getToken()
  if (echo && echoToken === token) return echo
  if (echo) echo.disconnect()

  const secure = window.location.protocol === 'https:'
  const port = Number(window.location.port) || (secure ? 443 : 80)

  echo = new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: import.meta.env.VITE_REVERB_APP_KEY || 'reelhouse-key',
    wsHost: window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: secure,
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        chatApi.post('/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
          .then((res) => callback(null, res.data))
          .catch((err) => callback(err, null))
      },
    }),
  })
  echoToken = token
  return echo
}
