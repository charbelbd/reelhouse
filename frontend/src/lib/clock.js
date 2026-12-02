import { api } from './api'

let offset = 0
let synced = null

export function syncClock() {
  if (!synced) {
    synced = (async () => {
      const samples = []
      for (let i = 0; i < 3; i++) {
        const t0 = Date.now()
        const { data } = await api.get('/time')
        const t1 = Date.now()
        samples.push({ rtt: t1 - t0, offset: data.timestamp_ms - (t0 + t1) / 2 })
      }
      samples.sort((a, b) => a.rtt - b.rtt)
      offset = samples[0].offset
      return offset
    })().catch(() => { synced = null; return 0 })
  }
  return synced
}

export const serverNow = () => Date.now() + offset
