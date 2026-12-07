import type { InteractionKind } from '../core/analysis'
import type { PillarKey } from '../core/types'

export const INTERACTION_LABELS: Record<InteractionKind, string> = {
  stemCombine: '干合',
  stemClash: '天干の冲',
  tenkokuChichu: '天剋地冲',
  combine: '支合',
  trine: '三合',
  clash: '冲',
  punish: '刑',
  harm: '害',
}

const AREA: Record<PillarKey, string> = { year: '家系・幼少期', month: '仕事・社会', day: '自分自身・家庭', hour: '子ども・晩年' }

/** 命式内の関係の読み。a・b は柱 */
export function interactionText(kind: InteractionKind, a: PillarKey, b: PillarKey): string {
  const pair = `「${AREA[a]}」と「${AREA[b]}」`
  switch (kind) {
    case 'stemCombine':
      return `${pair}の天干が干合しています。この二つの領域が強く結びつき、片方の出来事がもう片方に大きく影響します。`
    case 'combine':
      return `${pair}が支合で結ばれています。二つの領域が助け合い、まとまりのある人生を作りやすい配置です。`
    case 'trine':
      return `${pair}が三合の関係です。目標に向けて力を集めやすく、仲間を巻きこむ推進力があります。`
    case 'clash':
      return `${pair}が冲の関係です。この二つの間で揺れやすく、変化や移動が起こりやすい一方、停滞を打ち破る力にもなります。`
    case 'stemClash':
      return `${pair}の天干がぶつかっています。考え方の切り替えが激しく、二つの役割の両立に工夫が要ります。`
    case 'tenkokuChichu':
      return `${pair}が天剋地冲の関係です。人生の中で大きな転機を経験しやすい配置。変化を恐れず、成長の機会と受け止めましょう。`
    case 'punish':
      return `${pair}に刑の関係があります。身近なことほど摩擦が起きやすいので、思いこみを避け、確認を丁寧に。`
    case 'harm':
      return `${pair}に害の関係があります。小さなすれ違いが積もりやすいので、早めの話し合いを心がけて。`
  }
}
