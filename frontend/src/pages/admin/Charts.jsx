import { useState } from 'react'

function niceMax(v) {
  if (v <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(v))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow * 4 >= v) * pow
  return step * 4
}

export function ColumnChart({ data, label, unit = '' }) {
  const [tip, setTip] = useState(null)
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)))
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0]
  return (
    <figure className="chart" style={{ margin: 0 }}>
      <div className="colchart" aria-hidden="true">
        <div className="colchart__axis">{ticks.map((t) => <span key={t}>{Math.round(t)}</span>)}</div>
        <div className="colchart__plot" onMouseLeave={() => setTip(null)}>
          {data.map((d, i) => (
            <button
              key={d.full}
              type="button"
              tabIndex={-1}
              className={`colchart__col ${i === data.length - 1 ? 'colchart__col--today' : ''}`}
              onMouseEnter={(e) => setTip({ d, x: e.currentTarget.offsetLeft + e.currentTarget.offsetWidth / 2, y: e.currentTarget.offsetHeight * (1 - d.value / max) })}
            >
              <span className="colchart__bar" style={{ height: `calc((100% - 0px) * ${d.value / max})` }} />
              {(i % 2 === 1 || data.length <= 8) && <span className="colchart__x">{d.label}</span>}
            </button>
          ))}
          {tip && <div className="chart-tip" style={{ left: tip.x, top: tip.y }}>{tip.d.full}: <strong>{tip.d.value}{unit}</strong></div>}
        </div>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th>Day</th><th>Value</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.full}><td>{d.full}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

export function HBars({ rows, value, label, max: fixedMax, format = (v) => v, color }) {
  const max = fixedMax || Math.max(1, ...rows.map(value))
  if (!rows.length) return <p className="text-sm muted">No data yet.</p>
  return (
    <div className="hbars">
      {rows.map((r, i) => (
        <div key={i} className="hbar">
          <span className="hbar__name">{label(r)}</span>
          <div className="hbar__track" aria-hidden><div className="hbar__fill" style={{ width: `${(value(r) / max) * 100}%`, background: color }} /></div>
          <span className="hbar__value">{format(value(r))}</span>
        </div>
      ))}
    </div>
  )
}

export function SentimentBar({ counts }) {
  const parts = [
    ['positive', 'Positive', 'var(--sent-pos)'],
    ['neutral', 'Mixed', 'var(--sent-neu)'],
    ['negative', 'Negative', 'var(--sent-neg)'],
  ]
  const total = parts.reduce((a, [k]) => a + (counts[k] || 0), 0)
  if (!total) return <p className="text-sm muted">No reviews analysed yet.</p>
  return (
    <div>
      <div className="stackbar" role="img" aria-label={parts.map(([k, l]) => `${l}: ${counts[k] || 0}`).join(', ')}>
        {parts.filter(([k]) => counts[k]).map(([k, l, c]) => <span key={k} style={{ width: `${(counts[k] / total) * 100}%`, background: c }} data-tip={`${l}: ${counts[k]}`} />)}
      </div>
      <div className="legend">
        {parts.map(([k, l, c]) => (
          <span key={k} className="legend__item"><span className="legend__swatch" style={{ background: c }} />{l} <strong>{counts[k] || 0}</strong> <span className="subtle">({Math.round(((counts[k] || 0) / total) * 100)}%)</span></span>
        ))}
      </div>
    </div>
  )
}
