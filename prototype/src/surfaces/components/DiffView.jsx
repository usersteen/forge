import React from 'react'
import { lineDiff } from '../../util.js'

export default function DiffView({ oldText, newText }) {
  const rows = lineDiff(oldText, newText)
  return (
    <div className="diff">
      {rows.map((r, i) => (
        <div key={i} className={`diff-line ${r.t}`}>
          <span className="diff-sign">{r.t === 'add' ? '+' : r.t === 'del' ? '−' : ' '}</span>
          {r.line || ' '}
        </div>
      ))}
    </div>
  )
}
