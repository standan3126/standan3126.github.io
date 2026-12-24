import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// The family code lives only in private/ (gitignored), never in the public repo.
const FAMILY_CODE = process.env.HUB_CODE ?? readFileSync(new URL('../private/family-code.txt', import.meta.url), 'utf8').trim()

// Waits until the offline helper is installed and in charge of the page.
async function readyOffline(page) {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
}

const cacheNames = (page) => page.evaluate(() => caches.keys())

test('launchpad lists the games and fits the screen', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'GameHub', exact: true })).toBeVisible()
  await expect(page.locator('.game')).toHaveCount(9)
  await expect(page.getByRole('link', { name: 'Play Melody Garden' })).toHaveAttribute('href', '/games/melody-garden/')
  await expect(page.getByRole('link', { name: 'Play Sort It' })).toHaveAttribute('href', '/sort-it/')
  await expect(page.getByRole('link', { name: 'Play Stitch by Stitch' })).toHaveAttribute('href', '/stitchbystitch/')
  await expect(page.getByRole('link', { name: 'Play Calm Bubbles' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Play Quiet Words' })).toHaveAttribute('href', '/quiet_words/')
  await expect(page.locator('.game-soon')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Play Arrowhead' })).toHaveAttribute('href', '/arrowhead/')
  await expect(page.getByRole('link', { name: 'Play Love To Color' })).toHaveAttribute('href', '/love-to-color/')
  await expect(page.getByRole('link', { name: 'Play Quiet Numbers' })).toHaveAttribute('href', '/quiet_numbers/')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('manifest makes one app covering the whole site', async ({ request }) => {
  const manifest = await (await request.get('/manifest.json')).json()
  expect(manifest).toMatchObject({ name: 'GameHub', scope: '/', start_url: '/', orientation: 'any', display: 'standalone' })
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true)
})

test('play, tap to start, pop a bubble, exit to the hub', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Play Calm Bubbles' }).click()
  await expect(page).toHaveURL(/\/games\/bubbles\/$/)
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await expect(page.locator('.hub-start')).toHaveCount(0)

  // Tap across the screen until a bubble pops.
  const before = Number(await page.locator('#popped').textContent())
  for (let i = 0; i < 40 && Number(await page.locator('#popped').textContent()) === before; i++) {
    const box = await page.locator('#pond').boundingBox()
    await page.mouse.click(box.width * ((i % 8) + 0.5) / 8, box.height * (Math.floor(i / 8) + 0.5) / 5)
  }
  expect(Number(await page.locator('#popped').textContent())).toBeGreaterThan(before)
  expect(await page.evaluate(() => localStorage.getItem('bubbles:progress'))).toContain('popped')

  await page.getByRole('button', { name: 'Exit to GameHub' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'GameHub', exact: true })).toBeVisible()
})

test('works offline after one visit, and Free up space keeps progress', async ({ page, context }) => {
  await readyOffline(page)
  await page.goto('/games/bubbles/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await page.evaluate(() => localStorage.setItem('bubbles:progress', JSON.stringify({ popped: 7 })))
  await expect.poll(async () => (await cacheNames(page)).sort()).toEqual(expect.arrayContaining(['game-bubbles', 'hub-shared']))

  await context.setOffline(true)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'GameHub', exact: true })).toBeVisible()
  await page.goto('/games/bubbles/')
  await expect(page.getByRole('button', { name: 'Tap to Start' })).toBeVisible()
  await expect(page.locator('#popped')).toHaveText('7')
  await context.setOffline(false)

  await page.goto('/')
  await expect(page.locator('.game').first()).toContainText('Saved for offline')
  await page.getByRole('button', { name: 'Free up space' }).click()
  await page.getByRole('button', { name: 'Free up space' }).last().click()
  await expect(page.locator('.game').first()).toContainText('Not saved for offline yet')
  expect(await cacheNames(page)).not.toContain('game-bubbles')
  expect(await page.evaluate(() => localStorage.getItem('bubbles:progress'))).toBe('{"popped":7}')
})

test('leaves addresses that are not GameHub games alone', async ({ page }) => {
  await readyOffline(page)
  await page.evaluate(() => fetch('/not-a-game/').catch(() => {}))
  const names = await cacheNames(page)
  expect(names.some((n) => n.includes('not-a-game'))).toBe(false)
  for (const name of names) {
    const urls = await page.evaluate(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url), name)
    expect(urls.some((u) => u.includes('/not-a-game/'))).toBe(false)
  }
})

test('never-played game offline shows a friendly page', async ({ page, context }) => {
  await readyOffline(page)
  await context.setOffline(true)
  await page.goto('/games/bubbles/')
  await expect(page.getByText("This game isn't saved for offline yet")).toBeVisible()
  await context.setOffline(false)
})

test('progress moves by transfer code and by hand', async ({ page }) => {
  await page.goto('/games/bubbles/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()

  // Setting progress by hand is hidden: 5 taps on the heading, then the family code.
  await expect(page.getByLabel('Bubbles popped')).toBeHidden()
  const heading = page.getByRole('heading', { name: 'Settings' })
  for (let i = 0; i < 5; i++) await heading.click()
  await page.getByLabel('Code').fill('0000')
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByLabel('Code')).toHaveAttribute('placeholder', 'Not quite. Try again')
  await expect(page.getByLabel('Bubbles popped')).toBeHidden()
  await page.getByLabel('Code').fill(FAMILY_CODE)
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByLabel('Bubbles popped')).toBeVisible()

  await page.getByLabel('Bubbles popped').fill('42')
  await page.getByRole('button', { name: 'Set', exact: true }).click()
  await expect(page.locator('#popped')).toHaveText('42')

  await page.getByText('Move your progress').click()
  await page.getByRole('button', { name: 'Get transfer code' }).click()
  const code = await page.locator('.hub-code').inputValue()
  expect(code).toMatch(/^GH1\.bubbles\./)

  // A fresh phone: clear everything, then paste the code.
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await expect(page.locator('#popped')).toHaveText('0')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByText('Move your progress').click()
  await page.getByRole('button', { name: 'Enter a code' }).click()
  await page.locator('.hub-code').fill(code.slice(0, -3))
  await page.getByRole('button', { name: 'Use this code' }).click()
  await expect(page.locator('.hub-message')).toContainText('missing')
  await page.locator('.hub-code').fill(code)
  await page.getByRole('button', { name: 'Use this code' }).click()
  await expect(page.locator('.hub-message')).toHaveText('Progress restored.')
  await expect(page.locator('#popped')).toHaveText('42')
})

test('sound starts after the tap with no errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/games/bubbles/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('slider', { name: 'Music' }).fill('0.6')
  await page.getByText('Nature sounds', { exact: true }).last().click()
  await page.getByRole('slider', { name: 'Rain' }).fill('0.5')
  await page.getByLabel('Music style').selectOption({ label: 'Celtic Harp' })
  await page.waitForTimeout(1500)
  expect(errors).toEqual([])
  const sound = await page.evaluate(() => ({ style: window.bubbles.sound.style?.id, music: window.bubbles.panel.settings.music }))
  expect(sound.style).toBe(sound.music)
})

test('calm bubbles uses the shared settings panel: order, night, credits, old settings', async ({ page }) => {
  await page.goto('/games/bubbles/')
  // A save from before the shared panel: music was an on/off switch.
  await page.evaluate(() => {
    localStorage.clear() // a real old save has only the old "settings"
    localStorage.setItem('bubbles:settings', JSON.stringify({ volumes: { notes: 0.4, nature: 0.6 }, music: true, nature: { rain: 0.45 } }))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  const settings = await page.evaluate(() => window.bubbles.panel.settings)
  expect(settings.volumes).toEqual({ notes: 0.4, nature: 0.6, music: 0.35 })
  expect(settings.music).toBe('quiet-words')
  expect(settings.nature).toEqual({ rain: 0.45 })

  // The toolbox frame: Hub top left, the drawn gear top right, the count clear of both.
  await expect(page.locator('.hub-corner', { hasText: 'Hub' })).toBeVisible()
  await expect(page.locator('.hub-corner', { hasText: 'Home' })).toBeHidden()
  const gear = await page.locator('.hub-gear').boundingBox()
  const count = await page.locator('.count').boundingBox()
  const hub = await page.locator('.hub-corner', { hasText: 'Hub' }).boundingBox()
  expect(count.x + count.width).toBeLessThan(gear.x)
  expect(count.x).toBeGreaterThan(hub.x + hub.width)
  expect(count.y).toBe(gear.y)

  await page.getByRole('button', { name: 'Settings' }).click()
  const sections = await page.locator('.hub-settings-section > h3:visible, .hub-fold summary').allTextContents()
  expect(sections).toEqual(['Light', 'Sound', 'Nature sounds', 'Move your progress', 'Credits'])
  await expect(page.getByText('Calm Bubbles was made for GameHub.')).toBeHidden()
  await page.locator('.hub-fold summary', { hasText: 'Credits' }).click()
  await expect(page.getByText('Calm Bubbles was made for GameHub.')).toBeVisible()

  await page.getByRole('radio', { name: 'Night' }).click()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night')
  const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.hub-settings')).backgroundColor)
  expect(bg).toBe('rgb(42, 24, 12)')
  await page.reload()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night')
})

test('calm bubbles v1: a full pond of sizes and colors, the big one pops into little ones, splashes, warm night', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/games/bubbles/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await page.waitForTimeout(1500)
  const pond = await page.evaluate(() => window.bubbles.pond.map((b) => ({ r: b.r, tint: b.tint })))
  expect(pond.length).toBeGreaterThanOrEqual(10) // 14-22 depending on the phone; a few may be floating off the top
  const sizes = await page.evaluate(() => Array.from({ length: 300 }, () => window.bubbles.pickSize()))
  expect(Math.min(...sizes)).toBeLessThan(18)
  expect(Math.max(...sizes)).toBeGreaterThan(50)
  expect(await page.evaluate(() => window.bubbles.look().tints.length)).toBe(10)
  expect(new Set(pond.map((b) => b.tint)).size).toBeGreaterThanOrEqual(3)

  // New bubbles also come in from the left and right of the bottom half.
  const spawns = await page.evaluate(() => {
    const { pond, addBubble } = window.bubbles
    const saved = pond.splice(0)
    for (let i = 0; i < 200; i++) addBubble()
    const out = pond.map((b) => ({ x: b.x, y: b.y, r: b.r, drift: b.drift }))
    pond.splice(0, pond.length, ...saved)
    return { list: out, w: innerWidth, h: innerHeight }
  })
  const left = spawns.list.filter((b) => b.x < 0)
  const right = spawns.list.filter((b) => b.x > spawns.w)
  expect(left.length).toBeGreaterThan(10)
  expect(right.length).toBeGreaterThan(10)
  for (const b of [...left, ...right]) expect(b.y).toBeGreaterThanOrEqual(spawns.h / 2 - 1)
  expect(left.every((b) => b.drift > 0) && right.every((b) => b.drift < 0)).toBe(true)

  // Size is pitch: bigger is lower, every step of size in between.
  const pitches = await page.evaluate(() => [70, 58, 44, 30, 20, 12].map(window.bubbles.pitchFor))
  for (let i = 1; i < pitches.length; i++) expect(pitches[i]).toBeGreaterThan(pitches[i - 1])

  // A big bubble lets go of little ones and every pop leaves a splash.
  const result = await page.evaluate(() => {
    const { pond, bubble, pop, drops } = window.bubbles
    pond.length = 0
    const big = bubble(150, 300, 60, 'cluster')
    big.drawX = 150
    pond.push(big)
    pop(0)
    return { little: pond.length, drops: drops.length, sizes: pond.map((b) => b.r) }
  })
  expect(result.little).toBeGreaterThanOrEqual(4)
  expect(Math.max(...result.sizes)).toBeLessThan(24)
  expect(result.drops).toBeGreaterThan(0)
  await expect(page.locator('#popped')).toHaveText('1')

  // A shimmery one pops too, with sparkles.
  await page.evaluate(() => {
    const { pond, bubble, pop } = window.bubbles
    const s = bubble(100, 200, 40, 'shimmer')
    s.drawX = 100
    pond.push(s)
    pop(pond.length - 1)
  })
  await expect(page.locator('#popped')).toHaveText('2')

  // Night: warm colors only, no blue.
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Night' }).click()
  const night = await page.evaluate(() => window.bubbles.look())
  for (const c of night.tints) {
    const n = parseInt(c.slice(1), 16)
    expect(n & 255).toBeLessThan((n >> 16) * 0.75) // blue well under red
  }
  expect(night.shimmer[1]).toBeLessThanOrEqual(60) // shimmer hues red to gold
  expect(errors).toEqual([])
})

test('melody garden plays a style, and the dials, players and pause work', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/games/melody-garden/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  const state = () =>
    page.evaluate(() => {
      const { sound } = window.melodyGarden
      return { style: sound.style?.id, playing: sound.composer?.playing, muted: [...sound.composer.muted], dials: { ...sound.composer.dials } }
    })
  await expect.poll(async () => (await state()).playing).toBe(true)
  await page.getByRole('radio', { name: /Japanese Garden/ }).click()
  expect((await state()).style).toBe('garden')
  await page.getByRole('button', { name: 'Bamboo flute' }).click()
  expect((await state()).muted).toContain('flute')
  await page.getByLabel('Speed').fill('0.9')
  expect((await state()).dials.speed).toBe(0.9)
  // Each style keeps its own settings.
  await page.getByRole('radio', { name: /Rainy Café/ }).click()
  expect((await state()).muted).toEqual([])
  await page.getByRole('radio', { name: /Japanese Garden/ }).click()
  expect((await state()).muted).toContain('flute')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect.poll(async () => (await state()).playing).toBe(false)
  await page.waitForTimeout(500)
  expect(errors).toEqual([])
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('every music style makes sound, without clipping', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone-size', 'checked once')
  await page.goto('/games/melody-garden/')
  const levels = await page.evaluate(async () => {
    const { Composer } = await import('/shared/v1/sound/composer.js')
    const { STYLES } = await import('/shared/v1/sound/styles.js')
    const { Zen } = await import('/shared/v1/sound/zen.js')
    const out = {}
    // Momahjong's Zen music, played through the same mixer.
    {
      const ctx = new OfflineAudioContext(1, 44100 * 8, 44100)
      const z = new Zen(ctx, ctx.destination)
      z.start()
      for (let t = 0; t < 8; t += 0.25) z.schedule(t, t + 1.5)
      const d = (await ctx.startRendering()).getChannelData(0)
      let sum = 0
      let peak = 0
      for (let i = 44100; i < d.length; i++) {
        sum += d[i] * d[i]
        peak = Math.max(peak, Math.abs(d[i]))
      }
      out.zen = { rms: 20 * Math.log10(Math.sqrt(sum / (d.length - 44100))), peak }
    }
    for (const style of STYLES) {
      const ctx = new OfflineAudioContext(1, 44100 * 8, 44100)
      const c = new Composer(ctx, ctx.destination)
      c.setStyle(style)
      c.setDials(style.dials)
      c.start()
      for (let t = 0; t < 8; t += 0.25) c.schedule(t, t + 1.5)
      const d = (await ctx.startRendering()).getChannelData(0)
      let sum = 0
      let peak = 0
      for (let i = 44100; i < d.length; i++) {
        sum += d[i] * d[i]
        peak = Math.max(peak, Math.abs(d[i]))
      }
      out[style.id] = { rms: 20 * Math.log10(Math.sqrt(sum / (d.length - 44100))), peak }
    }
    return out
  })
  for (const [id, { rms, peak }] of Object.entries(levels)) {
    expect(rms, id).toBeGreaterThan(-30)
    expect(peak, id).toBeLessThan(1)
  }
})

test('melody garden saves a song, and its code brings it back', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/games/melody-garden/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  await page.getByRole('radio', { name: /Celtic Harp/ }).click()
  await page.getByLabel('Mood').fill('0.8')
  await page.getByRole('button', { name: 'Bodhrán' }).click()
  await page.getByLabel('Song name').fill('Misty Morning')
  await page.getByRole('button', { name: 'Save song' }).click()
  await expect(page.locator('.song-open', { hasText: 'Misty Morning' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Copy code' }).click()
  const code = await page.locator('#codeBox').inputValue()
  expect(code).toMatch(/^GH1\.melody-garden\./)
  // Delete it, then bring it back from the code.
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Delete Misty Morning' }).click()
  await expect(page.locator('.song-card')).toHaveCount(0)
  await page.getByRole('button', { name: 'Paste a song code' }).click()
  await page.locator('#codeBox').fill(code)
  await page.getByRole('button', { name: 'Add this song' }).click()
  await expect(page.locator('.song-open', { hasText: 'Misty Morning' })).toHaveAttribute('aria-pressed', 'true')
  const now = await page.evaluate(() => {
    const { sound } = window.melodyGarden
    return { style: sound.style.id, mood: sound.composer.dials.mood, muted: [...sound.composer.muted] }
  })
  expect(now).toEqual({ style: 'celtic', mood: 0.8, muted: ['bodhran'] })
  expect(errors).toEqual([])
})

test('GameHub settings are every game’s starting point; the game has the final say; Reset goes back', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  const panel = page.locator('dialog.hub-settings')
  const mine = (game) => page.evaluate((game) => JSON.parse(localStorage.getItem(`${game}:my-settings`)), game)

  // GameHub's panel: shared settings only, no progress, no Reset. Night shows on the start page.
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(panel.locator('h2')).toHaveText('GameHub settings')
  await expect(panel.getByText('Move your progress')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Reset to GameHub settings' })).toHaveCount(0)
  await panel.getByRole('radio', { name: 'Night' }).click()
  await panel.getByLabel('Music style').selectOption({ label: 'Celtic Harp' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  expect(await mine('hub')).toEqual({ light: 'night', music: 'celtic' })

  // A game follows it; its own defaults stay where GameHub changed nothing.
  await page.goto('/games/bubbles/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  let s = await page.evaluate(() => window.bubbles.panel.settings)
  expect(s).toMatchObject({ light: 'night', music: 'celtic', nature: { creek: 0.5, birds: 0.35 }, volumes: { notes: 0.8 } })

  // Changed in the game: wins for this game only, and only that one setting is kept.
  await page.getByRole('button', { name: 'Settings' }).click()
  await panel.getByRole('radio', { name: 'Day' }).click()
  expect(await mine('bubbles')).toEqual({ light: 'day' })

  // GameHub changes later: untouched settings follow, the game's own choice stays.
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await panel.getByLabel('Music style').selectOption({ label: 'Japanese Garden' })
  await page.goto('/games/bubbles/')
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  s = await page.evaluate(() => window.bubbles.panel.settings)
  expect(s).toMatchObject({ light: 'day', music: 'garden' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day')

  // Reset (two taps): back on GameHub's settings, the controls show it, progress untouched.
  await page.evaluate(() => localStorage.setItem('bubbles:progress', JSON.stringify({ popped: 9 })))
  await page.getByRole('button', { name: 'Settings' }).click()
  await panel.getByRole('button', { name: 'Reset to GameHub settings' }).click()
  expect(await mine('bubbles')).toEqual({ light: 'day' }) // one tap does nothing
  await panel.getByRole('button', { name: 'Tap again to reset' }).click()
  await expect(panel.locator('.hub-message')).toHaveText('Back to GameHub’s settings.')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(panel.getByRole('radio', { name: 'Night' })).toHaveAttribute('aria-checked', 'true')
  expect(await mine('bubbles')).toEqual({})
  expect(await page.evaluate(() => localStorage.getItem('bubbles:progress'))).toBe('{"popped":9}')
})

test('melody garden sits in the frame: the shared panel sets only how loud and Light; old saves carry over', async ({ page }) => {
  await page.goto('/games/melody-garden/')
  // A save from before 2026-10-28: the garden and its volume under "settings".
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('melody-garden:settings', JSON.stringify({ style: 'celtic', styles: {}, nature: { rain: 0.35 }, volume: 0.4, playing: true, song: null, songs: [{ id: 'song-1', name: 'Mine', from: 'garden', dials: {}, off: [], nature: {} }] }))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Tap to Start' }).click()
  const saved = (key) => page.evaluate((key) => JSON.parse(localStorage.getItem(`melody-garden:${key}`)), key)
  expect(await saved('garden')).toMatchObject({ style: 'celtic', songs: [{ name: 'Mine' }] })
  expect((await saved('garden')).volume).toBeUndefined()
  expect(await saved('my-settings')).toEqual({ volumes: { music: 0.4 } })
  await expect(page.locator('#volume')).toHaveCount(0)

  // The frame: Hub and the gear; the panel leaves the music style and nature mix to the page.
  await expect(page.getByRole('button', { name: 'Exit to GameHub' })).toBeVisible()
  await page.locator('.hub-gear').click()
  const panel = page.locator('dialog.hub-settings')
  await expect(panel.getByRole('slider', { name: 'Music' })).toHaveValue('0.4')
  await expect(panel.getByLabel('Music style')).toHaveCount(0)
  await expect(panel.getByRole('slider', { name: 'Game sounds' })).toHaveCount(0)
  await expect(panel.locator('.hub-fold summary')).toHaveText(['Move your progress', 'Credits'])
  await panel.getByRole('slider', { name: 'Music' }).fill('0')
  await expect(page.locator('#nowLabel')).toHaveText('Music is turned down in Settings')
  expect(await page.evaluate(() => window.melodyGarden.sound.style?.id)).toBe('celtic') // the page's style stays
  await panel.getByRole('radio', { name: 'Night' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  const tint = await page.locator('.style-card').first().evaluate((el) => getComputedStyle(el).getPropertyValue('--tint').trim())
  expect(tint).toBe('#c98f5a') // warm, never blue, at night
})
