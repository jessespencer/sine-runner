// A 1-unit grid throughout. Cache the skyline at native pixel resolution.
const art = (() => {
  const canvas = document.querySelector('#game')
  let g = canvas.getContext('2d'),
    W,
    H,
    ground,
    layers = [],
    backdrop,
    zone = -1,
    seed
  const ink = '#110e31',
    pale = '#fff6cf',
    gold = '#ffdb42',
    cyan = '#5cfff1',
    rose = '#ff567a'
  const rnd = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  function box(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function line(x, y, u, v, c, size = 1) {
    const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, size, size, c)
  }
  function disc(x, y, r, c) {
    for (let j = -r; j <= r; j++) {
      const w = Math.round(Math.sqrt(r * r - j * j))
      box(x - w, y + j, 2 * w + 1, 1, c)
    }
  }
  function star(x, y, c = pale, n = 2) {
    box(x - n, y, n * 2 + 1, 1, c)
    box(x, y - n, 1, n * 2 + 1, c)
  }
  function gradient(y, h, colors) {
    const f = g.createLinearGradient(0, y, 0, y + h)
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c))
    box(0, y, W, h, f)
  }
  function layer(w, h, draw) {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    const prev = g
    g = el.getContext('2d')
    draw()
    g = prev
    return el
  }
  function resize() {
    H = Math.max(252, Math.round((328 * innerHeight) / innerWidth))
    W = Math.round((H * innerWidth) / innerHeight)
    if (W > 620) {
      W = 620
      H = Math.max(202, Math.round((W * innerHeight) / innerWidth))
    }
    canvas.width = W
    canvas.height = H
    g.imageSmoothingEnabled = false
    ground = Math.round(H * (H > W * 1.15 ? 0.65 : 0.8))
    zone = -1
    return { W, H, ground }
  }

  const lightSkies = [
    ['#442689', '#8754c9', '#e374bc', '#ff948f', '#ffc779', '#ffe0a4'],
    ['#263f91', '#4169cd', '#5899e9', '#6adbf6', '#ffc2d7', '#ffe8ba'],
    ['#16164b', '#292872', '#5044ac', '#a152b4', '#fc74b0', '#ffb48f'],
  ]
  const darkSkies = [
    ['#23175e', '#5e35ac', '#bd58c1', '#ff828e', '#ffbe79', '#ffd48a'],
    ['#101f56', '#3047ad', '#487ee6', '#49c7ef', '#ffa7c1', '#ffdaab'],
    ['#080b30', '#1a1e65', '#3c37a0', '#873ba7', '#ed5ba1', '#ff997e'],
  ]
  function clouds(Y, outline, mid, shade) {
    // long sunlit banks with stepped contours
    for (let i = 0; i < 22; i++) {
      const x = rnd(W + 150) - 70,
        y = Y - rnd(73),
        n = 5 + rnd(9),
        h = 2 + rnd(8)
      for (let j = 0; j < n; j++) {
        const xx = x + j * 6,
          r = 2 + rnd(h),
          w = 7 + rnd(21)
        box(xx, y - r, w, r, outline)
        box(xx - 3, y - r, w, r - 1, mid)
        if (r > 4) box(xx + 1, y - r + 1, w - 4, r - 4, shade)
      }
      box(x - 10, y, n * 6 + 23, 1, outline)
      box(x + rnd(20), y + 3, n * 3, 1, mid)
    }
  }
  function city(z, index) {
    const base = ground - 12,
      far = index === 0,
      close = index === 2
    const palettes = [
      [
        ['#c4609a', '#f88999', '#ffc085'],
        ['#663d8e', '#a65098', '#ffac7c'],
        ['#2a235e', '#51337b', '#ff7995'],
      ],
      [
        ['#9781c4', '#ffadc7', '#ffe2a2'],
        ['#4056a3', '#5d86d8', '#b9eeff'],
        ['#171f59', '#314584', '#72ddff'],
      ],
      [
        ['#9c468e', '#e669ab', '#ffb38c'],
        ['#492474', '#7d388d', '#ff82c5'],
        ['#17153e', '#342064', '#55f4ff'],
      ],
    ]
    const [body, side, light] = palettes[z][index]
    for (let x = -4; x < W;) {
      const w = (far ? 5 : close ? 15 : 9) + rnd(close ? 19 : 13)
      const h = (far ? 13 : close ? 9 : 16) + rnd(far ? 43 : close ? 38 : 62)
      const top = base - h
      box(x, top, w, h, body)
      const east = x < W * 0.75,
        edge = east ? x + w - 3 : x
      box(edge, top, 3, h, side)
      box(x, top, w, 1, side)
      box(x + 3, top - 3, w - 6, 3, body)
      if (!rnd(3)) {
        const a = top - rnd(16) - 5
        box(x + 5, a, 1, top - a, body)
        box(x + 5, a - 1, 1, 1, light)
        box(x + 4, top - 6, 3, 5, body)
      }
      if (!far) {
        const style = rnd(3)
        for (let j = top + 4; j < base - 2; j += style === 1 ? 5 : 4) {
          if (style === 2 && rnd(3) === 1) {
            box(x + 1, j, w - 2, 1, side)
            continue
          }
          for (let k = x + 2; k < x + w - 2; k += 4) {
            if (rnd(3)) box(k, j, style === 0 ? 1 : 2, style === 0 ? 2 : 1, rnd(4) ? side : light)
          }
        }
        if (!rnd(4)) {
          box(edge, top + 3, 1, h - 5, light)
          box(edge + 2, top + 3, 1, h - 5, light)
        }
      }
      x += w + rnd(4)
    }
  }
  function spire(x, y, h, z) {
    const dark = ['#322368', '#1f3571', '#29174f'][z],
      glow = [rose, cyan, '#ff80ed'][z]
    box(x - 9, y + 26, 19, h - 26, dark)
    box(x - 7, y + 16, 15, 12, dark)
    box(x - 4, y + 9, 9, 22, dark)
    box(x - 1, y, 3, 15, dark)
    box(x, y - 12, 1, 16, dark)
    box(x, y - 13, 1, 2, pale)
    for (let i = 0; i < 3; i++) box(x - 5, y + 10 + i * 3, 11, 1, glow)
    for (let i = -6; i <= 6; i += 3) {
      box(x + i, y + 21, 1, h - 24, '#71438f')
      box(x + i, y + 26 + rnd(8), 1, rnd(36), glow)
    }
    for (let k = 0; k < 4; k++) {
      box(x - 11, y + 31 + k * 4, 23, 2, dark)
      box(x - 10, y + 31 + k * 4, 21, 1, '#9962b4')
    }
    box(x - 12, y + 48, 5, h - 48, dark)
    box(x + 8, y + 48, 5, h - 48, dark)
  }
  function build(z) {
    const skies =
      getComputedStyle(document.documentElement).colorScheme === 'light' ? lightSkies : darkSkies
    seed = 25252 + z * 109
    zone = z
    const base = ground - 12,
      sunX = Math.round(W * 0.806),
      sunY = ground - 82
    backdrop = layer(W, H, () => {
      gradient(0, base, skies[z])
      gradient(base, H - base, [skies[z][3], '#412e80', '#151344'])
      for (let i = 0; i < W * 0.32; i++) {
        const x = rnd(W),
          y = rnd(Math.max(1, sunY - 10))
        if (rnd(12) === 0) star(x, y, '#ffdbf8', 1)
        else box(x, y, 1, 1, ['#ffcce3', '#ed9df8', '#fffccb'][rnd(3)])
      }
      const halo = g.createRadialGradient(sunX, sunY, 14, sunX, sunY, 97)
      halo.addColorStop(0, z ? '#afffff66' : '#ffb448b0')
      halo.addColorStop(1, '#ff984000')
      box(0, 0, W, base, halo)
      const r = z ? 25 : 34
      for (let y = -r; y <= r; y++) {
        if (!z && y > 2 && y % 6 < 1 + Math.floor(y / 12)) continue
        const w = Math.round(Math.sqrt(r * r - y * y))
        box(
          sunX - w,
          sunY + y,
          w * 2 + 1,
          1,
          z ? '#fff8d9' : y < -10 ? '#fffec4' : y < 4 ? '#fff79b' : '#ffde79',
        )
      }
      if (z) {
        disc(sunX - 7, sunY - 9, 5, '#f7e9e5')
        disc(sunX + 8, sunY + 8, 3, '#f7e9e5')
      }
      clouds(
        ground - 42,
        ...[
          ['#ffbb8b', '#ff9798', '#ef7a9e'],
          ['#b2dcfd', '#909deb', '#8188db'],
          ['#ee75be', '#ae50a3', '#814097'],
        ][z],
      )
      city(z, 0)
      for (let i = 0; i < 460; i++) {
        const x = rnd(W),
          y = base + 1 + rnd(67)
        box(x, y, 1 + rnd(12), 1, Math.abs(x - sunX) < 25 ? gold : rnd(2) ? '#ce68b2' : '#653690')
      }
    })
    layers = [1, 2].map((i) =>
      layer(W, H, () => {
        if (i === 1) {
          spire(Math.round(W * 0.115), ground - 123, 111, z)
          spire(Math.round(W * 0.93), ground - 101, 89, z)
        }
        city(z, i)
        if (i === 2) {
          box(0, base - 2, W, 3, '#241b50')
          for (let x = 0; x < W; x += 6) box(x, base - 2, 2, 1, rnd(3) ? '#e16ba5' : gold)
        }
      }),
    )
  }
  function invalidateSky() {
    zone = -1
  }
  new MutationObserver(invalidateSky).observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', invalidateSky)
  function sky(t, scroll, z) {
    if (zone !== z) build(z)
    g.drawImage(backdrop, 0, 0)
    for (let i = 0; i < 2; i++) {
      const x = Math.floor(scroll * [0.13, 0.31][i]) % W
      g.drawImage(layers[i], -x, 0)
      g.drawImage(layers[i], W - x, 0)
    }
    for (let i = 0; i < 15; i++) {
      if (Math.sin(t * 2.3 + i * 38) > 0.67)
        star((i * 97 + 45) % W, (i * 31 + 8) % Math.max(20, ground - 117), '#fffbe9', 1)
    }
    for (let i = 0; i < 5; i++) {
      const x = ((W * 0.78 + t * 5 + i * 9) % (W + 20)) - 10,
        y = ground - 87 - Math.sin(i * 1.3) * 5 - i * 3
      const wing = Math.round(Math.sin(t * 5 + i) * 1.5)
      line(x - 3, y - 1 + wing, x, y + 1, '#743879')
      line(x, y + 1, x + 3, y - 1 + wing, '#743879')
    }
  }
  // Milo is drawn in three parts so his head bobs independently of his stride.
  const palette = {
    k: ink,
    b: '#203063',
    B: '#3852a3',
    C: '#67bbfb',
    w: '#fff8db',
    y: '#ffcf31',
    Y: '#fff885',
    o: '#f07b24',
    r: '#d62c57',
    R: '#ff4c50',
    s: '#ffa163',
    S: '#ffd292',
    m: '#a14b66',
    p: '#853ea7',
    P: '#f75bb0',
    c: cyan,
    a: '#23a8cf',
  }
  function sprite(rows, x, y, colors = palette) {
    rows.forEach((row, i) => {
      for (let j = 0; j < row.length; j++) {
        const c = colors[row[j]]
        if (c) box(x + j, y + i, 1, 1, c)
      }
    })
  }
  const hair = [
    '       kk      kk   ',
    '    kkkBBkkkkkkBk   ',
    '  kkBBCCCBBBBBBkk   ',
    ' kBBCCBbbbbbbBBbkkk ',
    ' kBbbboYYYYYokbbbBk ',
    'kkbboYYyooooyyobkk  ',
    ' kboYyobbbbbbbyybkk ',
    ' kbyyobkkbbkkbbbyyk ',
    'kkoyykkskkbSSkkbbbk ',
    ' kbkkkksSkkSSSkkbkk ',
    'kkkyYYykSSSSSSSSk   ',
    ' kYyoooykSSSkSSkSsk ',
    ' kyokkoyksSSkSSkSSk ',
    ' kyoCboyksSSkSSkssk ',
    ' kkoooorkmsSSSSssk  ',
    '  krrrRkkkkmsssmk   ',
    '   kRRRRRRRkkkkk    ',
    '    krrrRRRRRRk     ',
  ]
  const jacket = [
    '   kkkRRRRRRRkk  ',
    '  koYYkkkkkYyok  ',
    ' kyYYyyoyoYkyyok ',
    ' kyykkkyyoykwkkk ',
    ' koybyykyoYkbssk ',
    '  kbssskyoYkbbk  ',
    '  kkssmkookkkk   ',
    '   kkkkyyyyok    ',
    '    kbkkkkkkk    ',
  ]
  const shoes = [
    [
      '   kbbbbbbbk   ',
      '   kbBBbkbBk   ',
      '   kbbbkkbbk   ',
      '  krrrkkkrrrk  ',
      '  kRRRwkRRRRwk ',
      '  kwwwwkwwwwwk ',
      '   kkkkkkkkkk  ',
    ],
    [
      '    kbbbbbbk    ',
      '  kkbBBbkbBkk   ',
      ' kRkbbkk kbbk   ',
      ' kRwkk   krrkk  ',
      ' kRwk     kRRwk ',
      '  kk      kwwwk ',
      '           kkk  ',
    ],
    [
      '   kbbbbbbbbkkk  ',
      ' kkkbBbkkbbbRRwk ',
      'kRRbbkk  kkRwwwk ',
      'kwwRkk    kkkkk  ',
      ' kkk             ',
      '                 ',
      '                 ',
    ],
    [
      '    kbbbbbbkk   ',
      '   kbBBbkbBBk   ',
      '   kbbbk krrkk  ',
      '  krrrkk kRRwk  ',
      '  kRRRwk  kkk   ',
      '  kwwwwk        ',
      '   kkkk         ',
    ],
  ]
  function hero(x, y, t, p) {
    const { face = 1, vx = 0, vy = 0, dash = 0, inv = 0, fire = 0 } = p
    if (inv > 0 && Math.floor(inv / 4) % 2) return
    const running = Math.abs(vx) > 0.3
    const anim = vy ? 3 : running ? [1, 2, 1, 0][Math.floor(t * 14) % 4] : 0
    const bounce = anim === 2 ? -2 : !running && Math.sin(t * 4) > 0 ? -1 : 0
    g.save()
    g.translate(Math.round(x), Math.round(y))
    g.scale(face, 1)
    if (dash) {
      g.rotate(0.46)
      g.translate(-6, 4)
    }
    for (let i = 0; i < (running ? 17 : 12); i++) {
      const h = Math.round(Math.sin(t * 8 - i * 0.42) * 1.6)
      box(-5 - i, -16 + h + bounce, 1, 5, ink)
      box(-5 - i, -15 + h + bounce, 1, i % 8 === 3 ? 1 : 3, rose)
      box(-5 - i, -13 + h + bounce, 1, 1, '#b82154')
    }
    sprite(shoes[anim], -8, -7)
    sprite(jacket, -9, -14 + bounce)
    sprite(hair, -10, -30 + bounce)
    if (fire > 0) {
      box(3, -13, 11, 6, ink)
      box(4, -12, 7, 4, gold)
      box(11, -12, 3, 4, cyan)
    }
    g.restore()
  }
  function bot(x, y, t, kind = 'bat', flash = 0) {
    g.save()
    g.translate(Math.round(x), Math.round(y))
    if (kind === 'bat') {
      for (const side of [-1, 1]) {
        g.save()
        g.scale(side, 1)
        const n = Math.round(Math.sin(t * 15) * 4)
        line(5, -2, 14, n - 4, ink, 4)
        line(6, -2, 15, n - 4, '#bc4fc9', 2)
        line(11, n - 2, 14, n + 1, ink, 2)
        g.restore()
      }
    } else {
      box(-10, 3, 20, 7, ink)
      box(-8, 6, 16, 2, '#3b4175')
      for (let i = 0; i < 4; i++) box(-8 + i * 4 + (Math.floor(t * 12) % 3), 7, 2, 1, rose)
    }
    sprite(
      [
        '   kk        kk   ',
        '   kPkkkkkkkkPk   ',
        '  kkPPPPwwPPPPkk  ',
        ' kPPppppppppppPPk ',
        ' kppkkkkkkkkkkppk ',
        'kkbkkkRkkkkRkkkbkk',
        'kPbkkyyRkkRyykkbPk',
        'kPbkkRRRkkRRRkkbPk',
        'kpbkkkkkkkkkkkkbpk',
        ' kkbbppppppppbbkk ',
        '   kkkkbbbbkkkk   ',
        '       kkkk       ',
      ],
      -9,
      -6,
    )
    if (flash > 0) {
      box(-7, -4, 14, 8, pale)
    }
    g.restore()
  }
  function note(x, y, t, color = gold) {
    g.save()
    g.translate(Math.round(x), Math.round(y))
    sprite(
      [
        '    kkk',
        '  kkYYk',
        '  kYyyk',
        '  kykkk',
        '  kyk  ',
        ' kkyk  ',
        'kYyyk  ',
        'kyyok  ',
        'kook   ',
        ' kk    ',
      ],
      -3,
      -5,
      { ...palette, y: color },
    )
    if (Math.sin(t * 4 + x) > 0.62) star(4, -5, pale, 1)
    g.restore()
  }
  function tape(x, y, c) {
    box(x - 13, y - 9, 26, 18, ink)
    box(x - 12, y - 8, 24, 16, c)
    box(x - 10, y - 6, 20, 10, ink)
    box(x - 9, y - 5, 18, 2, pale)
    for (const dx of [-5, 5]) {
      disc(x + dx, y, 2, c)
      box(x + dx - 1, y - 1, 2, 2, ink)
    }
    box(x - 7, y + 5, 14, 3, ink)
    box(x - 5, y + 6, 10, 1, pale)
  }
  function speaker(x, y, t) {
    box(x - 10, y - 26, 21, 26, ink)
    box(x - 9, y - 25, 19, 24, '#464477')
    box(x - 8, y - 24, 17, 22, '#28214f')
    for (let i = 0; i < 3; i++) box(x - 6 + i * 5, y - 23, 3, 1, i ? '#f0509d' : gold)
    disc(x, y - 12, 8, ink)
    disc(x, y - 12, 7, '#7c679a')
    disc(x, y - 12, 6, '#37345f')
    disc(x, y - 12, 4, ink)
    disc(x, y - 12, Math.sin(t * 7) > 0 ? 3 : 2, '#b8a9cf')
  }
  function roof(x, y, w, floating, z) {
    const edge = [cyan, '#ff8ded', gold][z]
    x = Math.round(x)
    y = Math.round(y)
    const bottom = floating ? y + 16 : H
    box(x, y, w, bottom - y, ink)
    if (!floating) {
      for (let i = x + 3; i < x + w - 12; i += 20) {
        box(i, y + 13, 18, bottom - y, '#242350')
        box(i + 1, y + 14, 16, bottom - y, '#1b1941')
        for (let j = y + 18; j < bottom; j += 22) {
          box(i + 2, j, 13, 17, ink)
          for (let k = 0; k < 3; k++)
            for (let b = 0; b < 2; b++) {
              const lit = Math.abs((i * 43 + j * 11 + k * 7 + b * 32) % 29)
              box(
                i + 3 + k * 4,
                j + b * 7 + 2,
                3,
                6,
                lit < 5 ? '#cf5089' : lit < 11 ? '#513372' : '#302859',
              )
            }
        }
      }
    }
    for (let i = x; i < x + w; i += 16) {
      const a = Math.min(x + w - i, 16)
      if (a < 4) continue
      box(i + 1, y + 1, a - 1, 10, '#494578')
      box(i + 1, y + 1, a - 1, 2, edge)
      box(i + 1, y + 1, a - 2, 1, pale)
      box(i + 1, y + 4, a - 1, 1, '#7c75a6')
      box(i + 2, y + 6, a - 3, 4, '#211b40')
      box(i + 3, y + 6, a - 4, 1, '#181637')
      if (a > 10) {
        for (let j = 3; j < 11; j += 4) line(i + j, y + 9, i + j + 2, y + 7, '#5e5484')
        box(i + 13, y + 6, 1, 1, '#aaa3ce')
        box(i + 1, y + 11, 6, 1, '#322a66')
      }
    }
    if (floating) {
      box(x, y + 13, w, 3, ink)
      box(x + 5, y + 12, w - 10, 1, '#714284')
      box(x + w / 2 - 5, y + 12, 10, 1, edge)
    }
  }
  function railing(x, y, w) {
    for (let j = 0; j < w; j += 13) {
      box(x + j, y - 12, 2, 12, ink)
      box(x + j, y - 12, 1, 9, '#79639d')
    }
    box(x, y - 12, w, 2, '#272046')
    box(x, y - 12, w, 1, '#b77fa8')
    box(x, y - 7, w, 1, '#503269')
  }
  function wire(x, y, w, h) {
    for (let i = 0; i < w; i++) box(x + i, y + Math.sin((Math.PI * i) / w) * h, 1, 2, ink)
  }
  function mast(x, y, h, t) {
    box(x - 2, y - h, 5, h, ink)
    box(x, y - h, 1, h, '#675787')
    for (let i = 0; i < 3; i++) {
      box(x - 9, y - h + 5 + i * 4, 19, 2, ink)
      box(x - 8, y - h + 5 + i * 4, 17, 1, '#675787')
    }
    box(x, y - h - 6, 1, 9, ink)
    disc(x, y - h - 6, 2, rose)
    if (Math.sin(t * 3) > 0) star(x, y - h - 6, pale, 1)
  }
  const logoFont = {
    S: [
      '01111110',
      '11111111',
      '11000011',
      '11000000',
      '01111110',
      '00000011',
      '11000011',
      '11111111',
      '01111110',
    ],
    I: ['1111', '1111', '1111', '1111', '1111', '1111', '1111', '1111', '1111'],
    N: [
      '11100011',
      '11110011',
      '11111011',
      '11111011',
      '11011111',
      '11001111',
      '11000111',
      '11000011',
      '11000011',
    ],
    E: [
      '1111111',
      '1111111',
      '1100000',
      '1100000',
      '1111110',
      '1100000',
      '1100000',
      '1111111',
      '1111111',
    ],
    R: [
      '11111110',
      '11111111',
      '11000011',
      '11000011',
      '11111110',
      '11111000',
      '11011100',
      '11001110',
      '11000111',
    ],
    U: [
      '11000011',
      '11000011',
      '11000011',
      '11000011',
      '11000011',
      '11000011',
      '11000011',
      '11111111',
      '01111110',
    ],
  }
  function word(s, y, k, colors) {
    const width = ([...s].reduce((n, l) => n + logoFont[l][0].length + 1, 0) - 1) * k
    const x = Math.round((W - width) / 2),
      h = k * 9
    const stripes = []
    for (let j = 0; j < h; j++) {
      let left = x + Math.floor((h / 2 - j) * 0.22)
      for (const l of s) {
        const row = logoFont[l][Math.floor(j / k)]
        for (const run of row.matchAll(/1+/g))
          stripes.push([left + run.index * k, y + j, run[0].length * k, j])
        left += k * (row.length + 1)
      }
    }
    for (const [a, b, w] of stripes) box(a - 3, b - 3, w + 6, 12, ink)
    for (const [a, b, w] of stripes) box(a - 1, b + 1, w + 2, 6, colors[4])
    for (const [a, b, w] of stripes) box(a - 1, b - 1, w + 2, 3, ink)
    for (const [a, b, w, j] of stripes) {
      box(a, b, w, 1, colors[j < 2 ? 0 : j < h * 0.45 ? 1 : j < h * 0.56 ? 2 : 3])
      box(a, b, 1, 1, colors[0])
      box(a + w - 1, b, 1, 1, colors[4])
    }
    return width
  }
  let logo, logoY
  function makeLogo(y) {
    const k = W < 380 || H < 235 ? 4 : 5
    logo = layer(W, k * 18 + 23, () => {
      const m = W / 2
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 9; j++) {
          const h = ([6, 14, 23, 13, 27, 36, 20, 29, 14][j] * k) / 5
          const x = m + (i ? 1 : -1) * (k * 16 + j * k) - 2
          for (let v = 0; v < h; v += 4) box(x, 9 * k - v, k - 2, 3, v > 18 ? gold : cyan)
        }
      }
      word('SINE', 4, k, ['#ffffff', '#fffed0', '#ffed76', '#ffc343', '#cc4861'])
      word('RUNNER', k * 9 + 8, k, ['#e5ffff', '#78fff6', '#2febe8', '#24bedf', '#3650af'])
    })
    logoY = y
  }
  function title(t) {
    const mid = W / 2,
      k = W < 380 || H < 235 ? 4 : 5
    const top = Math.max(10, Math.round(ground * 0.32 - k * 9 - 4))
    if (!logo || logo.width !== W || logoY !== top) makeLogo(top)
    g.drawImage(logo, 0, top)
    for (const [i, x, y] of [
      [0, -12, 0.4],
      [1, 12, 6],
      [2, 25, 10],
      [3, -21, 16],
    ]) {
      const r = Math.round(2 + Math.sin(t * 3 + i) * 1.6)
      star(mid + x * k, top + 6 + y * k, '#fffde7', r)
    }
    const left = Math.floor(W * 0.46),
      right = Math.floor(W * 0.68),
      x = Math.floor(W * 0.227),
      y = ground
    railing(0, y, left - 9)
    railing(right + 8, y, W - right)
    wire(-14, y - 56, 82, 34)
    wire(-23, y - 57, 91, 39)
    mast(68, y, 33, t)
    mast(15, y, 75, t)
    wire(-42, y - 67, 58, 13)
    roof(-8, y, left + 8, false, 0)
    roof(right, y, W - right + 8, false, 0)
    speaker(19, y, t)
    speaker(41, y, t + 0.5)
    speaker(28, y - 26, t)
    hero(x, y, t, {})
    for (let i = 0; i < 5; i++)
      note(
        W * (0.41 + i * 0.082),
        y - 16 - 16 * Math.sin((Math.PI * i) / 4) + 2 * Math.sin(t * 3 + i),
        t,
      )
    bot(W * 0.875, y - 23 + 3 * Math.sin(t * 4), t)
    for (let i = 0; i < 4; i++) {
      const h = (t * 12 + i * 11) % 37
      g.globalAlpha = 1 - h / 40
      note(x + 13 + Math.sin(h / 7 + i) * 6, y - 23 - h, t, i % 2 ? cyan : rose)
    }
    g.globalAlpha = 1
    return top + 18 * k + 23
  }
  // Pixel lettering used for both the canvas HUD and native button labels.
  const font = {
    A: '0e11111f111111',
    B: '1e11111e11111e',
    C: '0f10101010100f',
    D: '1e11111111111e',
    E: '1f10101e10101f',
    F: '1f10101e101010',
    G: '0f10101711110f',
    H: '1111111f111111',
    I: '0e04040404040e',
    J: '0702020212120c',
    K: '11121418141211',
    L: '1010101010101f',
    M: '111b1515111111',
    N: '11191915131311',
    O: '0e11111111110e',
    P: '1e11111e101010',
    Q: '0e11111115120d',
    R: '1e11111e141211',
    S: '0f10100e01011e',
    T: '1f040404040404',
    U: '1111111111110e',
    V: '11111111110a04',
    W: '11111115151b11',
    X: '11110a040a1111',
    Y: '11110a04040404',
    Z: '1f01020408101f',
    0: '0e11131519110e',
    1: '040c040404040e',
    2: '0e11010204081f',
    3: '1e01010e01011e',
    4: '02060a121f0202',
    5: '1f10101e01011e',
    6: '0e10101e11110e',
    7: '1f010204080808',
    8: '0e11110e11110e',
    9: '0e11110f01010e',
    '/': '01010204081010',
    '+': '0004041f040400',
    '-': '0000001f000000',
    '!': '04040404040004',
    '.': '00000000000c0c',
    ':': '000c0c000c0c00',
    '>': '081c1e1f1e1c08',
    '?': '0e110102040004',
  }
  function text(str, x, y, c = pale, size = 1) {
    for (const char of str.toUpperCase()) {
      const glyph = font[char]
      if (glyph)
        for (let j = 0; j < 7; j++) {
          const mask = parseInt(glyph.slice(j * 2, j * 2 + 2), 16)
          for (let i = 0; i < 5; i++)
            if (mask & (16 >> i)) box(x + i * size, y + j * size, size, size, c)
        }
      x += 6 * size
    }
  }
  function label(str) {
    return layer(str.length * 6 - 1, 7, () => text(str, 0, 0, '#fff'))
  }
  function boss(x, y, t, hurt) {
    g.save()
    g.translate(Math.round(x), Math.round(y))
    const bright = hurt ? pale : rose
    for (const d of [-1, 1]) {
      g.save()
      g.scale(d, 1)
      for (let i = 0; i < 5; i++) {
        const v = Math.floor(Math.sin(t * 6 + i * 0.6) * 6)
        box(14 + i * 5, -12 + v, 7, 29 - i * 4, ink)
        box(15 + i * 5, -11 + v, 4, 22 - i * 3, '#7041a1')
        box(15 + i * 5, -11 + v, 4, 3, bright)
      }
      g.restore()
    }
    disc(0, 1, 20, ink)
    disc(0, 1, 17, '#804399')
    disc(0, 1, 15, '#30235e')
    disc(0, 3, 12, ink)
    disc(0, 3, 10, bright)
    disc(0, 3, 8, ink)
    disc(0, 3, 4, '#4f367c')
    box(-18, -18, 37, 14, ink)
    for (const d of [-1, 1]) {
      line(d * 17, -23, d * 6, -15, ink, 4)
      line(d * 12 - 1, -14, d * 4 - 1, -10, bright, 3)
      box(d * 19 - 3, -12, 7, 14, ink)
      box(d * 19 - 2, -10, 5, 10, gold)
    }
    g.restore()
  }
  return {
    resize,
    box,
    disc,
    line,
    star,
    hero,
    bot,
    boss,
    note,
    tape,
    roof,
    railing,
    wire,
    mast,
    speaker,
    sky,
    title,
    text,
    label,
    ink,
    pale,
    gold,
    cyan,
    rose,
  }
})()
