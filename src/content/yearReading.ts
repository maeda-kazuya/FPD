import { PILLAR_LABELS } from '../core/analysis'
import type { Analysis, Evidence } from '../core/analysis'
import { BRANCHES, ELEMENTS, STEMS, TEN_GODS, TWELVE_STAGES, pillarName, stemElement } from '../core/constants'
import { elementExtremes } from '../core/elements'
import type { Fortune } from '../core/fortune'
import type { BranchRelation } from '../core/relations'
import type { YearPillarRelation, YearReading, YearTheme } from '../core/yearReading'
import { activeRelations } from '../core/yearReading'
import type { PillarKey } from '../core/types'
import { HEALTH_TEXTS } from './health'
import { TEN_GOD_TEXTS } from './tenGods'
import { STAGE_TEXTS } from './twelveStages'
import { YOJIN_TEXTS } from './yojin'

export type YearSection = 'overview' | YearTheme
export const YEAR_SECTIONS: YearSection[] = ['overview', 'work', 'love', 'money', 'health', 'relations']

export const YEAR_SECTION_LABELS: Record<YearSection, { title: string; lead: string }> = {
  overview: { title: '総評', lead: '巡る星・十二運・用神・大運から見た 1 年の流れ' },
  work: { title: '仕事・学び', lead: '月柱（仕事の宮）と、巡る星の働き' },
  love: { title: '恋愛・結婚', lead: '日支（配偶者宮）と恋愛の星' },
  money: { title: 'お金', lead: '財の星と、身強・身弱との相性' },
  health: { title: '健康', lead: '五行の偏りと十二運の勢い（体調管理の目安です）' },
  relations: { title: '人間関係・家族', lead: '年柱（家族）・時柱（子ども・部下）との関係' },
}

export const THEME_NAMES: Record<YearTheme, string> = {
  work: '仕事・学び',
  love: '恋愛・対人',
  money: '金運',
  health: '健康',
  relations: '人間関係',
}

interface Ctx {
  a: Analysis
  y: YearReading
}

interface YearRule {
  id: string
  section: YearSection
  priority: number
  when: (c: Ctx) => boolean
  text: (c: Ctx) => string
  evidence: (c: Ctx) => Evidence[]
}

export interface YearParagraph {
  id: string
  text: string
  evidence: Evidence[]
}

// ---------------------------------------------------------------- 小さな道具

const yearName = (c: Ctx) => `${c.y.year}年`
const pillarOf = (c: Ctx) => pillarName(c.y.fortune.pillar)
const god = (c: Ctx) => c.y.fortune.god
const stage = (c: Ctx) => c.y.fortune.stage
const isWeak = (c: Ctx) => c.a.chart.strength === 'weak'
const rel = (c: Ctx, key: PillarKey): YearPillarRelation | undefined => c.y.relations.find((r) => r.key === key)
const has = (c: Ctx, key: PillarKey, kind: BranchRelation) => Boolean(rel(c, key)?.branch.includes(kind))
const tenkoku = (c: Ctx, key: PillarKey) => Boolean(rel(c, key)?.tenkoku)
const star = (c: Ctx, s: YearReading['stars'][number]) => c.y.stars.includes(s)

const RELATION_NAMES: Record<BranchRelation, string> = { combine: '支合', trine: '三合', clash: '冲', punish: '刑', harm: '害' }

const godEvidence = (c: Ctx): Evidence => ({
  label: `${yearName(c)}の干支 ${pillarOf(c)}`,
  detail: `天干 ${STEMS[c.y.fortune.pillar.stem]} は日干 ${STEMS[c.a.chart.dayStem]} から見て「${TEN_GODS[god(c)]}」`,
})
const stageEvidence = (c: Ctx): Evidence => ({
  label: `十二運「${TWELVE_STAGES[stage(c)]}」`,
  detail: `日干 ${STEMS[c.a.chart.dayStem]} が年支 ${BRANCHES[c.y.fortune.pillar.branch]} に巡ったときの勢い`,
})
const relEvidence = (c: Ctx, key: PillarKey, kind: string): Evidence => ({
  label: `年支 ${BRANCHES[c.y.fortune.pillar.branch]} × ${PILLAR_LABELS[key]}の ${BRANCHES[c.a.chart.pillars[key]!.branch]}`,
  detail: kind,
})
const strengthEvidence = (c: Ctx): Evidence => ({
  label: '日主の強さ',
  detail: { strong: '身強', balanced: '中和', weak: '身弱' }[c.a.chart.strength],
})
const starEvidence = (name: string, detail: string): Evidence => ({ label: name, detail })

const godText = (c: Ctx, key: 'overview' | 'work' | 'love' | 'money' | 'advice') =>
  TEN_GOD_TEXTS[god(c)].fortune[key].replace('{期間}', yearName(c))

// ---------------------------------------------------------------- ルール

const RULES: YearRule[] = [
  // ---- 総評
  {
    id: 'ov-god',
    section: 'overview',
    priority: 100,
    when: () => true,
    text: (c) => `${yearName(c)}（${pillarOf(c)}）は「${TEN_GODS[god(c)]}」が巡る年。テーマは「${TEN_GOD_TEXTS[god(c)].keyword}」です。${godText(c, 'overview')}`,
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'ov-stage',
    section: 'overview',
    priority: 70,
    when: () => true,
    text: (c) => `勢いを表す十二運は「${TWELVE_STAGES[stage(c)]}」（${STAGE_TEXTS[stage(c)].image}）。${STAGE_TEXTS[stage(c)].tone}`,
    evidence: (c) => [stageEvidence(c)],
  },
  {
    id: 'ov-useful',
    section: 'overview',
    priority: 92,
    when: (c) => c.y.fortune.yojinValue >= 0.4,
    text: (c) =>
      `この年の干支は、あなたの命式を整える用神「${ELEMENTS[c.a.yojin.useful]}」の気を運んできます。いつもより力が出しやすく、迷ったら「動く」ほうを選んで吉。積み残していた計画を進める好機です。`,
    evidence: (c) => [{ label: '用神との関係', detail: `用神 ${ELEMENTS[c.a.yojin.useful]}・巡りの評価 +${c.y.fortune.yojinValue.toFixed(2)}` }],
  },
  {
    id: 'ov-harmful',
    section: 'overview',
    priority: 92,
    when: (c) => c.y.fortune.yojinValue <= -0.4,
    text: (c) =>
      `この年の干支は、命式の偏りを強める忌神「${ELEMENTS[c.a.yojin.harmful]}」の気を帯びています。頑張りが空回りしやすいので、勝負は「準備が整ったものだけ」に絞り、守りと土台づくりを優先すると、翌年以降に大きく実ります。`,
    evidence: (c) => [{ label: '用神との関係', detail: `忌神 ${ELEMENTS[c.a.yojin.harmful]}・巡りの評価 ${c.y.fortune.yojinValue.toFixed(2)}` }],
  },
  {
    id: 'ov-void',
    section: 'overview',
    priority: 95,
    when: (c) => star(c, 'kubo'),
    text: () =>
      'あなたにとって空亡（天中殺）にあたる年です。運が悪い年というより「地盤が緩む年」。独立・結婚・大きな買い物など、新しく大きなことを始めるより、学び・整理・人間関係の見直しに充てると、空亡明けに一気に花開きます。',
    evidence: (c) => [{ label: '空亡', detail: `日柱から出る空亡は ${c.a.chart.voidBranches.map((b) => BRANCHES[b]).join('・')}。年支 ${BRANCHES[c.y.fortune.pillar.branch]} がこれにあたる` }],
  },
  {
    id: 'ov-daiun-same',
    section: 'overview',
    priority: 96,
    when: (c) => c.y.fortune.daiunOverlap === 'same',
    text: () =>
      'いま巡っている大運と同じ干支が重なる「歳運併臨」の年。10 年のテーマが極端なほど強く表に出ます。良い流れなら飛躍、無理を重ねていれば反動も大きくなるので、節度を意識して。',
    evidence: (c) => [{ label: '大運との重なり', detail: `大運 ${c.y.fortune.daiunPillar ? pillarName(c.y.fortune.daiunPillar) : ''} と年の干支が同じ` }],
  },
  {
    id: 'ov-daiun-tenkoku',
    section: 'overview',
    priority: 96,
    when: (c) => c.y.fortune.daiunOverlap === 'tenkoku',
    text: () =>
      '大運と年の干支が天干・地支ともにぶつかる「天剋地冲」の年。積み上げてきたものの見直しを迫られる節目です。変化を拒むより、手放すもの・守るものを早めに決めておくと、新しい流れに乗れます。',
    evidence: (c) => [{ label: '大運との重なり', detail: `大運 ${c.y.fortune.daiunPillar ? pillarName(c.y.fortune.daiunPillar) : ''} と天剋地冲` }],
  },
  {
    id: 'ov-daiun-combine',
    section: 'overview',
    priority: 90,
    when: (c) => c.y.fortune.daiunOverlap === 'combine',
    text: () => '大運と年の天干が引き合う年。10 年単位の流れと 1 年の流れが噛み合い、長く続く縁や仕事のきっかけをつかみやすくなります。',
    evidence: (c) => [{ label: '大運との重なり', detail: `大運 ${c.y.fortune.daiunPillar ? pillarName(c.y.fortune.daiunPillar) : ''} と干合` }],
  },
  {
    id: 'ov-day-tenkoku',
    section: 'overview',
    priority: 97,
    when: (c) => tenkoku(c, 'day'),
    text: () =>
      'あなた自身を表す日柱と、年の干支が正面からぶつかる「天剋地冲」の年。住まい・仕事・パートナーシップのどれかで大きな転機が訪れやすい 1 年です。焦って決めず、変化の中から「本当に大事なもの」を選び取りましょう。',
    evidence: (c) => [relEvidence(c, 'day', '天干・地支ともに冲（天剋地冲）')],
  },
  {
    id: 'ov-day-combine',
    section: 'overview',
    priority: 88,
    when: (c) => Boolean(rel(c, 'day')?.stemCombine),
    text: () => '年の天干が、あなたの日干と引き合う「干合」の年。人や機会を引き寄せる力が高まり、思いがけない縁から物事がまとまっていきます。',
    evidence: (c) => [{ label: `年干 ${STEMS[c.y.fortune.pillar.stem]} × 日干 ${STEMS[c.a.chart.dayStem]}`, detail: '干合' }],
  },
  // ---- 仕事・学び
  {
    id: 'wk-god',
    section: 'work',
    priority: 60,
    when: () => true,
    text: (c) => godText(c, 'work'),
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'wk-month-clash',
    section: 'work',
    priority: 95,
    when: (c) => has(c, 'month', 'clash'),
    text: () =>
      '年支が、仕事の宮である月支とぶつかる「冲」の年。異動・転職・部署やチームの再編など、働く環境が動きやすい流れです。受け身でいると振り回されるので、「次にどうしたいか」を先に描いておくと、変化をキャリアの追い風に変えられます。',
    evidence: (c) => [relEvidence(c, 'month', '冲（仕事の宮が動く）')],
  },
  {
    id: 'wk-month-combine',
    section: 'work',
    priority: 85,
    when: (c) => has(c, 'month', 'combine') || has(c, 'month', 'trine'),
    text: (c) =>
      `年支が月支と${has(c, 'month', 'combine') ? '結びつく「支合」' : '力を合わせる「三合」'}の年。職場での協力関係がまとまり、チームで進める仕事や、取引先との長い付き合いが実を結びます。`,
    evidence: (c) => [relEvidence(c, 'month', has(c, 'month', 'combine') ? '支合' : '三合')],
  },
  {
    id: 'wk-officer-strong',
    section: 'work',
    priority: 88,
    when: (c) => (god(c) === 6 || god(c) === 7) && !isWeak(c),
    text: () => '責任ある立場を任されやすい年。日主に力があるので、昇進・資格・役職の打診は前向きに受けて吉。期待に応えた分だけ評価が積み上がります。',
    evidence: (c) => [godEvidence(c), strengthEvidence(c)],
  },
  {
    id: 'wk-officer-weak',
    section: 'work',
    priority: 88,
    when: (c) => (god(c) === 6 || god(c) === 7) && isWeak(c),
    text: () =>
      '責任や期待が重くのしかかりやすい年。日主の力が控えめなので、ひとりで抱え込むと消耗します。頼れる人・仕組みを早めに確保し、「できること」と「できないこと」をはっきり伝えるのが成功の鍵です。',
    evidence: (c) => [godEvidence(c), strengthEvidence(c)],
  },
  {
    id: 'wk-output',
    section: 'work',
    priority: 75,
    when: (c) => god(c) === 2 || god(c) === 3,
    text: (c) =>
      god(c) === 2
        ? '企画・発信・ものづくりの才能が自然に開く年。楽しみながら取り組めることほど成果につながるので、得意分野で手を挙げましょう。'
        : '鋭い感性と表現力が冴える年。新しいアイデアで現状を変えられる一方、上司や組織への批判が言葉に出やすいので、提案の形で伝えると評価に変わります。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'wk-study',
    section: 'work',
    priority: 72,
    when: (c) => god(c) === 8 || god(c) === 9,
    text: () => '学び・資格・研究に追い風が吹く年。目に見える成果より「力を蓄える」ことに価値がある 1 年なので、講座や読書、専門性を磨く時間を予定に組み込みましょう。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'wk-ekiba',
    section: 'work',
    priority: 78,
    when: (c) => star(c, 'ekiba'),
    text: () => '駅馬が巡る年。出張・転勤・海外との仕事など、移動を伴うチャンスが増えます。腰を据えるより、動いた先で縁が生まれる年です。',
    evidence: () => [starEvidence('駅馬', '年支が、年支・日支の三合から出る駅馬の支にあたる')],
  },
  {
    id: 'wk-tenotsu',
    section: 'work',
    priority: 80,
    when: (c) => star(c, 'tenotsu'),
    text: () => '天乙貴人が巡る年。上司・取引先・目上の人からの引き立てを受けやすく、困ったときに助け舟が現れます。相談ごとは早めに持ちかけて吉。',
    evidence: (c) => [starEvidence('天乙貴人', `日干 ${STEMS[c.a.chart.dayStem]} の天乙貴人の支が年支に巡る`)],
  },
  {
    id: 'wk-peer',
    section: 'work',
    priority: 70,
    when: (c) => god(c) === 0 || god(c) === 1,
    text: (c) =>
      god(c) === 0
        ? '独立心が高まり、自分の裁量で進めたい気持ちが強まる年。副業や独立の準備にも向きますが、根回しを省くと孤立しやすいので注意。'
        : 'ライバルや競争相手の存在が刺激になる年。協力者も現れますが、手柄や取り分の線引きは最初に決めておくのが無難です。',
    evidence: (c) => [godEvidence(c)],
  },

  // ---- 恋愛・結婚
  {
    id: 'lv-god',
    section: 'love',
    priority: 60,
    when: () => true,
    text: (c) => godText(c, 'love'),
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'lv-day-clash',
    section: 'love',
    priority: 95,
    when: (c) => has(c, 'day', 'clash'),
    text: () =>
      '年支が、配偶者宮である日支とぶつかる「冲」の年。恋愛・結婚・同居・引っ越しなど、パートナーシップと住まいに動きが出やすい流れです。関係を進める決断にも、見直す決断にもなりうるので、感情的な即決は避け、話し合いの時間をしっかり取りましょう。',
    evidence: (c) => [relEvidence(c, 'day', '冲（配偶者宮が動く）')],
  },
  {
    id: 'lv-day-combine',
    section: 'love',
    priority: 93,
    when: (c) => has(c, 'day', 'combine'),
    text: () => '年支が配偶者宮と結びつく「支合」の年。縁がまとまりやすく、交際のスタート、婚約・結婚、同居など「ふたりの形」を決めるのに向いた 1 年です。',
    evidence: (c) => [relEvidence(c, 'day', '支合（配偶者宮と結ぶ）')],
  },
  {
    id: 'lv-spouse-star',
    section: 'love',
    priority: 90,
    when: (c) => (c.a.chart.input.gender === 'm' && (god(c) === 4 || god(c) === 5)) || (c.a.chart.input.gender === 'f' && (god(c) === 6 || god(c) === 7)),
    text: (c) =>
      `${c.a.chart.input.gender === 'm' ? '男性にとってパートナーを表す財星' : '女性にとってパートナーを表す官星'}が巡る年。出会いや進展のチャンスが自然と増えます。紹介や仕事関係からの縁も大切に。`,
    evidence: (c) => [godEvidence(c), { label: '性別', detail: c.a.chart.input.gender === 'm' ? '男性は財星を異性の星とみる' : '女性は官星を異性の星とみる' }],
  },
  {
    id: 'lv-toka',
    section: 'love',
    priority: 86,
    when: (c) => star(c, 'toka'),
    text: () => '桃花が巡る年。魅力が引き立ち、人から好意を向けられやすくなります。出会いの場には積極的に。パートナーがいる人は、誤解を招く振る舞いだけ気をつけて。',
    evidence: () => [starEvidence('桃花', '年支が、年支・日支の三合から出る桃花の支にあたる')],
  },
  {
    id: 'lv-koen',
    section: 'love',
    priority: 80,
    when: (c) => star(c, 'koen'),
    text: () => '紅艶が巡る年。華やかさが増し、印象に残る出会いがありそう。見た目や装いを少し変えると、運気の後押しを受けやすくなります。',
    evidence: (c) => [starEvidence('紅艶', `日干 ${STEMS[c.a.chart.dayStem]} の紅艶の支が年支に巡る`)],
  },
  {
    id: 'lv-rival',
    section: 'love',
    priority: 74,
    when: (c) => god(c) === 1,
    text: () => '劫財の年は、恋のライバルや三角関係の気配も。気になる相手には、迷うより先に気持ちを伝えたほうが後悔がありません。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'lv-void',
    section: 'love',
    priority: 78,
    when: (c) => star(c, 'kubo'),
    text: () => '空亡の年は、新しく始まる関係が長続きしにくいとされます。出会いは楽しみつつ、結婚などの大きな決断は相手をよく知ってから。',
    evidence: () => [starEvidence('空亡', '年支が空亡にあたる')],
  },
  {
    id: 'lv-day-punish',
    section: 'love',
    priority: 76,
    when: (c) => has(c, 'day', 'punish') || has(c, 'day', 'harm'),
    text: (c) => `配偶者宮と「${has(c, 'day', 'punish') ? '刑' : '害'}」の関係になる年。身近な人ほど言葉の行き違いが起きやすいので、察してもらうのを待たず、こまめに言葉にしましょう。`,
    evidence: (c) => [relEvidence(c, 'day', has(c, 'day', 'punish') ? '刑' : '害')],
  },

  // ---- お金
  {
    id: 'mn-god',
    section: 'money',
    priority: 60,
    when: () => true,
    text: (c) => godText(c, 'money'),
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'mn-wealth-strong',
    section: 'money',
    priority: 90,
    when: (c) => (god(c) === 4 || god(c) === 5) && !isWeak(c),
    text: (c) =>
      god(c) === 4
        ? '大きなお金が動きやすい偏財の年。日主に力があるので、副収入・臨時収入・商売のチャンスを形にできます。入ったお金の行き先を決めておくと、出ていくお金も整います。'
        : 'こつこつ積み上げたものが収入に変わる正財の年。日主に力があるので、昇給や貯蓄の目標を立てると着実に達成できます。',
    evidence: (c) => [godEvidence(c), strengthEvidence(c)],
  },
  {
    id: 'mn-wealth-weak',
    section: 'money',
    priority: 90,
    when: (c) => (god(c) === 4 || god(c) === 5) && isWeak(c),
    text: () => '財の星が巡るものの、日主の力が控えめなため「入るけれど出ていく」年になりがち。欲張って手を広げず、確実に回収できるものだけに絞るのがコツです。',
    evidence: (c) => [godEvidence(c), strengthEvidence(c)],
  },
  {
    id: 'mn-rob',
    section: 'money',
    priority: 88,
    when: (c) => god(c) === 1,
    text: () => '劫財の年は、付き合いや見栄による出費、お金の貸し借りのトラブルが起きやすい流れ。保証人や共同出資は慎重に。仲間への投資は「戻らなくてもよい額」まで。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'mn-learn',
    section: 'money',
    priority: 70,
    when: (c) => god(c) === 8 || god(c) === 9,
    text: () => '印星の年は、目先の収入より自己投資が後で大きく返ってくる年。資格・学び・健康への出費は「未来の収入」と考えて惜しまずに。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'mn-harmful',
    section: 'money',
    priority: 80,
    when: (c) => c.y.fortune.yojinValue <= -0.4,
    text: (c) => `忌神の気が強まる年なので、大きな投資や借り入れは見送りが無難。とくに「${YOJIN_TEXTS[c.a.yojin.harmful].avoid}」に当てはまる場面でのお金の判断は、一晩おいてから。`,
    evidence: (c) => [{ label: '忌神', detail: ELEMENTS[c.a.yojin.harmful] }],
  },
  {
    id: 'mn-useful',
    section: 'money',
    priority: 78,
    when: (c) => c.y.fortune.yojinValue >= 0.4,
    text: (c) => `用神の気が巡る年は、判断が冴えてお金の流れも整いやすくなります。用神「${ELEMENTS[c.a.yojin.useful]}」に関わる分野（${YOJIN_TEXTS[c.a.yojin.useful].fields}）への投資や仕事は、とくに実りやすいでしょう。`,
    evidence: (c) => [{ label: '用神', detail: ELEMENTS[c.a.yojin.useful] }],
  },

  // ---- 健康
  {
    id: 'hl-excess',
    section: 'health',
    priority: 85,
    when: (c) => stemElement(c.y.fortune.pillar.stem) === elementExtremes(c.a.chart.elements).strongest,
    text: (c) => {
      const e = stemElement(c.y.fortune.pillar.stem)
      return `もともと多い「${ELEMENTS[e]}」の気が、年の干支でさらに強まります。${HEALTH_TEXTS[e].excess}`
    },
    evidence: (c) => [{ label: `年干 ${STEMS[c.y.fortune.pillar.stem]} の五行`, detail: `${ELEMENTS[stemElement(c.y.fortune.pillar.stem)]}（命式で最も多い五行）・${HEALTH_TEXTS[stemElement(c.y.fortune.pillar.stem)].organs}` }],
  },
  {
    id: 'hl-supply',
    section: 'health',
    priority: 75,
    when: (c) => stemElement(c.y.fortune.pillar.stem) === elementExtremes(c.a.chart.elements).weakest,
    text: (c) => {
      const e = stemElement(c.y.fortune.pillar.stem)
      return `命式に少ない「${ELEMENTS[e]}」の気を、年の干支が補ってくれます。${HEALTH_TEXTS[e].organs}の調子が整いやすく、体質改善や新しい健康習慣を始めるのに向いた年です。`
    },
    evidence: (c) => [{ label: `年干 ${STEMS[c.y.fortune.pillar.stem]} の五行`, detail: `${ELEMENTS[stemElement(c.y.fortune.pillar.stem)]}（命式で最も少ない五行）` }],
  },
  {
    id: 'hl-low-stage',
    section: 'health',
    priority: 88,
    when: (c) => [6, 7, 8, 9].includes(stage(c)),
    text: (c) => `十二運が「${TWELVE_STAGES[stage(c)]}」の年は、エネルギーが内にこもりやすく、無理がききにくい時期。睡眠と休息を予定に組み込み、疲れのサインを見逃さないようにしましょう。`,
    evidence: (c) => [stageEvidence(c)],
  },
  {
    id: 'hl-high-stage',
    section: 'health',
    priority: 65,
    when: (c) => [2, 3, 4].includes(stage(c)),
    text: (c) => `十二運が「${TWELVE_STAGES[stage(c)]}」の年は、体力・気力ともに充実。ただし勢いで予定を詰め込みすぎると、後半に反動が出ることも。`,
    evidence: (c) => [stageEvidence(c)],
  },
  {
    id: 'hl-pressure',
    section: 'health',
    priority: 80,
    when: (c) => god(c) === 6,
    text: () => '偏官の年は、責任感から無理を重ねやすい流れ。気づかないうちに緊張が続き、肩こり・胃腸・睡眠に出やすいので、意識してオフの時間を。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'hl-clash',
    section: 'health',
    priority: 78,
    when: (c) => has(c, 'day', 'clash'),
    text: () => '日支と冲の年は、生活リズムが乱れやすい時期。引っ越しや環境の変化があれば、最初の 1〜2 か月はとくに体調管理を丁寧に。',
    evidence: (c) => [relEvidence(c, 'day', '冲')],
  },
  {
    id: 'hl-base',
    section: 'health',
    priority: 20,
    when: () => true,
    text: (c) => {
      const e = elementExtremes(c.a.chart.elements).weakest
      return `あなたの命式は「${ELEMENTS[e]}」の気が控えめです。${HEALTH_TEXTS[e].lack}`
    },
    evidence: (c) => [{ label: '命式で最も少ない五行', detail: ELEMENTS[elementExtremes(c.a.chart.elements).weakest] }],
  },

  // ---- 人間関係・家族
  {
    id: 'rl-year-clash',
    section: 'relations',
    priority: 88,
    when: (c) => has(c, 'year', 'clash'),
    text: () => '年支が、家系・実家を表す年柱とぶつかる年。実家や親族のことで動きがあったり、親との関係を見直すきっかけが訪れたりしそうです。早めの連絡と話し合いを。',
    evidence: (c) => [relEvidence(c, 'year', '冲（家族の宮が動く）')],
  },
  {
    id: 'rl-year-combine',
    section: 'relations',
    priority: 75,
    when: (c) => has(c, 'year', 'combine') || has(c, 'year', 'trine'),
    text: () => '年柱（家族の宮）と結びつく年。家族や古くからの友人とのつながりが温まり、支えを実感できる 1 年です。',
    evidence: (c) => [relEvidence(c, 'year', has(c, 'year', 'combine') ? '支合' : '三合')],
  },
  {
    id: 'rl-hour-clash',
    section: 'relations',
    priority: 84,
    when: (c) => has(c, 'hour', 'clash'),
    text: () => '年支が、子ども・部下・後輩を表す時柱とぶつかる年。下の世代の自立や環境の変化に向き合う場面がありそう。干渉しすぎず、見守る姿勢が吉です。',
    evidence: (c) => [relEvidence(c, 'hour', '冲（子ども・部下の宮が動く）')],
  },
  {
    id: 'rl-hour-combine',
    section: 'relations',
    priority: 72,
    when: (c) => has(c, 'hour', 'combine') || has(c, 'hour', 'trine'),
    text: () => '時柱（子ども・部下の宮）と結びつく年。後輩や部下、子どもとの関係が深まり、育てたものが頼もしく返ってきます。',
    evidence: (c) => [relEvidence(c, 'hour', has(c, 'hour', 'combine') ? '支合' : '三合')],
  },
  {
    id: 'rl-peer',
    section: 'relations',
    priority: 74,
    when: (c) => god(c) === 0 || god(c) === 1,
    text: () => '比劫の年は、同世代の仲間・同僚との関わりが増える年。心強い味方ができる一方、張り合いも生まれます。「勝ち負け」より「一緒に何ができるか」で付き合うと実りが大きくなります。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'rl-mentor',
    section: 'relations',
    priority: 70,
    when: (c) => god(c) === 8 || god(c) === 9 || star(c, 'tenotsu'),
    text: () => '目上の人・先生・メンターとの縁が深まる年。素直に教えを請うほど、人脈と知恵の両方が広がります。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'rl-words',
    section: 'relations',
    priority: 76,
    when: (c) => god(c) === 3,
    text: () => '傷官の年は、正直さが鋭い言葉になって出やすい年。正しいことほど、伝え方ひとつで味方にも敵にもなります。とくに目上の人には一呼吸おいて。',
    evidence: (c) => [godEvidence(c)],
  },
  {
    id: 'rl-base',
    section: 'relations',
    priority: 20,
    when: () => true,
    text: (c) => {
      const items = activeRelations(c.y)
      return items.length === 0
        ? '年の干支と命式の柱のあいだに強い合・冲はなく、人間関係は穏やかに推移しそうです。自分から声をかけた分だけ、縁が広がります。'
        : `年の干支は、命式の${items.map((r) => PILLAR_LABELS[r.key]).join('・')}と響き合います。その柱が表す領域（年柱＝家族、月柱＝職場、日柱＝パートナー、時柱＝子ども・部下）で、人との関わりが動きやすい 1 年です。`
    },
    evidence: (c) =>
      activeRelations(c.y).length === 0
        ? [{ label: `${c.y.year}年の干支 ${pillarOf(c)}`, detail: '命式のどの柱とも、合・冲・刑・害の関係なし' }]
        : activeRelations(c.y).map((r) => ({
        label: `${c.y.year}年 × ${PILLAR_LABELS[r.key]}`,
        detail: [r.stemCombine && '干合', r.stemClash && '天干の冲', ...r.branch.map((b) => RELATION_NAMES[b])].filter(Boolean).join('・'),
      })),
  },
]

/** テーマごとに、条件に合うルールを優先度の高い順に limit 個まで選ぶ */
export function composeYearReading(a: Analysis, y: YearReading, limit = 4): Record<YearSection, YearParagraph[]> {
  const c: Ctx = { a, y }
  const result = Object.fromEntries(YEAR_SECTIONS.map((s) => [s, [] as YearParagraph[]])) as Record<YearSection, YearParagraph[]>
  const matched = RULES.filter((r) => r.when(c)).sort((x, z) => z.priority - x.priority)
  for (const rule of matched) {
    const list = result[rule.section]
    if (list.length < limit) list.push({ id: rule.id, text: rule.text(c), evidence: rule.evidence(c) })
  }
  return result
}

// ---------------------------------------------------------------- 月の一言・四半期・開運

/** 月の一言。巡る星と勢い、日支・月支との関係から */
export function monthNote(f: Fortune): string {
  const keyword = TEN_GOD_TEXTS[f.god].keyword
  const pace = f.scores.overall >= 72 ? '攻めどき' : f.scores.overall >= 58 ? '着実に前進' : f.scores.overall >= 46 ? '足元を固めて' : '充電を優先'
  const extra: string[] = []
  if (f.stemCombine) extra.push('縁がまとまる')
  if (f.dayRelation === 'clash') extra.push('予定変更・移動に余裕を')
  if (f.dayRelation === 'combine') extra.push('身近な人との絆が深まる')
  if (f.monthRelation === 'clash') extra.push('職場に動き')
  if (f.isVoid) extra.push('新規より準備')
  if (f.tags.includes('toka')) extra.push('出会い運')
  if (f.tags.includes('tenotsu')) extra.push('助けを得やすい')
  return `${keyword}／${pace}${extra.length ? `。${extra.slice(0, 2).join('・')}` : ''}`
}

const QUARTER_TEXT: Record<YearTheme, string> = {
  work: '仕事や学びに力を注ぐと、成果がはっきり見える時期',
  love: '人との縁・恋愛に動きが出やすい時期',
  money: 'お金の流れが良く、計画的な投資や貯蓄に向く時期',
  health: '体調が整いやすく、新しい習慣を始めるのに向く時期',
  relations: '人付き合いが広がり、協力を得やすい時期',
}

export function quarterText(average: number, theme: YearTheme): string {
  const tone = average >= 66 ? '運気が高まる 3 か月。' : average >= 54 ? '安定した 3 か月。' : '慎重に過ごしたい 3 か月。'
  return `${tone}${QUARTER_TEXT[theme]}です。`
}

/** その年の開運アクション */
export function luckyActions(a: Analysis, y: YearReading): string[] {
  const useful = a.yojin.useful
  const yearEl = stemElement(y.fortune.pillar.stem)
  const items = [`用神「${ELEMENTS[useful]}」を取り入れる：${YOJIN_TEXTS[useful].actions}`]
  if (yearEl === useful) items.push(`この年の天干（${STEMS[y.fortune.pillar.stem]}）は用神と同じ「${ELEMENTS[yearEl]}」。年の気そのものが味方なので、新しい挑戦は年の前半から動き出して吉。`)
  else if (yearEl === a.yojin.harmful) items.push(`この年の天干（${STEMS[y.fortune.pillar.stem]}）は忌神と同じ「${ELEMENTS[yearEl]}」。「${YOJIN_TEXTS[yearEl].avoid}」に当てはまる場面では、決断を急がないこと。`)
  else items.push(`この年の天干（${STEMS[y.fortune.pillar.stem]}・${ELEMENTS[yearEl]}）とは穏やかな関係。用神の行動を習慣にするほど、運気の底上げになります。`)
  items.push(`1 年の心がけ：${TEN_GOD_TEXTS[y.fortune.god].fortune.advice}`)
  return items
}
