import { useEffect, useRef } from 'react'
import { Application, Assets, Container, Graphics, Sprite, Text } from 'pixi.js'
import { isRedSuit } from '../game/deck.js'
import blackJoker from '../assets/black-joker.webp'
import blackKing from '../assets/black-king.webp'
import blackQueen from '../assets/black-queen.webp'
import redJoker from '../assets/red-joker.webp'
import redKing from '../assets/red-king.webp'
import redQueen from '../assets/red-queen.webp'

const CARD_W = 300
const CARD_H = 420

const FACE_ART = {
  'J-red': redJoker,
  'J-black': blackJoker,
  'Q-red': redQueen,
  'Q-black': blackQueen,
  'K-red': redKing,
  'K-black': blackKing,
  'Joker-red': redJoker,
  'Joker-black': blackJoker,
}

function travelAt(t, count) {
  const fast = Math.max(0, count - 6)
  const rest = Math.max(0, count - 1 - fast)
  if (t <= 0.58) return (t / 0.58) * fast
  return fast + ((t - 0.58) / 0.42) * rest
}

// Same outlines as the side-card suit icons, in a 100-wide view.
const SUIT_SHAPES = {
  hearts: {
    viewW: 100,
    viewH: 100,
    steps: [
      ['M', 50, 88],
      ['L', 12, 49],
      ['C', -8, 27, 15, 2, 36, 16],
      ['C', 43, 20, 48, 27, 50, 32],
      ['C', 52, 27, 57, 20, 64, 16],
      ['C', 85, 2, 108, 27, 88, 49],
      ['Z'],
    ],
  },
  diamonds: {
    viewW: 100,
    viewH: 120,
    steps: [
      ['M', 50, 5],
      ['L', 95, 60],
      ['L', 50, 115],
      ['L', 5, 60],
      ['Z'],
    ],
  },
  clubs: {
    viewW: 100,
    viewH: 120,
    steps: [
      ['M', 50, 8],
      ['C', 35, 8, 25, 21, 25, 36],
      ['C', 25, 42, 27, 47, 30, 51],
      ['C', 24, 46, 18, 44, 13, 47],
      ['C', 2, 53, 2, 69, 12, 78],
      ['C', 22, 87, 36, 82, 44, 72],
      ['C', 43, 88, 38, 103, 28, 113],
      ['H', 72],
      ['C', 62, 103, 57, 88, 56, 72],
      ['C', 64, 82, 78, 87, 88, 78],
      ['C', 98, 69, 98, 53, 87, 47],
      ['C', 82, 44, 76, 46, 70, 51],
      ['C', 73, 47, 75, 42, 75, 36],
      ['C', 75, 21, 65, 8, 50, 8],
      ['Z'],
    ],
  },
  spades: {
    viewW: 100,
    viewH: 120,
    steps: [
      ['M', 50, 5],
      ['C', 42, 20, 8, 43, 8, 68],
      ['C', 8, 88, 27, 99, 43, 88],
      ['C', 42, 99, 37, 108, 30, 113],
      ['H', 70],
      ['C', 63, 108, 58, 99, 57, 88],
      ['C', 73, 99, 92, 88, 92, 68],
      ['C', 92, 43, 58, 20, 50, 5],
      ['Z'],
    ],
  },
}

function drawSuit(suit, cx, cy, size, color) {
  const mark = new Graphics()
  const shape = SUIT_SHAPES[suit]
  if (!shape) return mark
  const scale = (size * 2) / shape.viewH
  const ox = cx - (shape.viewW * scale) / 2
  const oy = cy - (shape.viewH * scale) / 2
  const px = (value) => ox + value * scale
  const py = (value) => oy + value * scale
  let cursorY = 0
  shape.steps.forEach((step) => {
    if (step[0] === 'M') {
      mark.moveTo(px(step[1]), py(step[2]))
      cursorY = step[2]
    } else if (step[0] === 'L') {
      mark.lineTo(px(step[1]), py(step[2]))
      cursorY = step[2]
    } else if (step[0] === 'H') {
      mark.lineTo(px(step[1]), py(cursorY))
    } else if (step[0] === 'C') {
      mark.bezierCurveTo(px(step[1]), py(step[2]), px(step[3]), py(step[4]), px(step[5]), py(step[6]))
      cursorY = step[6]
    } else if (step[0] === 'Z') {
      mark.closePath()
    }
  })
  mark.fill(color)
  return mark
}

function makeIndex(card, ink) {
  const index = new Container()
  const label = card.rank === 'Joker' ? 'Jkr' : card.rank
  const rank = new Text({
    text: label,
    style: {
      fontFamily: 'Poppins',
      fontSize: label.length > 1 ? 46 : 54,
      fontWeight: '700',
      fill: ink,
    },
  })
  rank.anchor.set(0.5, 0)
  index.addChild(rank)
  if (card.suit) {
    const suitSize = 15
    index.addChild(drawSuit(card.suit, 0, rank.height + 2 + suitSize, suitSize, ink))
  }
  return index
}

function makeCard(card, faces) {
  const red = isRedSuit(card.suit)
  const ink = red ? 0xd0122d : 0x1a1a1a
  const root = new Container()
  const plate = new Graphics()
  plate.roundRect(0, 0, CARD_W, CARD_H, 28).fill(0xffffff).stroke({ width: 3, color: 0xe4e4e4 })
  root.addChild(plate)

  const top = makeIndex(card, ink)
  top.position.set(20 + top.width / 2, 12)
  root.addChild(top)

  const foot = makeIndex(card, ink)
  foot.rotation = Math.PI
  foot.position.set(CARD_W - 20 - foot.width / 2, CARD_H - 12)
  root.addChild(foot)

  const artKey = `${card.rank}-${red ? 'red' : 'black'}`
  const texture = faces[artKey]
  if (texture) {
    const art = new Sprite(texture)
    art.anchor.set(0.5)
    const fit = Math.min(190 / texture.width, 250 / texture.height)
    art.scale.set(fit)
    art.position.set(CARD_W / 2, CARD_H / 2 + 16)
    root.addChild(art)
  } else if (card.suit) {
    root.addChild(drawSuit(card.suit, CARD_W / 2, CARD_H / 2 + 10, 78, ink))
  }

  return root
}

async function loadFaces() {
  const faces = {}
  await Promise.all(Object.entries(FACE_ART).map(async ([key, url]) => {
    faces[key] = await Assets.load(url)
  }))
  return faces
}

export default function MiddleCardStage({ cards, spinning, durationMs, label, onFail }) {
  const host = useRef(null)
  const spec = useRef({ cards, spinning, durationMs })
  const onFailRef = useRef(onFail)
  const controls = useRef(null)
  spec.current = { cards, spinning, durationMs }
  onFailRef.current = onFail

  useEffect(() => {
    const node = host.current
    if (!node) return undefined
    let alive = true
    let app = null
    let observer = null

    const start = async () => {
      try {
        await document.fonts.load('700 54px Poppins')
        const faces = await loadFaces()
        if (!alive) return
        const box = node.getBoundingClientRect()
        app = new Application()
        await app.init({
          width: Math.max(2, Math.round(box.width)),
          height: Math.max(2, Math.round(box.height)),
          backgroundAlpha: 0,
          antialias: true,
          preference: 'webgl',
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          autoDensity: true,
        })
        if (!alive) {
          app.destroy({ removeView: true }, { children: true, texture: false, textureSource: false })
          return
        }
        node.appendChild(app.canvas)
        const { cards: stripCards, spinning: spin, durationMs: ms } = spec.current
        const strip = new Container()
        stripCards.forEach((card, index) => {
          const view = makeCard(card, faces)
          view.y = index * CARD_H
          strip.addChild(view)
        })
        app.stage.addChild(strip)
        const layout = () => {
          const scale = app.screen.height / CARD_H
          strip.scale.set(scale)
          strip.x = (app.screen.width - CARD_W * scale) / 2
        }
        const place = (steps) => {
          strip.y = -steps * CARD_H * strip.scale.y
        }
        const begun = performance.now()
        const paint = () => {
          layout()
          if (!spec.current.spinning) {
            place(stripCards.length - 1)
            return
          }
          const t = Math.min(1, (performance.now() - begun) / Math.max(1, ms))
          place(spin ? travelAt(t, stripCards.length) : 0)
        }
        paint()
        app.render()
        controls.current = {
          paint,
          render: () => app.render(),
        }
        app.ticker.add(paint)
        observer = new ResizeObserver(() => {
          const next = node.getBoundingClientRect()
          if (next.width < 2 || next.height < 2 || !app) return
          app.renderer.resize(next.width, next.height)
          paint()
          app.render()
        })
        observer.observe(node)
      } catch {
        if (alive) onFailRef.current?.()
      }
    }

    start()
    return () => {
      alive = false
      controls.current = null
      observer?.disconnect()
      app?.destroy({ removeView: true }, { children: true, texture: false, textureSource: false })
    }
  }, [])

  useEffect(() => {
    if (spinning) return undefined
    const current = controls.current
    if (!current) return undefined
    current.paint()
    current.render()
    return undefined
  }, [spinning])

  return <div ref={host} className="middle-reel" role="img" aria-label={label} />
}
