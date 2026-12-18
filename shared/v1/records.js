// Records: every game's scores, kept the same way and shown on the same page (added 2026-12-18).
//
// The user's rule: "always be recording scores for all games in the capacity that makes sense
// for that game." Each game decides what a score is (fewest moves, most bonus words, best time,
// bubbles popped...) and keeps it here, saved under "<gameId>:records":
//   { since: '2026-12-18', best: { key: { value, at, note } }, total: { key: number } }
// Same shape in every game, so GameHub could one day show all games' records together.
//
//   import { recordBook, recordsButton, showRecords } from '/shared/v1/records.js'
//   const records = recordBook('bubbles')
//   records.add('popped')                                  // a running total
//   if (records.best('moves-12', 31, { lower: true })) ... // true = a new best (or the first)
//   launchPage.append(recordsButton(() => showRecords({ frame, sections: [...] })))
//
// The page: Home top left closes it (frame.setPage('play') while it's open), the gear stays.
// Each section is one game or card: { title, high: { label, value, about }, rows: [[label, value]] }.
// Values are shown as given; null / undefined / 0 in high show '–'. Quiet Words (Preact) has the
// same page in its own code (src/ui/records.tsx); this is the plain-JS copy of that look.

import { gameStore } from './save.js'

const today = () => new Date().toISOString().slice(0, 10)

export function recordBook(gameId) {
  const store = gameStore(gameId)
  const read = () => {
    const r = store.get('records', null)
    return r && typeof r === 'object' ? { since: r.since || today(), best: r.best || {}, total: r.total || {} } : { since: today(), best: {}, total: {} }
  }
  const write = (r) => store.set('records', r)
  return {
    // A running total (levels finished, bubbles popped...).
    add(key, n = 1) {
      const r = read()
      r.total[key] = (r.total[key] || 0) + n
      write(r)
      return r.total[key]
    },
    // Raises a total to at least n: for counting what an older save already shows (levels done
    // before records existed). Never lowers it.
    atLeast(key, n) {
      const r = read()
      if (!(n > (r.total[key] || 0))) return
      r.total[key] = n
      write(r)
    },
    total: (key) => read().total[key] || 0,
    // Offers a score for a best. lower: true when smaller is better (moves, time). Returns true
    // when it's a new best, or the first one; the old best (if any) is in previous().
    best(key, value, { lower = false, note } = {}) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return false
      const r = read()
      const old = r.best[key]
      if (old && (lower ? value >= old.value : value <= old.value)) return false
      r.best[key] = { value, at: today(), ...(note !== undefined && { note }) }
      write(r)
      return true
    },
    bestOf: (key) => read().best[key]?.value ?? null,
    bestEntry: (key) => read().best[key] ?? null,
    // Every best whose key starts with prefix ("moves-"), as { key, value, at, note }.
    bestsStarting(prefix) {
      return Object.entries(read().best)
        .filter(([k]) => k.startsWith(prefix))
        .map(([key, b]) => ({ key, ...b }))
    },
    since: () => read().since,
    data: read,
  }
}

let cssAdded = false
const addCss = () => {
  if (cssAdded) return
  cssAdded = true
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./records.css', import.meta.url).href
  document.head.append(link)
}

// The "Records ›" button. Same place in every game: right under the launch page's title.
export function recordsButton(onClick, label = 'Records ›') {
  addCss()
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'hub-records-link'
  b.textContent = label
  b.addEventListener('click', () => onClick())
  return b
}

const el = (tag, className, text) => {
  const e = document.createElement(tag)
  if (className) e.className = className
  if (text !== undefined) e.textContent = String(text)
  return e
}

const shown = (v) => (v === null || v === undefined || v === '' ? '–' : v)

// Opens the Records page. frame = the game's gameFrame() result (for Home top left); afterClose
// runs once it's closed. Returns { close }.
export function showRecords({ frame, title = 'Records', sections = [], note, afterClose } = {}) {
  addCss()
  const page = el('main', 'hub-records')
  page.setAttribute('aria-label', title)
  const head = el('header', 'hub-records-head')
  head.append(el('h2', '', title))
  page.append(head)
  for (const s of sections) {
    const box = el('section', 'hub-records-box')
    if (s.title) box.append(el('h3', '', s.title))
    if (s.high) {
      const high = el('p', 'hub-records-high')
      const v = s.high.value
      high.append(el('span', '', s.high.label || 'High score'), el('strong', '', v === 0 ? '–' : shown(v)))
      if (s.high.about) high.append(el('small', '', s.high.about))
      box.append(high)
    }
    for (const [label, value] of s.rows || []) {
      const row = el('div', 'hub-records-row')
      row.append(el('span', '', label), el('strong', '', shown(value)))
      box.append(row)
    }
    if (s.note) box.append(el('p', 'hub-records-note', s.note))
    page.append(box)
  }
  if (note) page.append(el('p', 'hub-records-note', note))
  document.body.append(page)
  const scrolled = document.body.classList.contains('hub-scrolls')
  document.body.classList.add('hub-scrolls')
  frame?.setPage('play')
  if (frame?.help) frame.help.hidden = true // How to play belongs to playing, not here

  // Home (top left) closes the page instead of doing the game's own Home. Caught on the way
  // down (capture), so the game's own Home never hears this tap.
  const onTap = (e) => {
    if (frame?.home && frame.home.contains(e.target)) {
      e.stopPropagation()
      e.preventDefault()
      close()
    }
  }
  document.addEventListener('click', onTap, true)
  let open = true
  function close() {
    if (!open) return
    open = false
    document.removeEventListener('click', onTap, true)
    page.remove()
    if (!scrolled) document.body.classList.remove('hub-scrolls')
    frame?.setPage('launch')
    afterClose?.()
  }
  return { close, page }
}

// Small helpers games share for how values read.
export const clockText = (seconds) => {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return null
  const s = Math.round(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export const sinceText = (date) => {
  if (!date) return ''
  const d = new Date(`${date}T12:00`)
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}
