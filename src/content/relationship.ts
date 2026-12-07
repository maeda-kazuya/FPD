import type { ItemKey, RelationPurpose, SyncKind } from '../core/relationship'

export const PURPOSE_TEXTS: Record<RelationPurpose, { name: string; lead: string; focus: string }> = {
  love: { name: '恋愛', lead: 'ときめきと心の通い合い', focus: '日干の引き合い・配偶者宮・恋愛の星を重く見ます' },
  marriage: { name: '結婚', lead: '暮らしを共にする安定感', focus: '配偶者宮（日支）の相性と、互いの運を補えるかを重く見ます' },
  work: { name: '仕事', lead: '役割分担と成果', focus: '月支（社会での歩調）と、資質の補い合いを重く見ます' },
  friend: { name: '友人', lead: '一緒にいて楽しいか', focus: '日干・月支の響き合いと、柱どうしの結びつきを広く見ます' },
}

export const RELATION_ITEM_LABELS: Record<ItemKey, { title: string; sub: string }> = {
  dayStem: { title: '日干の相性', sub: '本質・心の結びつき' },
  dayBranch: { title: '日支（配偶者宮）の相性', sub: '日常の居心地・パートナーシップ' },
  monthBranch: { title: '月支の相性', sub: '価値観・社会での歩調' },
  elements: { title: '五行の補い合い', sub: '足りないものを与え合えるか' },
  void: { title: '空亡の関係', sub: '人生のリズム' },
  cross: { title: '柱どうしの結びつき', sub: '四柱すべての合・冲' },
  yojin: { title: '運を補い合えるか', sub: '相手が自分の用神を持っているか' },
  romance: { title: '恋愛の星', sub: '桃花・紅艶が相手の命式にあるか' },
  roles: { title: '資質の組み合わせ', sub: '役割を分担できるか' },
}

/** 新しく加えた項目の、点数に応じた一言 */
export function extraItemText(key: ItemKey, score: number): { label: string; text: string } {
  const level = score >= 80 ? 2 : score >= 60 ? 1 : 0
  const texts: Partial<Record<ItemKey, [string, string][]>> = {
    cross: [
      [
        'ぶつかりが目立つ',
        '柱どうしに冲や刑が多く、生活や考え方の違いが表に出やすい組み合わせ。違いを「刺激」と捉え、役割を分けると長続きします。',
      ],
      ['ほどよい関係', '結びつきとぶつかりが両方ある、ほどよい距離感の組み合わせ。良いときと揉めるときの差を知っておくと安心です。'],
      ['結びつきが多い', 'ふたりの柱のあちこちに合が生まれる、縁の深い組み合わせ。自然と行動を共にする機会が増えていきます。'],
    ],
    yojin: [
      ['補い合いは控えめ', 'お互いの用神をあまり持っていないため、運を与え合うより、自分の足で立つ関係になります。共通の目標を持つと結束が強まります。'],
      ['片方が支える', 'どちらかが相手の用神を持っていて、一方が相手の運を押し上げる関係。支えてもらう側は感謝を言葉にすると循環が生まれます。'],
      ['運を高め合う', 'お互いが相手に足りない五行を持っていて、一緒にいるほど調子が整う関係。ふたりで決めたことは、ひとりのときより実りやすいでしょう。'],
    ],
    romance: [
      ['穏やかな縁', '恋愛の星どうしの反応は控えめ。燃え上がるより、信頼を積み重ねて深まっていく関係です。'],
      ['惹かれ合う', '片方の恋愛の星が相手の命式にあり、自然と相手が魅力的に映る組み合わせです。'],
      ['強く惹かれ合う', '恋愛の星が互いの命式に響き、出会った瞬間から意識しやすい組み合わせ。ときめきが長続きします。'],
    ],
    roles: [
      ['似た者どうし', '得意分野が同じため、ぶつかると譲れない場面も。分担を明確にすると、同じ方向へ全力で進めます。'],
      ['ほどよい違い', '得意分野が少し違い、刺激を与え合える組み合わせです。'],
      ['理想の分担', 'お互いの得意分野がきれいに補い合い、役割分担が自然に決まる組み合わせ。チームとして高い成果を出せます。'],
    ],
  }
  const entry = texts[key]?.[level]
  return entry ? { label: entry[0], text: entry[1] } : { label: '', text: '' }
}

export const SYNC_TEXTS: Record<Exclude<SyncKind, null>, { label: string; text: (a: string, b: string) => string }> = {
  both: { label: 'ふたりとも好調', text: () => 'ふたりの運気がそろって上向く年。引っ越し・結婚・共同の挑戦など、大きな決断に向きます。' },
  aLeads: { label: '支える年', text: (a, b) => `${a}が好調で、${b}は充電期。${a}がリードし、${b}を支えると絆が深まります。` },
  bLeads: { label: '支える年', text: (a, b) => `${b}が好調で、${a}は充電期。${b}がリードし、${a}を支えると絆が深まります。` },
  caution: { label: 'ふたりとも慎重に', text: () => 'ふたりとも運気が落ち着く年。大きな決断は先送りにして、日々の暮らしを丁寧に。' },
}
