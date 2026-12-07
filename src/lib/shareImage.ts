import { DAY_MASTERS } from '../content/dayMaster'
import { ELEMENT_TEXTS } from '../content/elements'
import { BRANCHES, STEMS, STEM_READINGS, branchElement, stemElement } from '../core/constants'
import type { Chart } from '../core/types'

const WIDTH = 1200
const HEIGHT = 630
const SERIF = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif'
const SANS = '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", sans-serif'
const GOLD = '#ecd296'
const MUTE = '#a9a8c9'

function base(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('画像を作成できませんでした')

  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  gradient.addColorStop(0, '#1b1650')
  gradient.addColorStop(1, '#0a0c22')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.strokeStyle = 'rgba(220, 184, 102, 0.6)'
  ctx.lineWidth = 2
  ctx.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48)

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = GOLD
  ctx.font = `600 34px ${SERIF}`
  ctx.textAlign = 'left'
  ctx.fillText('四柱暦', 64, 92)
  ctx.fillStyle = MUTE
  ctx.font = `20px ${SANS}`
  ctx.fillText('四柱推命の占い', 190, 90)
  return { canvas, ctx }
}

/** 干支 2 文字を縦に並べた柱を描く */
function drawPillar(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, pillar: { stem: number; branch: number } | null, size = 96) {
  ctx.textAlign = 'center'
  ctx.fillStyle = MUTE
  ctx.font = `22px ${SANS}`
  ctx.fillText(label, x, y)
  ctx.font = `600 ${size}px ${SERIF}`
  if (!pillar) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillText('—', x, y + size * 1.6)
    return
  }
  ctx.fillStyle = ELEMENT_TEXTS[stemElement(pillar.stem)].color
  ctx.fillText(STEMS[pillar.stem], x, y + size * 1.15)
  ctx.fillStyle = ELEMENT_TEXTS[branchElement(pillar.branch)].color
  ctx.fillText(BRANCHES[pillar.branch], x, y + size * 2.3)
}

/** 幅に収まらなければ末尾を … にする */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > width) s = s.slice(0, -1)
  return `${s}…`
}

/** 命式の結果カード */
export function drawChartCard(chart: Chart, name?: string, keywords?: string[], catchphrase?: string): HTMLCanvasElement {
  const { canvas, ctx } = base()
  const columns = [
    ['年柱', chart.pillars.year],
    ['月柱', chart.pillars.month],
    ['日柱', chart.pillars.day],
    ['時柱', chart.pillars.hour],
  ] as const
  columns.forEach(([label, pillar], i) => drawPillar(ctx, 150 + i * 150, 190, label, pillar))

  const master = DAY_MASTERS[chart.dayStem]
  const left = 730
  ctx.textAlign = 'left'
  ctx.fillStyle = MUTE
  ctx.font = `24px ${SANS}`
  ctx.fillText(name ? `${name} さんの日干` : 'あなたの日干', left, 220)
  ctx.fillStyle = ELEMENT_TEXTS[stemElement(chart.dayStem)].color
  ctx.font = `600 120px ${SERIF}`
  ctx.fillText(STEMS[chart.dayStem], left, 350)
  ctx.fillStyle = GOLD
  ctx.font = `600 44px ${SERIF}`
  ctx.fillText(`${master.symbol}の人`, left + 140, 320)
  ctx.fillStyle = MUTE
  ctx.font = `22px ${SANS}`
  ctx.fillText(STEM_READINGS[chart.dayStem], left + 142, 356)
  if (keywords?.length) {
    if (catchphrase) {
      ctx.fillStyle = GOLD
      ctx.font = `26px ${SERIF}`
      ctx.fillText(fit(ctx, catchphrase, WIDTH - left - 60), left, 412)
    }
    ctx.fillStyle = '#ecebf7'
    ctx.font = `600 28px ${SANS}`
    keywords.forEach((word, i) => ctx.fillText(`#${word}`, left, 462 + i * 44))
  } else {
    ctx.fillStyle = '#ecebf7'
    ctx.font = `26px ${SANS}`
    master.strengths.forEach((text, i) => ctx.fillText(`・${text}`, left, 420 + i * 42))
  }
  return canvas
}

/** 相性の結果カード */
export function drawCompatibilityCard(a: Chart, b: Chart, total: number, grade: string, names: [string, string]): HTMLCanvasElement {
  const { canvas, ctx } = base()
  const sides = [
    [a, names[0], 250],
    [b, names[1], 950],
  ] as const
  for (const [chart, name, x] of sides) {
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ecebf7'
    ctx.font = `28px ${SANS}`
    ctx.fillText(name, x, 190)
    drawPillar(ctx, x, 240, '日柱', chart.pillars.day, 104)
  }
  ctx.textAlign = 'center'
  ctx.fillStyle = MUTE
  ctx.font = `26px ${SANS}`
  ctx.fillText('相性', 600, 250)
  ctx.fillStyle = GOLD
  ctx.font = `600 170px ${SERIF}`
  ctx.fillText(String(total), 600, 410)
  ctx.font = `28px ${SANS}`
  ctx.fillStyle = MUTE
  ctx.fillText('点', 600, 452)
  ctx.fillStyle = GOLD
  ctx.font = `600 40px ${SERIF}`
  ctx.fillText(grade, 600, 540)
  return canvas
}

export const canvasToBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('画像を作成できませんでした'))), 'image/png')
  })

/** グループ相性の結果カード */
export function drawGroupCard(names: string[], average: number, best: [string, string], purpose: string): HTMLCanvasElement {
  const { canvas, ctx } = base()
  ctx.textAlign = 'center'
  ctx.fillStyle = MUTE
  ctx.font = `26px ${SANS}`
  ctx.fillText(`${purpose}のグループ相性（${names.length} 人）`, WIDTH / 2, 190)
  ctx.fillStyle = GOLD
  ctx.font = `600 140px ${SERIF}`
  ctx.fillText(String(average), WIDTH / 2, 350)
  ctx.fillStyle = MUTE
  ctx.font = `24px ${SANS}`
  ctx.fillText('平均点', WIDTH / 2, 392)
  ctx.fillStyle = '#ecebf7'
  ctx.font = `28px ${SANS}`
  ctx.fillText(fit(ctx, names.join('・'), WIDTH - 200), WIDTH / 2, 470)
  ctx.fillStyle = GOLD
  ctx.font = `26px ${SERIF}`
  ctx.fillText(fit(ctx, `いちばんの好相性：${best[0]} × ${best[1]}`, WIDTH - 200), WIDTH / 2, 530)
  return canvas
}
