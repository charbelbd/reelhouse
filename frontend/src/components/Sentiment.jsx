import { Minus, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Badge } from './system'

const MAP = {
  positive: { tone: 'success', icon: ThumbsUp, label: 'Positive' },
  neutral: { tone: undefined, icon: Minus, label: 'Mixed' },
  negative: { tone: 'danger', icon: ThumbsDown, label: 'Negative' },
}

export default function SentimentBadge({ value, prefix = '' }) {
  const s = MAP[value]
  if (!s) return null
  return <Badge tone={s.tone} icon={s.icon}>{prefix}{s.label}</Badge>
}
