import {
  GOD_GROUPS,
  PATTERN_NAMES,
  PILLAR_LABELS,
  elementGroup,
  hasShinsatsu,
  presentPillars,
} from '../core/analysis'
import type { Analysis, Evidence, ShinsatsuKind } from '../core/analysis'
import { BRANCHES, hiddenRole, ELEMENTS, STEMS, TEN_GODS, TWELVE_STAGES, pillarIndex, pillarName, stemElement } from '../core/constants'
import { elementExtremes, elementShares } from '../core/elements'
import type { ReadingRule, Theme } from '../core/reading'
import type { PillarKey } from '../core/types'
import { DAY_MASTERS } from './dayMaster'
import { DAY_PILLARS } from './dayPillars'
import { STRENGTH_TEXTS } from './elements'
import { GOD_GROUP_TEXTS } from './godBalance'
import { HEALTH_TEXTS } from './health'
import { INTERACTION_LABELS, interactionText } from './interactions'
import { PALACE_LABELS, PALACE_TEXTS } from './palaces'
import { PATTERN_TEXTS } from './patterns'
import { SHINSATSU_TEXTS } from './shinsatsu'
import { TEN_GOD_TEXTS } from './tenGods'
import { STAGE_TEXTS } from './twelveStages'
import { YOJIN_TEXTS } from './yojin'

export const THEME_LABELS: Record<Theme, { title: string; lead: string }> = {
  core: { title: '性格の核', lead: '日柱・中心星・資質の偏りから読む、あなたの本質' },
  talent: { title: '才能と適職', lead: '格局・月柱・吉星から読む、力を発揮できる場所' },
  love: { title: '恋愛・結婚', lead: '配偶者宮・恋愛の星から読む、パートナーシップ' },
  money: { title: 'お金', lead: '財星の量と巡り方から読む、お金との付き合い方' },
  health: { title: '健康', lead: '五行の偏りと季節から読む、体質と養生' },
  relations: { title: '人間関係', lead: '資質の役割と貴人の星から読む、人との関わり方' },
  family: { title: '家族・晩年', lead: '年柱と時柱から読む、ルーツと人生の後半' },
}

// ---------------------------------------------------------------- 補助

/** 日柱以外の天干に、その通変星が出ているか */
const stemGods = (a: Analysis) =>
  presentPillars(a.chart)
    .filter(([key]) => key !== 'day')
    .map(([key, p]) => ({ key, god: p.stemGod! }))
const hasStemGod = (a: Analysis, ...gods: number[]) => stemGods(a).some((x) => gods.includes(x.god))
const whereStemGod = (a: Analysis, god: number) =>
  stemGods(a)
    .filter((x) => x.god === god)
    .map((x) => PILLAR_LABELS[x.key])
    .join('・')
const share = (a: Analysis, group: number) => a.godBalance.shares[group]
const pct = (value: number) => `${Math.round(value * 100)}%`
const groupEvidence = (a: Analysis, ...groups: number[]): Evidence[] =>
  groups.map((g) => ({ label: `資質「${GOD_GROUPS[g]}」`, detail: `命式全体の ${pct(share(a, g))}` }))
const shinsatsuPillars = (a: Analysis, kind: ShinsatsuKind) => a.shinsatsu.find((h) => h.kind === kind)?.pillars ?? []

const SPOUSE_GROUP = { m: 2, f: 3 } as const

/** 天干と、地支の表に出る蔵干に、各通変星がいくつ出ているか（日干を除く） */
function godCounts(a: Analysis): number[] {
  const counts = Array(10).fill(0)
  for (const [key, p] of presentPillars(a.chart)) {
    if (key !== 'day') counts[p.stemGod!]++
    counts[p.branchGod]++
  }
  return counts
}

/** グループのうち、正（陰陽が異なる）と偏（同じ）のどちらが多いか */
function polarity(a: Analysis, group: number): 'sei' | 'hen' | 'even' {
  const c = godCounts(a)
  const hen = c[group * 2]
  const sei = c[group * 2 + 1]
  return sei > hen ? 'sei' : hen > sei ? 'hen' : 'even'
}

/** そのグループの星が天干に出ている柱 */
const pillarsWithGroup = (a: Analysis, group: number) =>
  stemGods(a)
    .filter((x) => Math.floor(x.god / 2) === group)
    .map((x) => x.key)

/** その五行が（天干か、地支の表に出る蔵干に）ある柱 */
const pillarsWithElement = (a: Analysis, element: number) =>
  presentPillars(a.chart)
    .filter(([, p]) => stemElement(p.stem) === element || stemElement(p.active) === element)
    .map(([key]) => key)

const PILLAR_AREA: Record<PillarKey, string> = { year: '若いころ', month: '仕事の場', day: '私生活', hour: '人生の後半' }
const joinAreas = (keys: PillarKey[]) => keys.map((k) => PILLAR_AREA[k]).join('と')

/** 干合したときに生まれる五行（甲己 → 土 …） */
const COMBINE_ELEMENT = [2, 3, 4, 0, 1]

// ---------------------------------------------------------------- ルール

function shinsatsuRule(kind: ShinsatsuKind, theme: Theme, priority: number, pick?: PillarKey[]): ReadingRule {
  return {
    id: `shinsatsu-${kind}-${theme}`,
    theme,
    priority,
    when: (a) => shinsatsuPillars(a, kind).some((k) => !pick || pick.includes(k)),
    text: (a) => {
      const text = SHINSATSU_TEXTS[kind]
      const where = shinsatsuPillars(a, kind)
        .filter((k) => !pick || pick.includes(k))
        .map((k) => text.where[k])
        .filter(Boolean)
      return `${text.name}をお持ちです。${text.meaning}${where.join('')}`
    },
    evidence: (a) =>
      shinsatsuPillars(a, kind).map((k) => ({
        label: `${PILLAR_LABELS[k]}の地支「${BRANCHES[a.chart.pillars[k]!.branch]}」`,
        detail: `${SHINSATSU_TEXTS[kind].name}にあたる`,
      })),
  }
}

export const READING_RULES: ReadingRule[] = [
  // -------------------------------------------------------------- 性格の核
  {
    id: 'day-pillar',
    theme: 'core',
    priority: 100,
    when: () => true,
    text: (a) => {
      const day = a.chart.pillars.day
      return `日柱は「${pillarName(day)}」、${DAY_PILLARS[pillarIndex(day)].catchphrase}。${DAY_PILLARS[pillarIndex(day)].essence}`
    },
    evidence: (a) => [{ label: '日柱', detail: `${pillarName(a.chart.pillars.day)}（六十干支の ${pillarIndex(a.chart.pillars.day) + 1} 番目）` }],
  },
  {
    id: 'center-star',
    theme: 'core',
    priority: 85,
    when: () => true,
    text: (a) => {
      const god = a.chart.pillars.month.branchGod
      return `社会での顔を表す中心星は「${TEN_GODS[god]}」。${TEN_GOD_TEXTS[god].nature}`
    },
    evidence: (a) => [
      {
        label: `月支「${BRANCHES[a.chart.pillars.month.branch]}」の蔵干（${hiddenRole(a.chart.pillars.month.branch, a.chart.pillars.month.activeIndex)}・${a.chart.zokan.setsuName}から ${Math.floor(a.chart.zokan.elapsedDays) + 1} 日目）`,
        detail: `${STEMS[a.chart.pillars.month.active]} → 日干 ${STEMS[a.chart.dayStem]} から見て ${TEN_GODS[a.chart.pillars.month.branchGod]}`,
      },
    ],
  },
  {
    id: 'dominant-trait',
    theme: 'core',
    priority: (a) => 60 + share(a, a.godBalance.dominant) * 60,
    when: (a) => share(a, a.godBalance.dominant) >= 0.3,
    text: (a) => {
      const g = a.godBalance.dominant
      const where = pillarsWithGroup(a, g)
      const kind = { sei: TEN_GODS[g * 2 + 1], hen: TEN_GODS[g * 2], even: '' }[polarity(a, g)]
      return (
        `命式でいちばん多いのは${GOD_GROUPS[g]}（${GOD_GROUP_TEXTS[g].trait}）。${GOD_GROUP_TEXTS[g].strong}` +
        (kind ? `なかでも「${kind}」の色が濃く、${TEN_GOD_TEXTS[g * 2 + (kind === TEN_GODS[g * 2] ? 0 : 1)].keyword}の傾向が強めです。` : '') +
        (where.length ? `${joinAreas(where)}に特にこの資質が表れます。` : '')
      )
    },
    evidence: (a) => groupEvidence(a, a.godBalance.dominant),
  },
  {
    id: 'strength',
    theme: 'core',
    priority: (a) => (a.chart.strength === 'balanced' ? 40 : 72),
    when: () => true,
    text: (a) =>
      `${STRENGTH_TEXTS[a.chart.strength].text}あなたにとっての用神は「${ELEMENTS[a.yojin.useful]}」（${GOD_GROUPS[elementGroup(a.chart.dayStem, a.yojin.useful)]}）、忌神は「${ELEMENTS[a.yojin.harmful]}」（${GOD_GROUPS[elementGroup(a.chart.dayStem, a.yojin.harmful)]}）です。`,
    evidence: (a) => [
      { label: '日主を支える気', detail: `五行全体の ${pct(a.chart.supportRatio)}（比劫と印の合計。月支は 2 倍）` },
      ...a.yojin.evidence,
    ],
  },
  {
    id: 'day-stage',
    theme: 'core',
    priority: 55,
    when: () => true,
    text: (a) => `日柱の十二運は「${TWELVE_STAGES[a.chart.pillars.day.stage]}」。${STAGE_TEXTS[a.chart.pillars.day.stage].nature}`,
    evidence: (a) => [{ label: '日干 × 日支', detail: `${STEMS[a.chart.dayStem]} が ${BRANCHES[a.chart.pillars.day.branch]} に坐る → ${TWELVE_STAGES[a.chart.pillars.day.stage]}` }],
  },
  shinsatsuRule('kaigo', 'core', 95),
  shinsatsuRule('yojin', 'core', 78, ['day', 'month']),
  {
    id: 'shokan-kenkan',
    theme: 'core',
    priority: 90,
    when: (a) => hasStemGod(a, 3) && hasStemGod(a, 7),
    text: () =>
      '天干に傷官と正官が並ぶ「傷官見官」の配置。言いたいことと立場の板挟みになりやすく、組織の理不尽に黙っていられない正義感があります。言い方ひとつで評価が変わるので、伝える前に一呼吸を。',
    evidence: (a) => [
      { label: '傷官', detail: `${whereStemGod(a, 3)}の天干` },
      { label: '正官', detail: `${whereStemGod(a, 7)}の天干` },
    ],
  },
  {
    id: 'kansatsu-konzatsu',
    theme: 'core',
    priority: 88,
    when: (a) => hasStemGod(a, 6) && hasStemGod(a, 7),
    text: () =>
      '天干に正官と偏官がそろう「官殺混雑」。まじめさと大胆さ、正攻法と奇策が同居し、迷いやすい反面、どんな局面にも対応できる懐の深さがあります。進む道を一つに絞るほど力が集まります。',
    evidence: (a) => [
      { label: '正官', detail: `${whereStemGod(a, 7)}の天干` },
      { label: '偏官', detail: `${whereStemGod(a, 6)}の天干` },
    ],
  },
  {
    id: 'toshoku',
    theme: 'core',
    priority: 84,
    when: (a) => hasStemGod(a, 2) && hasStemGod(a, 8),
    text: () =>
      '天干に食神と偏印が並ぶ「倒食」の配置。楽しみや好きなことを、気まぐれや考えすぎで途中で手放してしまいがち。一度決めたことは「とりあえず最後まで」を合言葉に。',
    evidence: (a) => [
      { label: '食神', detail: `${whereStemGod(a, 2)}の天干` },
      { label: '偏印', detail: `${whereStemGod(a, 8)}の天干` },
    ],
  },
  {
    id: 'strong-self',
    theme: 'core',
    priority: 82,
    when: (a) => a.chart.strength === 'strong' && a.godBalance.dominant === 0,
    text: () =>
      '身強で、しかも比劫（自分と同じ気）が最も多い命式。自我とエネルギーが非常に強く、一人でも道を切り開けますが、人の意見を聞かずに突き進むと孤立しがちです。力を「人のため」に使うと大きく開運します。',
    evidence: (a) => [{ label: '身強', detail: `日主を支える気 ${pct(a.chart.supportRatio)}` }, ...groupEvidence(a, 0)],
  },
  {
    id: 'weak-pressure',
    theme: 'core',
    priority: 82,
    when: (a) => a.chart.strength === 'weak' && a.godBalance.dominant === 3,
    text: () =>
      '身弱で、官星（自分を律し、抑える気）が最も多い命式。責任感が強く周囲の期待にこたえようとしますが、背負いすぎて疲れやすいタイプ。断る勇気と、学び（印星）で心を守ることが大切です。',
    evidence: (a) => [{ label: '身弱', detail: `日主を支える気 ${pct(a.chart.supportRatio)}` }, ...groupEvidence(a, 3)],
  },
  {
    id: 'heavy-thinking',
    theme: 'core',
    priority: 80,
    when: (a) => a.godBalance.dominant === 4 && share(a, 4) >= 0.35,
    text: () =>
      '印星（学び・受容の気）が特に多い命式。思慮深く知的ですが、考えすぎて動けなくなったり、守られる環境に頼りすぎたりしがち。「考えたら一つ動く」を習慣にすると、知恵が現実を動かします。',
    evidence: (a) => groupEvidence(a, 4),
  },

  // -------------------------------------------------------------- 才能と適職
  {
    id: 'pattern',
    theme: 'talent',
    priority: 100,
    when: () => true,
    text: (a) => {
      const text = PATTERN_TEXTS[a.pattern.kind]
      return `格局は「${PATTERN_NAMES[a.pattern.kind]}」。テーマは「${text.theme}」です。${text.life}向いている分野：${text.jobs.join('、')}。${text.grow}`
    },
    evidence: (a) => [
      ...a.pattern.evidence,
      { label: '格を決めた干', detail: `${STEMS[a.pattern.stem]}（日干から見て ${TEN_GODS[a.pattern.kind]}）` },
    ],
  },
  {
    id: 'month-palace',
    theme: 'talent',
    priority: 75,
    when: () => true,
    text: (a) => PALACE_TEXTS.month[a.chart.pillars.month.stemGod!],
    evidence: (a) => [{ label: `月柱（${PALACE_LABELS.month.area}）の天干`, detail: `${STEMS[a.chart.pillars.month.stem]} = ${TEN_GODS[a.chart.pillars.month.stemGod!]}` }],
  },
  {
    id: 'shokusho-seizai',
    theme: 'talent',
    priority: 90,
    when: (a) => share(a, 1) >= 0.18 && share(a, 2) >= 0.18,
    text: () =>
      '食傷（才能）が財星（成果）を生む「食傷生財」の流れがある命式。アイデアや技術をお金や形に変える力があり、自分の得意を商品にする働き方で大きく伸びます。',
    evidence: (a) => groupEvidence(a, 1, 2),
  },
  {
    id: 'satsuin-sosei',
    theme: 'talent',
    priority: 88,
    when: (a) => share(a, 3) >= 0.18 && share(a, 4) >= 0.18,
    text: () =>
      '官星（プレッシャー）を印星（学び）が受け止める「殺印相生」の流れ。厳しい環境や重い責任を、学びと経験に変えて力にできる人です。肩書きや資格が実力を後押しします。',
    evidence: (a) => groupEvidence(a, 3, 4),
  },
  {
    id: 'zai-sei-kan',
    theme: 'talent',
    priority: 86,
    when: (a) => share(a, 2) >= 0.18 && share(a, 3) >= 0.18 && a.chart.strength !== 'weak',
    text: () =>
      '財星（成果）が官星（地位）を生む「財生官」の流れ。仕事で結果を出し、それが信用や地位につながる好循環を作れます。組織の中で着実に昇っていけるタイプです。',
    evidence: (a) => groupEvidence(a, 2, 3),
  },
  {
    id: 'second-trait',
    theme: 'talent',
    priority: 50,
    when: (a) => share(a, a.godBalance.second) >= 0.2,
    text: (a) => `もう一つの強みは「${GOD_GROUP_TEXTS[a.godBalance.second].trait}」。${GOD_GROUP_TEXTS[a.godBalance.second].strong}`,
    evidence: (a) => groupEvidence(a, a.godBalance.second),
  },
  {
    id: 'yojin-fields',
    theme: 'talent',
    priority: 60,
    when: () => true,
    text: (a) =>
      `用神「${ELEMENTS[a.yojin.useful]}」の分野（${YOJIN_TEXTS[a.yojin.useful].fields}）に関わると、命式のバランスが整い、実力を出しやすくなります。`,
    evidence: (a) => a.yojin.evidence,
  },
  shinsatsuRule('bunsho', 'talent', 80),
  shinsatsuRule('ekiba', 'talent', 70),
  shinsatsuRule('kagai', 'talent', 68),

  // -------------------------------------------------------------- 恋愛・結婚
  {
    id: 'spouse-palace',
    theme: 'love',
    priority: 100,
    when: () => true,
    text: (a) => DAY_PILLARS[pillarIndex(a.chart.pillars.day)].spouse,
    evidence: (a) => [
      {
        label: `日支「${BRANCHES[a.chart.pillars.day.branch]}」（配偶者宮）`,
        detail: `蔵干 ${STEMS[a.chart.pillars.day.active]} = ${TEN_GODS[a.chart.pillars.day.branchGod]}・十二運 ${TWELVE_STAGES[a.chart.pillars.day.stage]}`,
      },
    ],
  },
  {
    id: 'love-style',
    theme: 'love',
    priority: 70,
    when: () => true,
    text: (a) => DAY_MASTERS[a.chart.dayStem].love,
    evidence: (a) => [{ label: '日干', detail: `${STEMS[a.chart.dayStem]}（${DAY_MASTERS[a.chart.dayStem].symbol}）` }],
  },
  {
    id: 'partner-star-none',
    theme: 'love',
    priority: 85,
    when: (a) => !!a.chart.input.gender && share(a, SPOUSE_GROUP[a.chart.input.gender]) < 0.08,
    text: (a) =>
      `パートナーを表す${GOD_GROUPS[SPOUSE_GROUP[a.chart.input.gender!]]}が命式に少なめです。待っているより、趣味や学びの場など自分から縁を作りに行くことで出会いが開けます。大運や年運で${GOD_GROUPS[SPOUSE_GROUP[a.chart.input.gender!]]}が巡る時期が好機です。`,
    evidence: (a) => [
      { label: '伝統的な見方', detail: a.chart.input.gender === 'm' ? '男性は財星をパートナーの星とする' : '女性は官星をパートナーの星とする' },
      ...groupEvidence(a, SPOUSE_GROUP[a.chart.input.gender!]),
    ],
  },
  {
    id: 'partner-star-many',
    theme: 'love',
    priority: 84,
    when: (a) => !!a.chart.input.gender && share(a, SPOUSE_GROUP[a.chart.input.gender]) >= 0.32,
    text: (a) =>
      `パートナーを表す${GOD_GROUPS[SPOUSE_GROUP[a.chart.input.gender!]]}が多い命式。縁やアプローチに恵まれる反面、選択肢が多くて迷いやすい面も。「一緒に暮らせるか」を基準にすると、ぶれずに選べます。`,
    evidence: (a) => groupEvidence(a, SPOUSE_GROUP[a.chart.input.gender!]),
  },
  shinsatsuRule('toka', 'love', 88),
  shinsatsuRule('koen', 'love', 86),
  {
    id: 'spouse-clash',
    theme: 'love',
    priority: 90,
    when: (a) => a.interactions.some((i) => i.pair.includes('day') && (i.kind === 'clash' || i.kind === 'tenkokuChichu')),
    text: (a) => {
      const hit = a.interactions.find((i) => i.pair.includes('day') && (i.kind === 'clash' || i.kind === 'tenkokuChichu'))!
      const other = hit.pair[0] === 'day' ? hit.pair[1] : hit.pair[0]
      const reason = { year: '実家や家系の事情', month: '仕事の忙しさ', hour: '子育てや将来の計画', day: '' }[other]
      return `配偶者宮（日支）が${PILLAR_LABELS[other]}と冲の関係。${reason}と家庭生活のあいだで揺れやすく、結婚生活に変化が起こりやすい配置です。早めに二人のルールを決めておくと安定します。`
    },
    evidence: (a) => {
      const hit = a.interactions.find((i) => i.pair.includes('day') && (i.kind === 'clash' || i.kind === 'tenkokuChichu'))!
      return [{ label: `${PILLAR_LABELS[hit.pair[0]]} × ${PILLAR_LABELS[hit.pair[1]]}`, detail: INTERACTION_LABELS[hit.kind] }]
    },
  },
  {
    id: 'spouse-combine',
    theme: 'love',
    priority: 80,
    when: (a) => a.interactions.some((i) => i.pair.includes('day') && (i.kind === 'combine' || i.kind === 'stemCombine')),
    text: (a) => {
      const hit = a.interactions.find((i) => i.pair.includes('day') && (i.kind === 'combine' || i.kind === 'stemCombine'))!
      const other = hit.pair[0] === 'day' ? hit.pair[1] : hit.pair[0]
      const via = { year: '家族や親戚、昔からの知り合い', month: '職場や仕事関係', hour: '趣味や後輩、年下の人', day: '' }[other]
      return `日柱が${PILLAR_LABELS[other]}と${INTERACTION_LABELS[hit.kind]}で結ばれる配置。人と深く結びつき、一度できた縁を長く大切にする人です。パートナーとの縁は、${via}を通じて運ばれてきやすいでしょう。`
    },
    evidence: (a) =>
      a.interactions
        .filter((i) => i.pair.includes('day') && (i.kind === 'combine' || i.kind === 'stemCombine'))
        .map((i) => ({ label: `${PILLAR_LABELS[i.pair[0]]} × ${PILLAR_LABELS[i.pair[1]]}`, detail: INTERACTION_LABELS[i.kind] })),
  },
  {
    id: 'expressive-love',
    theme: 'love',
    priority: 60,
    when: (a) => share(a, 1) >= 0.28,
    text: () =>
      '食傷（表現の気）が強く、愛情表現が豊かな人。相手を楽しませるのが上手な反面、相手への要求や指摘も口に出やすいので、感謝の言葉を多めに。',
    evidence: (a) => groupEvidence(a, 1),
  },

  // -------------------------------------------------------------- お金
  {
    id: 'wealth-amount',
    theme: 'money',
    priority: 90,
    when: () => true,
    text: (a) => {
      const s = share(a, 2)
      const amount =
        s >= 0.3
          ? '財星（お金・成果の気）が豊富な命式。お金を生み出す感覚に優れ、入ってくるぶん出ていく流れも大きいタイプです。'
          : s >= 0.15
            ? '財星がほどよくある命式。働いた分だけ着実にお金が入るタイプです。'
            : '財星が控えめな命式。お金そのものより、やりがいや知識・人脈に価値を置くタイプです。'
      const kind = {
        sei: '財星の中でも正財が多く、貯める・守るのが得意。固定収入と長期の積み立てが性に合います。',
        hen: '財星の中でも偏財が多く、動かして増やすのが得意。副業や投資、人脈から入るお金に縁があります。',
        even: s >= 0.15 ? '正財と偏財がそろい、堅実さと大胆さを使い分けられます。' : '',
      }[polarity(a, 2)]
      const where = pillarsWithGroup(a, 2)
      const timing = where.length ? `財星が${where.map((k) => PILLAR_LABELS[k]).join('・')}の天干に出ており、${joinAreas(where)}にお金との縁が表れやすいでしょう。` : ''
      return amount + kind + timing
    },
    evidence: (a) => [
      ...groupEvidence(a, 2),
      { label: '正財・偏財の数', detail: `正財 ${godCounts(a)[5]}・偏財 ${godCounts(a)[4]}（天干と地支の蔵干）` },
    ],
  },
  {
    id: 'gungo-sozai',
    theme: 'money',
    priority: 95,
    when: (a) => a.godBalance.dominant === 0 && share(a, 2) < 0.15,
    text: () =>
      '比劫（仲間・自我）が強く財星が少ない「群劫争財」の傾向。付き合いや見栄、人への貸し借りでお金が出ていきやすいので、お金の線引きをはっきりさせるのが開運のコツです。',
    evidence: (a) => groupEvidence(a, 0, 2),
  },
  {
    id: 'zaita-shinjaku',
    theme: 'money',
    priority: 94,
    when: (a) => a.chart.strength === 'weak' && share(a, 2) >= 0.3,
    text: () =>
      '財星が多く身弱な「財多身弱」の命式。お金やチャンスは多く巡ってくるのに、体力や時間が追いつかないことがあります。全部を取りに行かず、得意分野に絞ると財が手元に残ります。',
    evidence: (a) => [{ label: '身弱', detail: `日主を支える気 ${pct(a.chart.supportRatio)}` }, ...groupEvidence(a, 2)],
  },
  {
    id: 'money-talent',
    theme: 'money',
    priority: 85,
    when: (a) => share(a, 1) >= 0.18 && share(a, 2) >= 0.18,
    text: () => '才能（食傷）がそのまま収入（財星）につながる流れがあります。副業や独立など、自分のスキルで稼ぐ道も有望です。',
    evidence: (a) => groupEvidence(a, 1, 2),
  },
  {
    id: 'kozai-stem',
    theme: 'money',
    priority: 75,
    when: (a) => hasStemGod(a, 1),
    text: (a) =>
      `${whereStemGod(a, 1)}の天干に劫財。人付き合いや勝負ごとでの出費が増えやすい星です。気前のよさは魅力ですが、保証人や共同出資は慎重に。`,
    evidence: (a) => [{ label: '劫財', detail: `${whereStemGod(a, 1)}の天干` }],
  },
  {
    id: 'money-yojin',
    theme: 'money',
    priority: 50,
    when: () => true,
    text: (a) =>
      `お金の流れを整えるには、用神「${ELEMENTS[a.yojin.useful]}」の行動（${YOJIN_TEXTS[a.yojin.useful].actions}）を。反対に、忌神「${ELEMENTS[a.yojin.harmful]}」が強まる状況（${YOJIN_TEXTS[a.yojin.harmful].avoid}）では大きなお金を動かさないのが無難です。`,
    evidence: (a) => a.yojin.evidence,
  },

  // -------------------------------------------------------------- 健康
  {
    id: 'health-excess',
    theme: 'health',
    priority: 90,
    when: (a) => elementShares(a.chart.elements)[elementExtremes(a.chart.elements).strongest] >= 0.28,
    text: (a) => {
      const e = elementExtremes(a.chart.elements).strongest
      const where = pillarsWithElement(a, e)
      return `五行では「${ELEMENTS[e]}」が多く（${where.map((k) => PILLAR_LABELS[k]).join('・')}）、${HEALTH_TEXTS[e].organs}に気を配りたい体質です。${HEALTH_TEXTS[e].excess}${
        a.chart.strength === 'strong' ? '身強で無理がきくぶん、疲れのサインを見逃さないように。' : a.chart.strength === 'weak' ? '身弱なので、エネルギーを使いすぎたら早めに休みましょう。' : ''
      }`
    },
    evidence: (a) => {
      const e = elementExtremes(a.chart.elements).strongest
      return [{ label: `五行「${ELEMENTS[e]}」`, detail: `命式全体の ${pct(elementShares(a.chart.elements)[e])}` }]
    },
  },
  {
    id: 'health-lack',
    theme: 'health',
    priority: 88,
    when: (a) => elementShares(a.chart.elements)[elementExtremes(a.chart.elements).weakest] < 0.12,
    text: (a) => {
      const e = elementExtremes(a.chart.elements).weakest
      const role = a.yojin.roles[e]
      return `「${ELEMENTS[e]}」が少なく、${HEALTH_TEXTS[e].organs}が弱点になりやすい傾向。${HEALTH_TEXTS[e].lack}${
        role === '用神' || role === '喜神' ? `「${ELEMENTS[e]}」はあなたの${role}でもあるので、補うほど運気全体も上向きます。` : `ただし「${ELEMENTS[e]}」は${role}にあたるため、補いすぎずほどほどに。`
      }`
    },
    evidence: (a) => {
      const e = elementExtremes(a.chart.elements).weakest
      return [{ label: `五行「${ELEMENTS[e]}」`, detail: `命式全体の ${pct(elementShares(a.chart.elements)[e])}` }]
    },
  },
  {
    id: 'health-cold',
    theme: 'health',
    priority: 85,
    when: (a) => a.yojin.climate === 1 && elementShares(a.chart.elements)[1] < 0.15,
    text: () => '冬生まれで火の気が少なく、体が冷えやすい命式。首・手首・足首を温め、湯船につかる習慣が運気の土台になります。',
    evidence: (a) => [
      { label: `月支「${BRANCHES[a.chart.pillars.month.branch]}」`, detail: '冬の生まれ' },
      { label: '五行「火」', detail: `命式全体の ${pct(elementShares(a.chart.elements)[1])}` },
    ],
  },
  {
    id: 'health-heat',
    theme: 'health',
    priority: 85,
    when: (a) => a.yojin.climate === 4 && elementShares(a.chart.elements)[4] < 0.15,
    text: () => '夏生まれで水の気が少なく、熱がこもりやすい命式。水分補給と十分な睡眠、クールダウンの時間を意識しましょう。',
    evidence: (a) => [
      { label: `月支「${BRANCHES[a.chart.pillars.month.branch]}」`, detail: '夏の生まれ' },
      { label: '五行「水」', detail: `命式全体の ${pct(elementShares(a.chart.elements)[4])}` },
    ],
  },
  {
    id: 'health-basic',
    theme: 'health',
    priority: 30,
    when: (a) => {
      const shares = elementShares(a.chart.elements)
      const { strongest, weakest } = elementExtremes(a.chart.elements)
      return shares[strongest] < 0.28 && shares[weakest] >= 0.12
    },
    text: (a) => {
      const e = a.yojin.useful
      return `五行のバランスは比較的整っています。体調を保つ鍵は用神「${ELEMENTS[e]}」。${HEALTH_TEXTS[e].organs}をいたわり、${YOJIN_TEXTS[e].actions}といった習慣を取り入れると、心身の巡りが整います。`
    },
    evidence: (a) => a.yojin.evidence,
  },
  {
    id: 'health-blade',
    theme: 'health',
    priority: 70,
    when: (a) => hasShinsatsu(a, 'yojin'),
    text: () => '羊刃の星があり、勢いが余ってけがや事故につながりやすい面も。急いでいるときほど、足元と運転に注意を。',
    evidence: (a) => shinsatsuPillars(a, 'yojin').map((k) => ({ label: `${PILLAR_LABELS[k]}の地支`, detail: '羊刃' })),
  },

  // -------------------------------------------------------------- 人間関係
  {
    id: 'group-role',
    theme: 'relations',
    priority: 80,
    when: () => true,
    text: (a) => {
      const t = GOD_GROUP_TEXTS[a.godBalance.dominant]
      const w = GOD_GROUP_TEXTS[a.godBalance.weakest]
      return `チームの中では「${t.role}」になりやすい人。反対に「${w.trait}」は控えめなので、${w.role}タイプの人と組むと補い合えます。`
    },
    evidence: (a) => groupEvidence(a, a.godBalance.dominant, a.godBalance.weakest),
  },
  shinsatsuRule('tenotsu', 'relations', 90),
  {
    id: 'peers',
    theme: 'relations',
    priority: 70,
    when: (a) => share(a, 0) >= 0.28 || share(a, 0) < 0.08,
    text: (a) =>
      share(a, 0) >= 0.28
        ? `比劫（仲間の気）が多く、友人や同僚とのつながりが人生を動かします。${
            polarity(a, 0) === 'hen' ? '劫財より比肩が多く、対等な仲間と切磋琢磨するのが得意。' : polarity(a, 0) === 'sei' ? '劫財が多く、人を巻きこむ力と競争心が強め。張り合いすぎには注意。' : '仲間と競い合うことで伸びるタイプです。'
          }`
        : `比劫（仲間の気）が少なく、群れずに自分の道を行くタイプ。少数の信頼できる人との深い関係が支えになります。${
            share(a, 4) >= 0.2 ? '目上や師との縁が、仲間の代わりにあなたを助けてくれます。' : share(a, 1) >= 0.2 ? '作品や表現を通じて、自然に人が集まってきます。' : ''
          }`,
    evidence: (a) => groupEvidence(a, 0),
  },
  {
    id: 'elders',
    theme: 'relations',
    priority: 65,
    when: (a) => share(a, 4) >= 0.25 || share(a, 3) >= 0.28,
    text: (a) =>
      share(a, 4) >= 0.25
        ? `印星が多く、目上の人や先生から可愛がられ、引き立てを受けやすい人。${
            polarity(a, 4) === 'sei' ? '印綬が多く、正統な学びや伝統の中で信頼を得ます。' : polarity(a, 4) === 'hen' ? '偏印が多く、型破りな師や独学の中から大切な知恵を得ます。' : '教えを素直に受け取るほど道が開けます。'
          }`
        : `官星が多く、礼儀や約束を重んじる人。${
            polarity(a, 3) === 'sei' ? '正官が多く、規律正しさで目上の信頼を集めます。' : polarity(a, 3) === 'hen' ? '偏官が多く、頼られると無理をしてでもこたえる親分肌。' : '目上からの信頼は厚い一方、'
          }自分にも人にも厳しくなりやすいので肩の力を抜いて。`,
    evidence: (a) => groupEvidence(a, share(a, 4) >= 0.25 ? 4 : 3),
  },
  {
    id: 'day-stem-combine',
    theme: 'relations',
    priority: 75,
    when: (a) => a.interactions.some((i) => i.kind === 'stemCombine' && i.pair.includes('day')),
    text: (a) => {
      const hit = a.interactions.find((i) => i.kind === 'stemCombine' && i.pair.includes('day'))!
      const other = hit.pair[0] === 'day' ? hit.pair[1] : hit.pair[0]
      const partner = a.chart.pillars[other]!
      const born = COMBINE_ELEMENT[Math.min(a.chart.dayStem, partner.stem) % 5]
      const who = { year: '目上や家族', month: '仕事仲間や上司', hour: '年下や部下', day: '' }[other]
      return `日干 ${STEMS[a.chart.dayStem]} が${PILLAR_LABELS[other]}の ${STEMS[partner.stem]} と干合し、「${ELEMENTS[born]}」の気を生む配置。${who}と特に心を通わせやすく、人を惹きつける力が強い人です。情に流されやすい面もあるので、大事な判断は一晩おいて。`
    },
    evidence: (a) =>
      a.interactions
        .filter((i) => i.kind === 'stemCombine' && i.pair.includes('day'))
        .map((i) => ({ label: `${PILLAR_LABELS[i.pair[0]]} × ${PILLAR_LABELS[i.pair[1]]}`, detail: '干合' })),
  },

  // -------------------------------------------------------------- 家族・晩年
  {
    id: 'year-palace',
    theme: 'family',
    priority: 90,
    when: () => true,
    text: (a) => PALACE_TEXTS.year[a.chart.pillars.year.stemGod!],
    evidence: (a) => [{ label: `年柱（${PALACE_LABELS.year.area}）の天干`, detail: `${STEMS[a.chart.pillars.year.stem]} = ${TEN_GODS[a.chart.pillars.year.stemGod!]}` }],
  },
  {
    id: 'hour-palace',
    theme: 'family',
    priority: 85,
    when: (a) => a.chart.pillars.hour !== null,
    text: (a) => {
      const hour = a.chart.pillars.hour!
      return `${PALACE_TEXTS.hour[hour.stemGod!]}時柱の十二運は「${TWELVE_STAGES[hour.stage]}」。${STAGE_TEXTS[hour.stage].tone}`
    },
    evidence: (a) => {
      const hour = a.chart.pillars.hour!
      return [{ label: `時柱（${PALACE_LABELS.hour.area}）`, detail: `${pillarName(hour)}：天干 ${TEN_GODS[hour.stemGod!]}・十二運 ${TWELVE_STAGES[hour.stage]}` }]
    },
  },
  {
    id: 'no-hour',
    theme: 'family',
    priority: 40,
    when: (a) => a.chart.pillars.hour === null,
    text: () => '出生時刻が分かると、時柱から子どもとの縁や晩年の過ごし方まで読み解けます。',
    evidence: () => [{ label: '時柱', detail: '出生時刻が不明のため未算出' }],
  },
  {
    id: 'family-interaction',
    theme: 'family',
    priority: 75,
    when: (a) => a.interactions.some((i) => i.pair.includes('year') || i.pair.includes('hour')),
    text: (a) => {
      const hit = a.interactions.find((i) => i.pair.includes('year') || i.pair.includes('hour'))!
      return interactionText(hit.kind, hit.pair[0], hit.pair[1])
    },
    evidence: (a) => {
      const hit = a.interactions.find((i) => i.pair.includes('year') || i.pair.includes('hour'))!
      return [{ label: `${PILLAR_LABELS[hit.pair[0]]} × ${PILLAR_LABELS[hit.pair[1]]}`, detail: INTERACTION_LABELS[hit.kind] }]
    },
  },
  shinsatsuRule('kubo', 'family', 70, ['year', 'hour']),
]

// ---------------------------------------------------------------- 3 つのキーワード

export interface Keyword {
  word: string
  source: string
}

/** 命式を象徴する 3 つのキーワード（格局のテーマ・最も強い資質・特徴的な星か五行） */
export function keywordsOf(a: Analysis): Keyword[] {
  const keywords: Keyword[] = [
    { word: PATTERN_TEXTS[a.pattern.kind].theme, source: PATTERN_NAMES[a.pattern.kind] },
    // 格局と同じグループが最多なら、言い換えにならないよう 2 番目の資質を使う
    (() => {
      const g = Math.floor(a.pattern.kind / 2) === a.godBalance.dominant ? a.godBalance.second : a.godBalance.dominant
      return { word: GOD_GROUP_TEXTS[g].trait, source: `資質「${GOD_GROUPS[g]}」` }
    })(),
  ]
  const order: ShinsatsuKind[] = ['kaigo', 'tenotsu', 'toka', 'bunsho', 'kagai', 'ekiba', 'yojin', 'koen']
  const special = order.find((kind) => hasShinsatsu(a, kind))
  if (special) {
    const words: Record<string, string> = {
      kaigo: '大胆な統率力',
      tenotsu: '助けに恵まれる',
      toka: '人を惹きつける',
      bunsho: '学びの才',
      kagai: '孤高の感性',
      ekiba: '動いて開く',
      yojin: '突破力',
      koen: '華やかな愛嬌',
    }
    keywords.push({ word: words[special], source: SHINSATSU_TEXTS[special].name })
  } else {
    const e = elementExtremes(a.chart.elements).strongest
    const words = ['伸びやかな成長', '情熱と表現', '揺るがぬ安定', '潔い決断', 'しなやかな知恵']
    keywords.push({ word: words[e], source: `五行「${ELEMENTS[e]}」が最多` })
  }
  return keywords
}

/** 日干から見た、ある五行のグループ名（例: 木 → 比劫） */
export const elementGroupName = (a: Analysis, element: number) => GOD_GROUPS[elementGroup(a.chart.dayStem, element)]

export const stemElementName = (stem: number) => ELEMENTS[stemElement(stem)]
