// Small shared helpers.

export function djb2(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0
  return h.toString(16).padStart(8, '0')
}

export function parseFrontmatter(md) {
  if (!md || !md.startsWith('---')) return null
  const end = md.indexOf('\n---', 3)
  if (end === -1) return null
  const block = md.slice(3, end).trim()
  const out = {}
  for (const line of block.split('\n')) {
    const m = line.match(/^([\w-]+):\s*(.+)$/)
    if (m) out[m[1]] = m[2].trim()
  }
  return out
}

export function parseJsonl(raw) {
  if (!raw) return []
  return raw.split('\n').filter(Boolean).map((l) => JSON.parse(l))
}

// Minimal line diff (LCS). Fine for the small scripted diffs we render.
export function lineDiff(oldText, newText) {
  const a = (oldText || '').split('\n')
  const b = (newText || '').split('\n')
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const rows = []
  let i = 0, j = 0
  while (i < m && j < n) {
    if (a[i] === b[j]) { rows.push({ t: 'ctx', line: a[i] }); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ t: 'del', line: a[i] }); i++ }
    else { rows.push({ t: 'add', line: b[j] }); j++ }
  }
  while (i < m) rows.push({ t: 'del', line: a[i++] })
  while (j < n) rows.push({ t: 'add', line: b[j++] })
  return rows
}

// Tiny markdown → React-safe HTML string (headings, bold, code, lists, hr).
export function mdToHtml(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const inline = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[(S-\d+)\]/g, '<span class="cite">[$1]</span>')
  const lines = (md || '').split('\n')
  const out = []
  let inList = false
  let inFm = false
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]
    if (idx === 0 && line.trim() === '---') { inFm = true; out.push('<div class="fm">'); continue }
    if (inFm) {
      if (line.trim() === '---') { inFm = false; out.push('</div>') }
      else out.push(`<div class="fm-line">${esc(line)}</div>`)
      continue
    }
    if (/^\s*-\s+/.test(line)) {
      if (!inList) { out.push('<ul>'); inList = true }
      out.push(`<li>${inline(line.replace(/^\s*-\s+/, ''))}</li>`)
      continue
    }
    if (inList) { out.push('</ul>'); inList = false }
    if (/^###\s/.test(line)) out.push(`<h4>${inline(line.slice(4))}</h4>`)
    else if (/^##\s/.test(line)) out.push(`<h3>${inline(line.slice(3))}</h3>`)
    else if (/^#\s/.test(line)) out.push(`<h2>${inline(line.slice(2))}</h2>`)
    else if (line.trim() === '') out.push('')
    else out.push(`<p>${inline(line)}</p>`)
  }
  if (inList) out.push('</ul>')
  return out.join('\n')
}

export function fmtTime(ts) {
  const d = typeof ts === 'number' ? new Date(ts) : new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function fmtDate(ts) {
  const d = typeof ts === 'number' ? new Date(ts) : new Date(ts)
  return d.toISOString().slice(0, 10)
}
