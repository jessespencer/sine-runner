const {
  box,
  line,
  disc,
  star,
  sky,
  roof,
  hero,
  bot,
  boss,
  speaker,
  railing,
  mast,
  wire,
  note,
  tape,
  text,
  ink,
  pale,
  gold,
  rose,
  cyan,
} = art
const $ = (s) => document.querySelector(s)
const canvas = $('#game'),
  menu = $('#menu'),
  dialog = $('dialog'),
  panel = $('#panel'),
  touch = $('#touch')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const coarse = matchMedia('(pointer:coarse)')
const read = (k) => {
  try {
    return localStorage.getItem('sine-' + k)
  } catch {
    return null
  }
}
function save(k, v) {
  try {
    localStorage.setItem('sine-' + k, v)
  } catch {}
}
let muted = read('mute') === 'true',
  muteBeforeJam = null,
  mode = 'title',
  W,
  H,
  ground,
  cam = 0,
  t = 0,
  clock = 0,
  shake = 0,
  freeze = 0
let zone = 0,
  p,
  level,
  beast,
  unlocked = 0,
  count = 0,
  safe,
  toast = null,
  shots = [],
  orbs = [],
  sparks = [],
  echoes = []
const held = new Set(),
  pressed = new Set(),
  keys = new Map()
let returnMode
const world = ['Sunset FM', 'Echo Heights', 'Midnight Tower']
const powers = [
  { name: 'Drum kit', move: 'Pulse shot', tip: 'Hold X to fire', color: rose },
  { name: 'Bass line', move: 'Double jump', tip: 'Jump again in the air', color: gold },
  { name: 'Arpeggio', move: 'Air dash', tip: 'Press C to dash in midair', color: cyan },
  { name: 'Lead synth', move: 'Triple shot', tip: 'Three notes per shot', color: '#ffa3f0' },
]
const routes = [
  // [left, height above street, width]. Thin bonus platforms are defined separately.
  [
    [-50, 0, 350],
    [350, 22, 194],
    [605, 0, 200],
    [865, 37, 96],
    [1015, 62, 184],
    [1250, 18, 200],
    [1500, 0, 195],
    [1780, 104, 135],
    [1980, 48, 128],
    [2240, 0, 230],
  ],
  [
    [-50, 0, 250],
    [282, 76, 104],
    [463, 115, 145],
    [722, 32, 153],
    [966, 99, 116],
    [1164, 0, 230],
    [1586, 0, 198],
    [1856, 95, 110],
    [2110, 23, 104],
    [2362, 75, 135],
    [2660, 0, 235],
  ],
  [
    [-50, 0, 245],
    [330, 70, 112],
    [597, 32, 112],
    [819, 104, 140],
    [1100, 0, 212],
    [1488, 0, 164],
    [1757, 92, 110],
    [2010, 30, 172],
    [2300, 0, 258],
  ],
]
const layouts = [
  {
    tapes: [
      [211, 0, 0],
      [1545, 0, 1],
    ],
    foes: [
      [466, 22],
      [704, 0],
      [948, 91, 1],
      [1154, 62],
      [1389, 18],
      [1902, 150, 1],
      [2045, 48],
      [2322, 0],
    ],
    extras: [
      [410, 80, 65],
      [667, 54, 72],
      [1328, 77, 77],
      [1588, 55, 62],
      [2134, 100, 59],
    ],
  },
  {
    tapes: [[1225, 0, 2]],
    foes: [
      [148, 0],
      [389, 117, 1],
      [561, 115],
      [822, 32],
      [1035, 99],
      [1320, 0],
      [1642, 0],
      [1799, 117, 1],
      [1934, 95],
      [2200, 70, 1],
      [2455, 75],
      [2740, 0],
    ],
    extras: [
      [30, 60, 63],
      [633, 104, 63],
      [745, 102, 65],
      [1670, 66, 73],
      [2262, 126, 70],
      [2589, 47, 45],
    ],
  },
  {
    tapes: [[435, 70, 3]],
    foes: [
      [154, 0],
      [285, 93, 1],
      [553, 78, 1],
      [680, 32],
      [924, 104],
      [1032, 75, 1],
      [1210, 0],
      [1430, 76, 1],
      [1615, 0],
      [1820, 92],
      [1975, 99, 1],
      [2126, 30],
      [2310, 73, 1],
      [2413, 0],
    ],
    extras: [
      [61, 75, 63],
      [730, 110, 47],
      [1127, 66, 54],
      [1347, 62, 40],
      [1540, 82, 71],
      [1903, 121, 55],
      [2186, 96, 68],
    ],
  },
]
function makeLevel(z) {
  const data = layouts[z]
  const blocks = routes[z].map(([x, h, w]) => ({ x, y: -h, w }))
  const notes = []
  for (const [i, b] of blocks.entries()) {
    const prev = blocks[i - 1]
    if (prev) {
      const gap = b.x - prev.x - prev.w,
        n = gap > 110 ? 5 : 3
      for (let j = 0; j < n; j++) {
        const f = j / (n - 1)
        notes.push({
          x: prev.x + prev.w - 7 + (gap + 14) * f,
          y: prev.y + (b.y - prev.y) * f - 18 - Math.sin(f * Math.PI) * (gap > 100 ? 63 : 38),
        })
      }
    }
  }
  for (const [x, h, w] of data.extras) {
    blocks.push({ x, y: -h, w, thin: true })
    for (let i = 0; i < 3; i++) notes.push({ x: x + w / 2 + (i - 1) * 16, y: -h - 18 })
  }
  const foes = data.foes.map(([x, h, flying]) => {
    const b = blocks.find((b) => b.x <= x && x <= b.x + b.w && !b.thin)
    return {
      x,
      y: -h - 10,
      ox: x,
      oy: -h - 10,
      flying,
      range: flying ? 32 : Math.min(34, x - b.x - 10, b.x + b.w - x - 10),
      hp: flying ? 1 : 2,
      cd: 64,
    }
  })
  const tapes = data.tapes.map(([x, h, id]) => ({ x, y: -h - 21, id }))
  const end = routes[z].at(-1)
  return { blocks, notes, foes, tapes, end: end[0] + end[2] - 62 }
}
function say(title, body = '', color = gold, frames = 185) {
  toast = { title, body, color, frames }
  $('#notice').textContent = title + ' ' + body
}
function clearInput() {
  keys.clear()
  held.clear()
  pressed.clear()
  document.querySelectorAll('.down').forEach((b) => b.classList.remove('down'))
}
function spawn(x, y, hp = 5) {
  p = {
    x,
    y,
    vx: 0,
    vy: 0,
    face: 1,
    hp,
    grounded: true,
    coyote: 6,
    air: true,
    canDash: true,
    dash: 0,
    fire: 0,
    inv: 0,
    buffer: 0,
  }
  cam = Math.max(0, x - W * 0.26)
  shots = []
  orbs = []
  sparks = []
  echoes = []
  shake = freeze = 0
}
function loadZone(z) {
  zone = z
  level = makeLevel(z)
  safe = { x: 85, y: 0 }
  beast = null
  spawn(safe.x, 0)
  music.start('run', zone, unlocked)
  say(
    ['Only Milo hears it', 'Milo hears a new pattern', 'The Hush is waiting'][z],
    [
      'Find the tape. Wake up the city!',
      'Follow the bass into the sky',
      'One last tape. One last song.',
    ][zone],
    cyan,
    210,
  )
}
function start() {
  unlocked = 0
  count = 0
  clock = 0
  music.clearLoop()
  mode = 'play'
  clearInput()
  loadZone(0)
  syncUI()
  canvas.focus()
}
function arena() {
  const width = Math.min(420, W - 6)
  level = { blocks: [{ x: -50, y: 0, w: width + 100 }], notes: [], foes: [], tapes: [], end: Infinity }
  beast = { x: width - 63, y: -53, hp: 54, max: 54, age: 0, hit: 0, width }
  safe = { x: 43, y: 0 }
  spawn(43, 0)
  say('The Hush', 'Dodge the static. Fire on beat!', rose, 144)
  music.start('boss', zone, unlocked)
}
function burst(x, y, c, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      s = Math.random() * 2 + 0.6
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 14 + Math.random() * 17, c })
  }
}
function discover(item) {
  const power = powers[item.id]
  unlocked = item.id + 1
  music.update(unlocked, true)
  music.effect('unlock')
  burst(p.x, p.y - 14, power.color, 26)
  const tip = isTouch()
    ? power.tip
        .replace('Hold X to fire', 'Hold Fire for a drum roll')
        .replace('Press C to dash', 'Tap Dash')
    : power.tip
  say(power.name + ' + ' + power.move, tip, power.color, 234)
  safe = { x: item.x - 24, y: item.y + 21 }
  freeze = 7
  p.hp = 5
  syncUI()
}
function hurt(fall = false) {
  if ((p.inv > 0 || p.dash > 0) && !fall) return
  p.hp--
  p.inv = 85
  p.dash = 0
  shake = 9
  music.effect('hurt')
  burst(p.x, p.y - 12, rose)
  if (p.hp <= 0) {
    music.stop()
    mode = 'lost'
    syncUI()
    showDialog('lost')
    return
  }
  if (fall) {
    const hp = p.hp
    spawn(safe.x, safe.y, hp)
    p.inv = 90
    say(
      'Back on track',
      unlocked >= 3
        ? 'Jump twice + dash'
        : unlocked === 2
          ? 'Jump twice to climb'
          : 'Jump near the edge',
      pale,
      100,
    )
  } else {
    p.vy = -3.5
    p.grounded = false
    p.vx = -p.face * 1.5
  }
}
function jump() {
  p.buffer = 0
  if (p.coyote > 0) {
    music.effect('jump')
  } else {
    p.air = false
    music.effect('double')
    burst(p.x, p.y, gold)
    echoes.push({ x: p.x, y: p.y - 14, life: 16, c: gold })
  }
  p.vy = -5.95
  p.coyote = 0
  p.grounded = false
}
function shoot() {
  const phase = music.phase(),
    perfect = phase < 0.15 || phase > 0.85
  p.fire = 12
  music.effect('shot')
  for (const dy of unlocked === 4 ? [-1.36, 0, 1.36] : [0]) {
    shots.push({ x: p.x + p.face * 12, y: p.y - 13, vx: p.face * 5, vy: dy, life: 72, perfect })
  }
  if (perfect) echoes.push({ x: p.x + p.face * 14, y: p.y - 13, c: gold, life: 13 })
}
function move() {
  const dir = Number(held.has('right')) - Number(held.has('left'))
  if (p.inv > 0) p.inv--
  if (p.fire > 0) p.fire--
  if (p.buffer > 0) p.buffer--
  if (pressed.has('jump')) p.buffer = 7
  if (p.grounded) p.coyote = 6
  else if (p.coyote > 0) p.coyote--
  if (!p.dash && dir) p.face = dir
  if (pressed.has('dash') && unlocked >= 3 && p.canDash) {
    p.dash = 11
    p.canDash = false
    music.effect('dash')
  }
  if (p.dash > 0) {
    if (dir === -p.face) p.dash = 1
    if (p.dash % 2) echoes.push({ x: p.x, y: p.y - 14, c: cyan, life: 14 })
    p.vx = p.face * 5.6
    p.vy = 0
    p.dash--
  } else {
    if (p.buffer && (p.coyote || (unlocked >= 2 && p.air))) jump()
    if (!held.has('jump') && p.vy < -2.5) p.vy = -2.5
    p.vx = Math.max(-2.45, Math.min(2.45, p.vx))
    const target = 2.45 * dir
    p.vx += Math.max(-0.55, Math.min(0.55, target - p.vx))
    p.vy = Math.min(p.vy + 0.27, 6.9)
  }
  const last = p.y
  p.x = Math.max(9, Math.min(beast ? beast.width - 10 : level.end + 5, p.x + p.vx))
  p.y += p.vy
  p.grounded = false
  for (const b of level.blocks) {
    if (p.x + 6 <= b.x || p.x - 6 >= b.x + b.w || p.vy < 0 || last > b.y + 0.1 || p.y < b.y) continue
    if (p.vy > 2.4) {
      music.effect('land')
      burst(p.x, p.y, pale, 4)
    }
    p.y = b.y
    p.grounded = true
    p.vy = 0
    p.air = true
    if (!p.dash) p.canDash = true
    if (!b.thin && b.x + 18 <= p.x && p.x <= b.x + b.w - 24 && p.x > safe.x + 48)
      safe = { x: p.x, y: b.y }
  }
  if (p.y > 46) {
    hurt(true)
    return
  }
  if (held.has('shoot') && unlocked >= 1 && p.fire === 0) shoot()
  for (const item of level.tapes) if (unlocked === item.id && p.x >= item.x - 14) discover(item)
  for (const n of level.notes) {
    if (n.taken || Math.hypot(p.x - n.x, p.y - 14 - n.y) > 16) continue
    n.taken = true
    music.collect(n.x, n.y)
    burst(n.x, n.y, gold, 5)
    count++
    if (count % 8 === 0 && p.hp < 5) {
      p.hp++
      burst(p.x, p.y - 15, cyan, 12)
    }
  }
  if (p.x >= level.end) {
    if (zone === 2) arena()
    else loadZone(zone + 1)
  }
}
function launch(x, y, vx, vy) {
  orbs.push({ x, y, vx, vy, life: 210 })
}
function attack() {
  const b = beast
  if (b) {
    b.age++
    b.hit = Math.max(0, b.hit - 1)
    const hard = b.hp <= b.max / 2,
      period = hard ? 74 : 106
    b.y = -51 + Math.cos(b.age * 0.038) * 25
    b.x = b.width - 68 + Math.sin(b.age * 0.022) * 30
    b.charge = b.age % period > period - 23
    if (b.age % period === 0) {
      const a = Math.atan2(p.y - 12 - b.y, p.x - b.x)
      for (const spread of hard ? [-0.29, 0, 0.29] : [0])
        launch(b.x, b.y, 2.05 * Math.cos(a + spread), 2.05 * Math.sin(a + spread))
      if (hard || b.age % (period * 2) === 0) launch(b.x, -7, -2.68, 0)
      music.effect('hit')
    }
    if (Math.abs(b.x - p.x) < 23 && Math.abs(b.y - p.y + 14) < 27) hurt()
  }
  for (const f of level.foes) {
    if (f.hp <= 0) {
      if (!f.tuned && Math.hypot(f.x - p.x, f.y - p.y + 13) < 20) {
        f.tuned = true
        music.collect(f.x, f.y)
        burst(f.x, f.y, cyan, 7)
      }
      continue
    }
    if (Math.abs(f.x - p.x) > W) continue
    f.x = f.ox + Math.sin(clock * 0.033 + f.ox) * f.range
    if (f.flying) {
      f.y = f.oy + Math.sin(clock * 0.055 + f.ox) * 15
      if (Math.abs(f.x - p.x) < 148 && --f.cd <= 0) {
        const a = Math.atan2(p.y - 13 - f.y, p.x - f.x)
        launch(f.x, f.y, 1.48 * Math.cos(a), 1.48 * Math.sin(a))
        f.cd = 142
      }
    }
    if (f.hit > 0) f.hit--
    if (Math.abs(f.x - p.x) < 14 && Math.abs(f.y - p.y + 13) < 19) {
      if (p.vy > 0 && p.y < f.y + 5) {
        f.hp = 0
        p.vy = -4.7
        music.effect('tune')
        burst(f.x, f.y, cyan)
      } else hurt()
    }
  }
  for (const o of orbs) {
    o.x += o.vx
    o.y += o.vy
    o.life--
    if (Math.abs(o.x - p.x) < 10 && Math.abs(o.y - p.y + 13) < 15) {
      hurt()
      o.life = 0
    }
  }
  orbs = orbs.filter((o) => o.life > 0)
  for (const s of shots) {
    s.x += s.vx
    s.y += s.vy
    s.life--
    for (const f of level.foes) {
      if (f.hp <= 0 || Math.abs(f.x - s.x) > 12 || Math.abs(f.y - s.y) > 12) continue
      s.life = 0
      f.hp -= s.perfect ? 2 : 1
      f.hit = 5
      music.effect(f.hp <= 0 ? 'tune' : 'hit')
      burst(f.x, f.y, f.hp <= 0 ? cyan : gold)
      break
    }
    if (b && Math.abs(s.x - b.x) < 23 && Math.abs(s.y - b.y) < 23) {
      s.life = 0
      b.hp -= s.perfect ? 2 : 1
      b.hit = 4
      burst(s.x, s.y, s.perfect ? gold : cyan, 4)
      music.effect('hit')
      if (b.hp <= 0 && mode === 'play') {
        victory()
        return
      }
    }
  }
  shots = shots.filter((s) => s.life > 0)
}
function tick() {
  if (freeze > 0) {
    freeze--
    return
  }
  clock++
  if (toast && --toast.frames <= 0) toast = null
  if (shake) shake--
  move()
  if (mode === 'play') attack()
  pressed.clear()
  if (!beast) {
    const dest = Math.max(0, Math.min(p.x - W * 0.32, level.end + 62 - W))
    cam += (dest - cam) * 0.115
  }
  music.update(unlocked, Math.abs(p.vx) > 0.8)
  for (const s of sparks) {
    s.x += s.vx
    s.y += s.vy
    s.vy += 0.095
    s.life--
  }
  sparks = sparks.filter((s) => s.life > 0)
  echoes = echoes.filter((e) => --e.life > 0)
}
// Draw all world coordinates relative to street level. Keep high jumps in view.
function scene() {
  const offset = beast ? Math.round((W - beast.width) / 2) : 0
  const pan = Math.round(cam) - offset,
    wobble = shake && !reduced.matches ? Math.round(Math.sin(clock * 7) * shake * 0.3) : 0
  const y = ground + Math.max(0, Math.round(79 - ground - p.y)) + wobble
  const x = (v) => Math.round(v - pan)
  for (const [i, b] of level.blocks.entries()) {
    const u = x(b.x),
      v = y + b.y
    if (u > W + 40 || u + b.w < -40) continue
    if (!b.thin) {
      if (i % 2 === 0) railing(u + 4, v, b.w - 10)
      if (!i && !beast) {
        mast(u + 85, v, 53, t)
        wire(u + 10, v - 48, 75, 29)
        speaker(u + 68, v, t)
        speaker(u + 91, v, t + 0.5)
        speaker(u + 80, v - 26, t)
      } else if (i % 3 === 1 && !beast) mast(u + b.w - 18, v, 43, t)
      if (i && i % 3 === 0 && !beast) speaker(u + 24, v, t)
      if (!beast && b.w > 95) {
        box(u + b.w - 35, v - 24, 2, 24, ink)
        box(u + b.w - 45, v - 32, 23, 14, ink)
        text('>>', u + b.w - 39, v - 29, cyan)
      }
    }
    roof(u, v, b.w, b.thin, zone)
  }
  if (!beast && x(level.end) < W + 16) {
    const a = x(level.end)
    box(a - 13, y - 60, 30, 60, ink)
    box(a - 11, y - 58, 26, 58, cyan)
    box(a - 9, y - 56, 22, 56, '#443587')
    for (let j = 0; j < 5; j++) box(a - 9, y - 1 - ((j * 11 + clock * 0.54) % 55), 22, 2, '#7b72bc')
    text('>>', a - 4, y - 34, pale)
  }
  for (const n of level.notes)
    if (!n.taken && x(n.x) > -10 && x(n.x) < W + 10) note(x(n.x), y + n.y + Math.sin(t * 4 + n.x) * 2, t)
  for (const a of level.tapes) {
    if (a.id < unlocked || x(a.x) > W + 26) continue
    const attract = Math.max(0, Math.min(1, 1 - (a.x - p.x - 14) / 40))
    const u = x(a.x) - attract * 10,
      v = y + a.y + Math.sin(t * 4) * 3 + (p.y - 15 - a.y) * attract,
      c = powers[a.id].color
    disc(u, v, 19, '#21134999')
    tape(u, v, c)
    for (let i = 0; i < 5; i++)
      star(u + Math.cos(t * 3 + i * 1.26) * 20, v + Math.sin(t * 3 + i * 1.26) * 16, c, 1)
    box(u - 15, v - 30, 30, 11, ink)
    text('TAPE', u - 11, v - 28, c)
  }
  for (const f of level.foes) {
    if (x(f.x) < -24 || x(f.x) > W + 24) continue
    if (f.hp > 0) bot(x(f.x), y + f.y, t, f.flying ? 'bat' : 'wheel', f.hit)
    else if (!f.tuned) note(x(f.x), y + f.y + Math.sin(t * 5) * 3, t, cyan)
  }
  if (beast) {
    const b = beast
    boss(x(b.x), y + b.y, t, b.hit)
    if (b.charge) star(x(b.x), y + b.y + 3, pale, 6)
  }
  for (const o of orbs) {
    disc(x(o.x), y + o.y, 5, ink)
    disc(x(o.x), y + o.y, 4, rose)
    star(x(o.x), y + o.y, pale)
  }
  for (const s of shots) {
    const a = x(s.x),
      b = y + s.y,
      c = s.perfect ? gold : cyan
    line(a, b, a - s.vx * 2, b - s.vy * 2, c, 2)
    disc(a, b, s.perfect ? 5 : 4, ink)
    disc(a, b, s.perfect ? 4 : 3, c)
    disc(a, b, 2, pale)
  }
  for (const e of echoes) {
    const r = 17 - e.life
    for (let j = 0; j < 12; j++)
      box(x(e.x) + Math.cos(j * 0.524) * r, y + e.y + Math.sin(j * 0.524) * r, 2, 2, e.c)
  }
  if (p.dash) {
    for (let j = 0; j < 5; j++)
      box(x(p.x) - p.face * 10 - (p.face > 0 ? 24 : 0), y + p.y - 25 + j * 5, 24, 1, j % 2 ? pale : cyan)
  }
  hero(x(p.x), y + p.y, t, p)
  for (const s of sparks) box(x(s.x), y + s.y, 2, 2, s.c)
}
function plate(x, y, w, h, border) {
  box(x + 2, y, w - 4, h, ink)
  box(x, y + 2, w, h - 4, ink)
  if (border) box(x + 3, y + h - 2, w - 6, 1, border)
}
function centered(str, y, c = pale) {
  text(str, Math.round((W - str.length * 6) / 2), y, c)
}
function hud() {
  plate(7, 7, 105, 32)
  for (let i = 0; i < 5; i++) {
    const color = i < p.hp ? rose : '#5b507a',
      u = 13 + i * 12
    box(u + 1, 12, 3, 1, color)
    box(u + 5, 12, 3, 1, color)
    box(u, 13, 9, 3, color)
    for (let j = 1; j <= 4; j++) box(u + j, 15 + j, 9 - j * 2, 1, color)
    if (i < p.hp) box(u + 1, 13, 2, 1, pale)
  }
  note(80, 16, 0)
  text(('00' + count).slice(-3), 89, 13, gold)
  for (let j = 0; j < 4; j++) {
    const c = j >= unlocked ? '#534969' : powers[j].color
    box(13 + j * 14, 25, 12, 8, c)
    box(15 + j * 14, 27, 8, 3, ink)
    box(16 + j * 14, 28, 2, 1, c)
    box(20 + j * 14, 28, 2, 1, c)
  }
  const phase = music.phase(),
    on = phase < 0.15 || phase > 0.85
  for (let j = 0; j < 10; j++) {
    const h = on ? Math.round(6 + 3 * Math.sin(j * 4)) : Math.round(3 + 2 * Math.sin(j * 4 + t * 9))
    box(76 + j * 3, 33 - h, 2, h, on ? gold : cyan)
  }
  if (beast) {
    plate(W / 2 - 52, 9, 104, 25)
    centered('THE HUSH', 13, rose)
    box(W / 2 - 46, 24, 92, 5, '#48354e')
    box(W / 2 - 46, 24, Math.ceil((92 * beast.hp) / beast.max), 5, rose)
  } else if (W > 360) {
    plate(W / 2 - 55, 10, 110, 21)
    centered('0' + (zone + 1) + ' / ' + world[zone], 14)
    box(W / 2 - 49, 25, 98, 2, '#4c3c76')
    box(W / 2 - 49, 25, (98 * p.x) / level.end, 2, cyan)
  }
  if (!beast && W >= 400) {
    plate(W / 2 - 54, 32, 108, 12)
    const { loop, cursor } = music.sequence()
    for (let j = 0; j < 16; j++) {
      const c = loop[j] !== null ? cyan : '#73679c'
      box(W / 2 - 47 + j * 6, 37, 4, 3, j === cursor ? gold : c)
      if (j === cursor) box(W / 2 - 47 + j * 6, 34, 4, 2, pale)
    }
  }
  if (toast) {
    const w = Math.max(toast.title.length, toast.body.length) * 6 + 18
    const top = H > W ? Math.round(ground * 0.4) : H - 38
    plate(Math.round((W - w) / 2), top, w, 32, toast.color)
    centered(toast.title, top + 5, toast.color)
    centered(toast.body, top + 17)
  }
}
let last = 0,
  acc = 0
let solo = -1,
  soloTime = 0
function playKey(i) {
  solo = i
  soloTime = t
  music.effect('key', i)
  const key = panel.querySelectorAll('.piano button')[i]
  key.classList.add('down')
  setTimeout(() => key.classList.remove('down'), 165)
}
function concert() {
  const mid = Math.round(W / 2),
    floor = Math.round(H * 0.33)
  const phase = music.phase()
  for (let i = 0; i < 50; i++) {
    const u = (i * 137) % W,
      v = (i * 73 + t * (6 + (i % 7))) % floor
    if (i % 7 === 0) star(u, v, pale, 1)
    else box(u, v, 2, 2, powers[i % 4].color)
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const h = Math.floor((1 - phase) * 7 + 5 * Math.sin(i * 0.4 + t * 6) + 6)
      for (let j = 0; j < h; j++)
        box(mid + d * (59 + 6 * i), floor - j * 3 - 4, 4, 2, j > 9 ? gold : cyan)
    }
    speaker(mid + d * 37, floor, t)
    speaker(mid + d * 37, floor - 26, t + 0.2)
  }
  roof(mid - 56, floor, 112, true, zone)
  hero(mid, floor - Math.round(Math.sin(phase * Math.PI) * 5), t, {})
  if (solo >= 0 && t - soloTime < 1)
    note(mid + (solo - 3.5) * 8, floor - 40 - (t - soloTime) * 25, t, powers[solo % 4].color)
}
function frame(ms) {
  const delta = Math.min(100, ms - last)
  last = ms
  if (mode === 'play') {
    acc += delta
    while (acc >= 1000 / 60 && mode === 'play') {
      tick()
      acc -= 1000 / 60
    }
  }
  if (mode === 'play' || mode === 'jam' || (mode === 'title' && !reduced.matches)) t += delta * 0.001
  const title = mode === 'title' || mode === 'helpTitle' || mode === 'settingsTitle'
  sky(t, title ? 0 : cam, title ? 0 : zone)
  if (title) {
    const bottom = art.title(t)
    menu.style.top = (((bottom + ground - 40) / 2) / H) * 100 + '%'
  } else if (mode === 'jam') concert()
  else if (p) {
    scene()
    hud()
  }
  requestAnimationFrame(frame)
}
const icons = {
  help: 'M4 2h8v2h2v5h-4v2H7V8h2V7h2V5H5v2H2V4h2zM7 13h3v3H7z',
  settings:
    'M6 0h4v2h2v1h2v2h-2v2h4v3h-3v2h1v2h-3v-1h-1v3H6v-3H4v1H2v-2h1v-2H0V6h3V4H2V2h3v1h1zM6 6v4h4V6z',
  pause: 'M3 2h4v12H3zM10 2h4v12h-4z',
  sound: 'M0 6h3V5h2V3h2V2h1v12H7v-1H5v-2H3v-1H0zM10 5h2v6h-2zM12 2h2v2h-2zM14 4h2v8h-2zM12 12h2v2h-2z',
  mute: 'M0 6h3V5h2V3h2V2h1v12H7v-1H5v-2H3v-1H0zM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
}
function icon(id, name, label, shortcut = '') {
  const b = $(id)
  b.setAttribute('aria-label', label)
  b.dataset.tip = label + shortcut
  b.innerHTML =
    '<svg viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
}
function isTouch() {
  return coarse.matches || navigator.maxTouchPoints > 0
}
function syncUI() {
  const title = mode === 'title'
  menu.hidden = !title
  $('#tools').hidden = !title && mode !== 'play'
  $('#help').hidden = !title
  icon('#help', 'help', 'How to play', ' (H)')
  icon('#sound', muted ? 'mute' : 'sound', muted ? 'Enable sound' : 'Mute', ' (M)')
  icon('#options', title ? 'settings' : 'pause', title ? 'Settings' : 'Pause', title ? '' : ' (Esc)')
  touch.hidden = !isTouch() || mode !== 'play'
  $('[data-key="dash"]').hidden = unlocked < 3
  $('[data-key="shoot"]').hidden = unlocked < 1
}
function toggleMute() {
  muted = !muted
  if (muteBeforeJam === null) save('mute', String(muted))
  music.wake()
  music.mute(muted)
  if (!muted && mode === 'title') {
    music.start('preview', 0, 0)
    music.effect('note')
  }
  if (mode === 'play') canvas.focus()
  const jamSound = $('#jam-sound')
  if (jamSound) jamSound.textContent = muted ? 'Enable sound' : 'Mute'
  syncUI()
}
function button(label, action, primary = false) {
  const b = document.createElement('button')
  b.textContent = label
  if (primary) b.className = 'primary'
  b.addEventListener('click', action)
  panel.append(b)
  return b
}
function exitDialog() {
  if (dialog.open) dialog.close()
  dialog.className = ''
  clearInput()
}
function resume() {
  exitDialog()
  mode = returnMode
  if (mode === 'play') music.start(beast ? 'boss' : 'run', zone, unlocked)
  syncUI()
  canvas.focus({ preventScroll: true })
}
function home() {
  const fromFreeJam = muteBeforeJam !== null
  exitDialog()
  if (fromFreeJam) {
    muted = muteBeforeJam
    muteBeforeJam = null
    music.mute(muted)
  }
  music.stop()
  mode = 'title'
  zone = 0
  syncUI()
  if (fromFreeJam) $('#jam').focus({ preventScroll: true })
}
function retry() {
  exitDialog()
  mode = 'play'
  if (beast) arena()
  else {
    spawn(safe.x, safe.y)
    p.inv = 90
    music.start('run', zone, unlocked)
  }
  syncUI()
}
function victory() {
  beast.hit = 0
  beast.hp = 0
  save('best', String(Math.max(count, Number(read('best')) || 0)))
  startJam()
  music.effect('win')
}
function startJam() {
  const fromTitle = mode === 'title'
  if (fromTitle) {
    muteBeforeJam = muted
    muted = false
    music.mute(false)
    zone = 2
    cam = 0
    music.clearLoop()
  }
  mode = 'jam'
  solo = -1
  music.start('jam', zone, 4)
  syncUI()
  showDialog(fromTitle ? 'freeJam' : 'jam')
}
function addTempoControls() {
  panel.insertAdjacentHTML(
    'beforeend',
    `<div class="tempo" role="group" aria-label="Tempo">
      <button id="slower">− Slower</button>
      <output aria-label="Tempo"></output>
      <button id="faster">Faster +</button>
    </div>`,
  )
  const slower = $('#slower')
  const faster = $('#faster')
  const display = $('.tempo output')
  let bpm = music.defaultJamBpm
  function update(value) {
    bpm = Math.max(60, Math.min(180, value))
    display.textContent = bpm + ' BPM'
    slower.disabled = bpm === 60
    faster.disabled = bpm === 180
  }
  function adjust(delta) {
    update(bpm + delta)
    music.setJamTempo(bpm)
  }
  slower.onclick = () => adjust(-5)
  faster.onclick = () => adjust(5)
  update(bpm)
}
function showDialog(which) {
  const title = mode === 'title'
  if (which === 'pause' || which === 'help' || which === 'settings') {
    returnMode = mode
    mode = title ? which + 'Title' : 'pause'
    music.stop()
  }
  clearInput()
  const h = {
    pause: 'Paused',
    settings: 'Settings',
    help: 'How to play',
    lost: 'Off beat!',
    jam: 'City in stereo',
    freeJam: 'Jam with Milo',
  }[which]
  panel.innerHTML = '<h2 id="heading">' + h + '</h2>'
  function copy(html) {
    panel.insertAdjacentHTML('beforeend', '<p>' + html + '</p>')
  }
  if (which === 'help') {
    copy(
      'The Hush stole the music from the city. Only Milo, a kid with a perfect ear, can still hear it. Find the four tapes and bring the song back.',
    )
    copy(
      '<b>A / D or arrows</b> &nbsp; Run<br><b>Space / W / ↑</b> &nbsp; Jump. Hold for height.<br><b>X / J</b> &nbsp; Fire after the drum tape<br><b>C / Shift</b> &nbsp; Dash after the arpeggio tape',
    )
    copy(
      'Gold and blue notes record your own looping riff. Eight gold notes heal one heart. Fire as the meter flashes gold for double damage. Touch buttons appear as you unlock each move.',
    )
    button('Back', resume, true)
  } else if (which === 'lost') {
    copy('Your tapes and notes are safe. Pick up the beat at your last checkpoint.')
    button('Try again', retry, true)
    button('Title screen', home)
  } else if (which === 'jam' || which === 'freeJam') {
    dialog.className = 'encore'
    if (which === 'freeJam') {
      copy('Tap the keys or press 1–8 to play along.')
    } else {
      copy('Milo brought the music back! Play along.')
      copy('<b>' + count + ' notes &nbsp; / &nbsp; Best ' + read('best') + '</b>')
    }
    const piano = document.createElement('div')
    piano.className = 'piano'
    for (let i = 0; i < 8; i++) {
      const b = document.createElement('button')
      b.textContent = i + 1
      b.setAttribute('aria-label', 'Play note ' + (i + 1))
      b.onclick = () => playKey(i)
      piano.append(b)
    }
    panel.append(piano)
    addTempoControls()
    if (which === 'freeJam') {
      button(muted ? 'Enable sound' : 'Mute', toggleMute).id = 'jam-sound'
    } else {
      button(
        'Play again',
        () => {
          exitDialog()
          start()
        },
        true,
      )
    }
    button('Title screen', home, which === 'freeJam')
  } else {
    if (which === 'pause') {
      copy('0' + (zone + 1) + ' / ' + world[zone] + ' &nbsp; · &nbsp; ' + count + ' notes')
      copy(
        'Hold jump for height. ' +
          (unlocked >= 1 ? (isTouch() ? 'Hold Fire for a drum roll. ' : 'Hold X to fire. ') : '') +
          (unlocked >= 2 ? 'Jump again in midair. ' : '') +
          (unlocked >= 3 ? (isTouch() ? 'Tap Dash in midair.' : 'C to dash.') : ''),
      )
      copy('Every eight gold notes heal a heart. Fire on the gold flash for double damage.')
      button('Resume', resume, true)
    }
    copy('Color scheme')
    const choices = document.createElement('div')
    choices.className = 'themes'
    for (const name of ['system', 'light', 'dark']) {
      const b = document.createElement('button')
      b.textContent = name
      b.setAttribute('aria-pressed', document.documentElement.dataset.theme === name)
      b.onclick = () => {
        document.documentElement.dataset.theme = name
        save('theme', name)
        for (const opt of choices.children) opt.setAttribute('aria-pressed', opt === b)
      }
      choices.append(b)
    }
    panel.append(choices)
    if (which === 'pause') button('Title screen', home)
    else button('Back', resume, true)
  }
  dialog.showModal()
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (mode === 'lost' || mode === 'jam') home()
  else resume()
})
$('#start').append(art.label('START GAME'))
$('#start').onclick = start
$('#jam').append(art.label('JAM WITH MILO'))
$('#jam').onclick = startJam
$('#help').onclick = () => showDialog('help')
$('#options').onclick = () => showDialog(mode === 'title' ? 'settings' : 'pause')
$('#sound').onclick = toggleMute
const mapping = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyW: 'jump',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyZ: 'jump',
  KeyX: 'shoot',
  KeyJ: 'shoot',
  KeyC: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
}
function down(id, action) {
  if (!held.has(action)) pressed.add(action)
  held.add(action)
  keys.set(id, action)
}
function up(id) {
  const action = keys.get(id)
  keys.delete(id)
  if (![...keys.values()].includes(action)) held.delete(action)
}
addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
  const k = e.code
  if (k === 'KeyM') {
    toggleMute()
    return
  }
  if (dialog.open) {
    if (mode === 'jam') {
      if (/^[1-8]$/.test(e.key)) playKey(Number(e.key) - 1)
      if (e.key === '-') $('#slower').click()
      if (e.key === '+' || e.key === '=') $('#faster').click()
    }
    return
  }
  if (k === 'Escape') document.body.classList.add('no-tip')
  if ((k === 'Escape' || k === 'KeyP') && mode === 'play') {
    e.preventDefault()
    showDialog('pause')
    return
  }
  if (mode === 'title') {
    if (k === 'KeyH') showDialog('help')
    if ((k === 'Enter' || k === 'Space') && !e.target.closest?.('button')) {
      e.preventDefault()
      start()
    }
  } else if (mode === 'play' && mapping[k]) {
    if (e.target.closest?.('button') && k === 'Space' && e.target.matches(':focus-visible')) return
    e.preventDefault()
    down(k, mapping[k])
  }
})
addEventListener('keyup', (e) => up(e.code))
addEventListener('pointermove', () => document.body.classList.remove('no-tip'))
addEventListener('focusin', () => document.body.classList.remove('no-tip'))
for (const b of touch.querySelectorAll('button')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    b.classList.add('down')
    down(e.pointerId, b.dataset.key)
  })
  b.addEventListener('lostpointercapture', (e) => {
    up(e.pointerId)
    b.classList.remove('down')
  })
}
addEventListener('blur', () => {
  clearInput()
  if (mode === 'play') showDialog('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') showDialog('pause')
})
function size() {
  ;({ W, H, ground } = art.resize())
  document.documentElement.style.setProperty('--pixel', innerWidth / W + 'px')
  if (beast) {
    beast.width = Math.min(420, W - 6)
    p.x = Math.min(p.x, beast.width - 10)
  }
}
addEventListener('resize', size)
size()
music.mute(muted)
syncUI()
requestAnimationFrame(frame)
