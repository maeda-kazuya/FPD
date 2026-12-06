import type { BranchKind, ElementKind, StemKind, VoidKind } from '../core/compatibility'

export const ITEM_LABELS = {
  dayStem: { title: '日干の相性', sub: '本質・心の結びつき' },
  dayBranch: { title: '日支の相性', sub: '日常の居心地・パートナーシップ' },
  monthBranch: { title: '月支の相性', sub: '価値観・社会での歩調' },
  elements: { title: '五行の補い合い', sub: '足りないものを与え合えるか' },
  void: { title: '空亡の関係', sub: '人生のリズム' },
} as const

export const STEM_KIND_TEXTS: Record<StemKind, { label: string; text: string }> = {
  combine: {
    label: '干合',
    text: '日干どうしが「干合」で結ばれる、もっとも縁の深い組み合わせ。出会った瞬間から惹かれ合い、自然とひとつにまとまっていける関係です。',
  },
  generate: {
    label: '相生',
    text: '一方がもう一方を生かす「相生」の関係。支える側と伸びる側の役割が自然に生まれ、一緒にいるほど力が湧いてきます。',
  },
  same: {
    label: '比和',
    text: '同じ五行を持つ「比和」の関係。考え方や感じ方が似ていて分かり合いやすい反面、似ているからこそ譲れずにぶつかることもあります。',
  },
  control: {
    label: '相剋',
    text: '一方がもう一方を抑える「相剋」の関係。違いが大きいぶん刺激的で、お互いを鍛え合えます。相手を変えようとせず、違いを尊重するのがコツです。',
  },
}

export const BRANCH_KIND_TEXTS: Record<BranchKind, { label: string; text: string }> = {
  combine: {
    label: '支合',
    text: '「支合」で結ばれる親密な組み合わせ。一緒にいて落ち着き、暮らしのペースが自然に合います。',
  },
  trine: {
    label: '三合',
    text: '「三合」で力を合わせる組み合わせ。同じ方向を向きやすく、協力して物事を成し遂げられます。',
  },
  same: {
    label: '同じ支',
    text: '同じ支を持つ似た者同士。テンポが合って気楽ですが、短所も似ているので補い合う工夫を。',
  },
  none: {
    label: '特になし',
    text: '強い結びつきも衝突もない、穏やかな関係。適度な距離感で、無理なく付き合っていけます。',
  },
  harm: {
    label: '害',
    text: '「害」の関係で、小さなすれ違いが積もりやすい組み合わせ。察してもらおうとせず、言葉で伝え合いましょう。',
  },
  punish: {
    label: '刑',
    text: '「刑」の関係で、遠慮のなさから摩擦が起きやすい組み合わせ。親しき仲にも礼儀を意識すると安定します。',
  },
  clash: {
    label: '冲',
    text: '正反対の位置で向かい合う「冲」の関係。ぶつかりやすい一方、強く惹かれ合う相手でもあります。ひとりの時間を尊重し合って。',
  },
}

export const ELEMENT_KIND_TEXTS: Record<ElementKind, { label: string; text: string }> = {
  both: {
    label: '互いに補う',
    text: 'お互いに足りない五行を、相手がしっかり持っています。一緒にいることでバランスが整い、ひとりでは出せない力を発揮できます。',
  },
  one: {
    label: '一部を補う',
    text: 'どちらかの足りない五行を、もう一方が補える関係です。助けられた側が感謝を伝えると、良い循環が生まれます。',
  },
  none: {
    label: '似た偏り',
    text: '五行の偏りが似ていて、足りない部分も共通しています。分かり合いやすい反面、同じ弱点を抱えやすいので、外からの助言を取り入れましょう。',
  },
}

export const VOID_KIND_TEXTS: Record<VoidKind, { label: string; text: string }> = {
  shared: {
    label: '同じ空亡',
    text: '空亡（天中殺）が同じグループ。運気の波が重なるので、価値観や人生のタイミングが合いやすい関係です。',
  },
  none: {
    label: '影響なし',
    text: '空亡による特別な影響はありません。それぞれのリズムを尊重しながら歩める関係です。',
  },
  oneWay: {
    label: '片方に空亡',
    text: '片方の日支が、もう一方の空亡にあたります。理屈を超えて惹かれやすい一方、つかみどころのなさを感じることも。期待しすぎず自然体で。',
  },
  mutual: {
    label: '互いに空亡',
    text: 'お互いの日支が相手の空亡にあたる、不思議な縁。強く惹かれ合う反面、現実面ではすれ違いやすいので、約束ごとを具体的に決めておきましょう。',
  },
}

export function gradeOf(total: number): { label: string; text: string } {
  if (total >= 85) {
    return {
      label: '最高の相性',
      text: '命式どうしがよく響き合う、めったにない好相性です。自然体で一緒にいるだけで、お互いの運を高め合えます。',
    }
  }
  if (total >= 72) {
    return {
      label: 'とても良い相性',
      text: '支え合いながら成長していける、恵まれた組み合わせです。小さな違いも、ふたりの味わいになります。',
    }
  }
  if (total >= 60) {
    return {
      label: '良い相性',
      text: '無理なく付き合える、バランスの取れた関係です。思いやりを言葉にすると、絆がさらに深まります。',
    }
  }
  if (total >= 48) {
    return {
      label: '歩み寄りで育つ相性',
      text: '違いを感じる場面もありますが、そのぶん学びの多い関係です。相手のペースを尊重することが鍵になります。',
    }
  }
  return {
    label: '刺激し合う相性',
    text: 'タイプの違いがはっきりした組み合わせです。分かり合うには努力が要りますが、自分にないものを教えてくれる貴重な相手です。',
  }
}
