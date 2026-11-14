// GameHub scenery: painted places drawn in code (no picture files), each with a day and a night
// painting, and fireflies drifting at night. First made for Sort It's Untangle (2026-11-13).
// Night paintings have no blue at all (warm ambers), like Quiet Words' nights, so they need no
// night filter.
//
//   import { PLACES, sceneSVG, mountScene } from '/shared/v1/scenery.js'
//   mountScene(element, { place: 'Orchard', seed: 3, night: false })
//
// Needs `/shared/v1/scenery.css` for the fireflies. Paintings are 400 × 800 and cover their
// box with the bottom kept in view (the ground stays put on tall and short phones).

const W = 400
const H = 800

export function rng(seed) {
  let a = (seed * 2654435761 + 977) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- colours ----------
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, f) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * f))
// Night version of a day colour: same lightness, warm amber, no blue.
const nightOf = (c) => {
  const [r, g, b] = hex(c)
  const y = (0.3 * r + 0.55 * g + 0.15 * b) / 255
  return toHex([255 * y * 0.4, 255 * y * 0.19, 0])
}
const LAMP = '#ffb000' // lit windows and fireflies at night

// ---------- shapes ----------
function ridge(r, baseY, amp, jagged = false) {
  const waves = [1, 2.3, 5.1].map((f, i) => ({ f, phase: r() * Math.PI * 2, amp: amp / (i + 1) }))
  return surface((x) => {
    let y = 0
    for (const w of waves) {
      const s = Math.sin((x / W) * Math.PI * w.f + w.phase)
      y += (jagged ? 1 - Math.abs(s) * 2 : s) * w.amp
    }
    return baseY - y
  })
}
function surface(fy) {
  const tops = []
  for (let x = 0; x <= W; x += 8) tops.push([x, fy(x)])
  const d = `M0,${H} ` + tops.map(([x, y]) => `L${x},${y.toFixed(1)}`).join(' ') + ` L${W},${H} Z`
  return { d, tops, at: (x) => fy(x) }
}
const f1 = (n) => n.toFixed(1)

// ---------- the places ----------
// Each: day palette + painter(paint) where paint = { p, r, night, add, layer, col }.
// col(c) gives the colour to use (its night version at night).
const PLACE_LIST = {
  Orchard: {
    sky: ['#cfe3ea', '#f6efd9'], sun: '#fff4d6',
    paint({ r, add, layer, col, night }) {
      layer('#b9cdb0', 470, 30)
      const mid = layer('#9dbb8f', 560, 28)
      const near = layer('#83a873', 680, 20)
      // Rows of round apple trees, smaller further away.
      for (const [g, y0, size, n] of [[mid, 0, 15, 11], [near, 0, 26, 7]]) {
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * W + (r() - 0.5) * 14
          const y = g.at(x)
          add(`<rect x="${f1(x - size * 0.09)}" y="${f1(y - size * 0.9)}" width="${f1(size * 0.18)}" height="${f1(size * 0.9)}" fill="${col('#7a5a3c')}"/>`)
          add(`<circle cx="${f1(x)}" cy="${f1(y - size * 1.25)}" r="${f1(size * 0.75)}" fill="${col('#6f9a5a')}"/>`)
          for (let k = 0; k < 5; k++) {
            const a = r() * Math.PI * 2
            const d = r() * size * 0.6
            add(`<circle cx="${f1(x + Math.cos(a) * d)}" cy="${f1(y - size * 1.25 + Math.sin(a) * d)}" r="${f1(size * 0.09 + 1)}" fill="${night ? col('#d24a3a') : '#d24a3a'}" opacity="${night ? 0.6 : 1}"/>`)
          }
        }
      }
    },
  },
  'Lavender Rows': {
    sky: ['#d9d6ea', '#f7ead8'], sun: '#fff1da',
    paint({ r, add, layer, col, night }) {
      layer('#c4c3d6', 455, 25)
      const field = layer('#9d8fc0', 505, 6)
      // Rows sweeping toward the horizon.
      for (let i = -9; i <= 9; i++) {
        const xb = W / 2 + i * 48
        add(`<path d="M${f1(W / 2 + i * 5)},${f1(field.at(W / 2) + 2)} L${f1(xb - 14)},${H} L${f1(xb + 14)},${H} Z" fill="${col('#7f6aa8')}"/>`)
      }
      // A farmhouse on the rise.
      const hx = 70 + r() * 220
      const hy = field.at(hx) + 2
      add(`<rect x="${f1(hx)}" y="${f1(hy - 26)}" width="36" height="26" fill="${col('#efe4cf')}"/>`)
      add(`<path d="M${f1(hx - 4)},${f1(hy - 26)} L${f1(hx + 18)},${f1(hy - 42)} L${f1(hx + 40)},${f1(hy - 26)} Z" fill="${col('#b2634a')}"/>`)
      add(`<rect x="${f1(hx + 8)}" y="${f1(hy - 18)}" width="7" height="7" fill="${night ? LAMP : col('#7a6a5a')}"/>`)
    },
  },
  'Rice Terraces': {
    sky: ['#d3e6e4', '#f3f0dc'], sun: '#fff8e2',
    paint({ r, add, col }) {
      // Curved steps down the hillside, each with a strip of shining water.
      for (let i = 0; i < 9; i++) {
        const y = 430 + i * 44
        const g = ridge(r, y, 16 + i * 2)
        const shade = mix('#b9d39a', '#6f9a4e', i / 8)
        add(`<path d="${g.d}" fill="${col(shade)}"/>`)
        add(`<path d="M0,${f1(g.at(0) + 6)} ${g.tops.map(([x]) => `L${x},${f1(g.at(x) + 6)}`).join(' ')}" stroke="${col('#e8f2e6')}" stroke-width="2" fill="none" opacity="0.6"/>`)
      }
    },
  },
  Vineyard: {
    sky: ['#d8e4ee', '#f8ead2'], sun: '#fff0d0',
    paint({ r, add, layer, col }) {
      layer('#c8c6b0', 450, 35)
      const hill = layer('#b7b47e', 540, 45)
      // Vine rows following the hill, then a few tall dark cypresses.
      for (let i = 1; i < 12; i++) {
        const dy = i * i * 2.4
        add(`<path d="M0,${f1(hill.at(0) + dy)} ${hill.tops.map(([x]) => `L${x},${f1(hill.at(x) + dy)}`).join(' ')}" stroke="${col('#7f8a4a')}" stroke-width="${f1(1 + i * 0.5)}" fill="none"/>`)
      }
      for (let i = 0; i < 4; i++) {
        const x = 30 + r() * 340
        const y = hill.at(x) + 4
        const h = 50 + r() * 30
        add(`<path d="M${f1(x)},${f1(y - h)} Q${f1(x + 10)},${f1(y - h * 0.5)} ${f1(x + 5)},${f1(y)} L${f1(x - 5)},${f1(y)} Q${f1(x - 10)},${f1(y - h * 0.5)} ${f1(x)},${f1(y - h)} Z" fill="${col('#4f6a45')}"/>`)
      }
    },
  },
  'Autumn Lake': {
    sky: ['#d6e2e8', '#f7e7d2'], sun: '#ffeccc',
    paint({ r, add, layer, col }) {
      const far = layer('#c79a6c', 470, 30)
      // Round autumn trees along the far shore.
      for (let i = 0; i < 22; i++) {
        const x = r() * W
        const s = 10 + r() * 12
        add(`<circle cx="${f1(x)}" cy="${f1(far.at(x) - s * 0.4)}" r="${f1(s)}" fill="${col(['#d4683a', '#e39a3c', '#c2452f', '#d8b04a'][i % 4])}"/>`)
      }
      add(`<rect x="0" y="490" width="${W}" height="${H - 490}" fill="${col('#a9c2c8')}"/>`)
      for (let i = 0; i < 10; i++) {
        const y = 505 + i * 18 + r() * 6
        add(`<path d="M${f1(r() * 200)},${f1(y)} q50,-4 100,0 t100,0" stroke="${col('#e7eef0')}" stroke-width="1.3" fill="none" opacity="${0.3 + i * 0.03}"/>`)
      }
      layer('#8d7a52', 720, 18)
    },
  },
  'Bamboo Grove': {
    sky: ['#dfe9dc', '#f2f1e3'], sun: '#fbf7e6',
    paint({ r, add, layer, col }) {
      layer('#c9d8c0', 520, 20)
      // Three depths of tall stalks, paler further back (misty).
      for (const [shade, count, w, joint] of [['#b6cca8', 14, 5, 34], ['#8fb07c', 10, 7, 42], ['#5e8a4f', 7, 10, 52]]) {
        for (let i = 0; i < count; i++) {
          const x = r() * W
          const top = r() * 120
          add(`<rect x="${f1(x)}" y="${f1(top)}" width="${w}" height="${f1(H - top)}" fill="${col(shade)}"/>`)
          for (let y = top + joint; y < H; y += joint) add(`<rect x="${f1(x - 1)}" y="${f1(y)}" width="${w + 2}" height="2" fill="${col(mix(shade, '#2f4a2a', 0.3))}"/>`)
          for (let k = 0; k < 3; k++) {
            const ly = top + 40 + r() * 400
            const dir = r() < 0.5 ? -1 : 1
            add(`<path d="M${f1(x + w / 2)},${f1(ly)} q${dir * 14},-6 ${dir * 30},2 q${-dir * 14},2 ${-dir * 30},-2 Z" fill="${col(shade)}"/>`)
          }
        }
      }
      layer('#6f8f55', 760, 10)
    },
  },
  'Tulip Farm': {
    sky: ['#cfe0ee', '#f6eedd'], sun: '#fff5de',
    paint({ r, add, layer, col, night }) {
      const far = layer('#b6c9a4', 470, 12)
      // A windmill on the horizon.
      const mx = 260 + r() * 80
      const my = far.at(mx)
      add(`<path d="M${f1(mx - 12)},${f1(my)} L${f1(mx - 7)},${f1(my - 60)} L${f1(mx + 7)},${f1(my - 60)} L${f1(mx + 12)},${f1(my)} Z" fill="${col('#8a6a52')}"/>`)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.4
        add(`<path d="M${f1(mx)},${f1(my - 60)} L${f1(mx + Math.cos(a) * 40)},${f1(my - 60 + Math.sin(a) * 40)}" stroke="${col('#a07e5c')}" stroke-width="6"/>`)
      }
      add(`<rect x="${f1(mx - 3)}" y="${f1(my - 22)}" width="6" height="8" fill="${night ? LAMP : col('#5a4a3a')}"/>`)
      // Stripes of tulips widening toward us.
      const colors = ['#e2483f', '#f2c14e', '#e86aa6', '#f08a3c', '#f4d7e6', '#b04a9e']
      let y = 490
      for (let i = 0; y < H; i++) {
        const h = 10 + i * 6
        add(`<rect x="0" y="${f1(y)}" width="${W}" height="${f1(h)}" fill="${col(colors[i % colors.length])}"/>`)
        add(`<rect x="0" y="${f1(y + h)}" width="${W}" height="${f1(4 + i * 2)}" fill="${col('#6f9a50')}"/>`)
        y += h + 4 + i * 2
      }
    },
  },
  'Snowy Cabin': {
    sky: ['#dce6ef', '#f4f0ea'], sun: '#fffaf0',
    paint({ r, add, layer, col, night }) {
      layer('#dfe5ea', 440, 60, true)
      const mid = layer('#eef1f3', 540, 30)
      const near = layer('#f7f8f8', 690, 18)
      for (const [g, n, size] of [[mid, 12, 26], [near, 6, 44]]) {
        for (let i = 0; i < n; i++) {
          if (r() < 0.35) continue
          const x = r() * W
          const y = g.at(x) + 4
          add(`<path d="M${f1(x)},${f1(y - size)} L${f1(x - size * 0.34)},${f1(y)} L${f1(x + size * 0.34)},${f1(y)} Z" fill="${col('#4f6a5a')}"/>`)
          add(`<path d="M${f1(x)},${f1(y - size)} L${f1(x - size * 0.14)},${f1(y - size * 0.6)} L${f1(x + size * 0.14)},${f1(y - size * 0.6)} Z" fill="${col('#ffffff')}"/>`)
        }
      }
      const cx = 90 + r() * 200
      const cy = mid.at(cx) + 6
      add(`<rect x="${f1(cx)}" y="${f1(cy - 28)}" width="46" height="28" fill="${col('#8a5a3a')}"/>`)
      add(`<path d="M${f1(cx - 6)},${f1(cy - 28)} L${f1(cx + 23)},${f1(cy - 46)} L${f1(cx + 52)},${f1(cy - 28)} Z" fill="${col('#ffffff')}"/>`)
      add(`<rect x="${f1(cx + 10)}" y="${f1(cy - 20)}" width="9" height="9" fill="${night ? LAMP : col('#f2d9a0')}"/>`)
      add(`<rect x="${f1(cx + 28)}" y="${f1(cy - 20)}" width="9" height="9" fill="${night ? LAMP : col('#f2d9a0')}"/>`)
    },
  },
  'Sunflower Field': {
    sky: ['#cfe2ee', '#f9ecd0'], sun: '#fff1cc',
    paint({ r, add, layer, col }) {
      const far = layer('#b9c79a', 470, 15)
      // A red barn on the horizon.
      const bx = 40 + r() * 260
      const by = far.at(bx) + 2
      add(`<rect x="${f1(bx)}" y="${f1(by - 30)}" width="44" height="30" fill="${col('#b5463a')}"/>`)
      add(`<path d="M${f1(bx - 4)},${f1(by - 30)} L${f1(bx + 22)},${f1(by - 46)} L${f1(bx + 48)},${f1(by - 30)} Z" fill="${col('#8a3a30')}"/>`)
      layer('#8fae5e', 540, 12)
      // Sunflowers, bigger and lower as they come closer.
      for (let row = 0; row < 5; row++) {
        const y0 = 540 + row * 55
        const s = 5 + row * 4
        for (let x = -10 + r() * 20; x < W + 20; x += s * 3.2) {
          const y = y0 + (r() - 0.5) * 12
          add(`<rect x="${f1(x - 1)}" y="${f1(y)}" width="2" height="${f1(s * 4)}" fill="${col('#5f8a3a')}"/>`)
          add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 1.15)}" fill="${col('#f4c430')}"/>`)
          add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 0.5)}" fill="${col('#6b4a2a')}"/>`)
        }
      }
    },
  },
  'Waterfall Gorge': {
    sky: ['#d4e4e6', '#f1efe0'], sun: '#fbf7e4',
    paint({ r, add, col }) {
      // Two cliffs with the falls between, mist at the bottom, a pool in front.
      const gap = 150 + r() * 80
      add(`<path d="M0,300 L${f1(gap - 40)},330 L${f1(gap - 20)},${H} L0,${H} Z" fill="${col('#a39280')}"/>`)
      add(`<path d="M${W},280 L${f1(gap + 50)},320 L${f1(gap + 30)},${H} L${W},${H} Z" fill="${col('#958572')}"/>`)
      add(`<rect x="${f1(gap - 30)}" y="325" width="70" height="${H - 325}" fill="${col('#e4eef0')}"/>`)
      for (let i = 0; i < 9; i++) {
        const x = gap - 26 + i * 8
        add(`<path d="M${f1(x)},330 L${f1(x + (r() - 0.5) * 4)},620" stroke="${col('#c6d8dc')}" stroke-width="2" opacity="0.7"/>`)
      }
      for (let i = 0; i < 6; i++) add(`<circle cx="${f1(gap + (r() - 0.5) * 140)}" cy="${f1(610 + r() * 30)}" r="${f1(30 + r() * 30)}" fill="${col('#f4f7f6')}" opacity="0.55"/>`)
      add(`<rect x="0" y="650" width="${W}" height="${H - 650}" fill="${col('#9cbcc0')}"/>`)
      for (let i = 0; i < 6; i++) add(`<path d="M${f1(r() * 250)},${f1(670 + i * 20)} q40,-4 80,0 t80,0" stroke="${col('#e9f1f2')}" stroke-width="1.2" fill="none" opacity="0.4"/>`)
      // Ferns on the cliff tops.
      for (let i = 0; i < 14; i++) {
        const left = i % 2 === 0
        const x = left ? r() * (gap - 50) : gap + 60 + r() * (W - gap - 60)
        const y = left ? 300 + (x / (gap - 40)) * 30 : 280 + ((W - x) / (W - gap - 50)) * 40
        add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(8 + r() * 10)}" fill="${col('#6e9460')}"/>`)
      }
    },
  },
}

export const PLACES = Object.keys(PLACE_LIST)

/** A place's painting as an SVG string. */
export function sceneSVG({ place, seed = 1, night = false }) {
  const def = PLACE_LIST[place] ?? PLACE_LIST[PLACES[0]]
  const r = rng(seed)
  const col = (c) => (night ? nightOf(c) : c)
  const parts = []
  const add = (s) => parts.push(s)
  const layer = (c, baseY, amp, jagged) => {
    const g = ridge(r, baseY, amp, jagged)
    add(`<path d="${g.d}" fill="${col(c)}"/>`)
    return g
  }
  const sky = night ? ['#070300', '#2a1300'] : def.sky
  if (night) {
    for (let i = 0; i < 60; i++) add(`<circle cx="${f1(r() * W)}" cy="${f1(r() * H * 0.45)}" r="${f1(r() * 1.2 + 0.3)}" fill="#c87a00" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`)
    add(`<circle cx="${f1(60 + r() * 280)}" cy="${f1(110 + r() * 90)}" r="24" fill="#d89000" opacity="0.85"/>`)
  } else add(`<circle cx="${f1(60 + r() * 280)}" cy="${f1(330 + r() * 60)}" r="38" fill="${def.sun}" opacity="0.9"/>`)
  def.paint({ r, add, layer, col, night })
  const id = `sky-${place.replace(/\W/g, '')}-${seed}-${night ? 'n' : 'd'}`
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="0.6" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id})"/>${parts.join('')}</svg>`
}

/** Fireflies: amber points that wander and slowly glow and fade (as in Quiet Words). */
function fireflies(seed) {
  const r = rng(seed + 31)
  const vw = (n) => `${n.toFixed(1)}vw`
  const vh = (n) => `${n.toFixed(1)}vh`
  const s = (n) => `${n.toFixed(1)}s`
  let out = ''
  for (let i = 0; i < 16; i++) {
    const vars = {
      '--x0': vw(r() * 100), '--y0': vh(20 + r() * 75),
      '--x1': vw(r() * 100), '--y1': vh(20 + r() * 75),
      '--x2': vw(r() * 100), '--y2': vh(20 + r() * 75),
      '--travel': s(45 + r() * 35), '--glow': s(3 + r() * 4),
      '--delay': s(-r() * 80), '--glow-delay': s(-r() * 7),
    }
    out += `<div class="scene-firefly" style="${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}"><div></div></div>`
  }
  return out
}

/** Paint a place into an element (replacing what's there), with fireflies at night. */
export function mountScene(el, { place, seed = 1, night = false }) {
  el.classList.add('hub-scene')
  el.innerHTML = sceneSVG({ place, seed, night }) + (night ? `<div class="scene-life">${fireflies(seed)}</div>` : '')
}

/** Which place to show for a level: a shuffled order, changing every `every` levels. */
export function placeForLevel(level, every = 10, seed = 7) {
  const block = Math.floor((level - 1) / every)
  const round = Math.floor(block / PLACES.length)
  const order = PLACES.slice()
  const r = rng(seed + round * 101)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return { place: order[block % PLACES.length], seed: block + 1 }
}
