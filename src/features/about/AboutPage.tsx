import { Link } from 'react-router'

const RULES = [
  ['年柱', '年は立春（太陽黄経 315°）で切り替わります。1 月 1 日ではありません。'],
  ['月柱', '月は 12 の「節」（立春・啓蟄・清明…）の瞬間で切り替わります。節入りの時刻は天文計算で分単位まで求めています。'],
  ['日柱', '60 日で一巡する干支を、暦日から求めます。日の切り替わりは 23 時（子の刻の始まり）が既定で、0 時切替も選べます。'],
  ['時柱', '2 時間ごとの十二支に、日干から決まる干を組み合わせます。出生時刻が不明な場合は出しません。'],
  ['真太陽時', '出生地を選ぶと、明石（東経 135°）との経度差と均時差を補正し、太陽の位置に基づく本来の時刻で日柱・時柱を求めます。'],
  ['夏時間', '1948〜1951 年に実施された日本の夏時間は、自動的に標準時へ直して計算します。'],
  ['蔵干・通変星', '地支の蔵干は本気（最後の干）で通変星を出しています。蔵干の配当は流派により異なります。'],
  ['大運', '陽年生まれの男性・陰年生まれの女性は順行、それ以外は逆行。節入りまでの日数を 3 で割って立運の年齢を求めます。'],
  ['身強・身弱', '日主を助ける五行（比劫・印）の割合から簡易的に判定しています。月支は 2 倍に数えます。'],
]

const TERMS = [
  ['日干（日主）', '生まれた日の天干。四柱推命ではこれを「自分自身」として、ほかの干支との関係を読みます。'],
  ['通変星', '日干から見たほかの干との関係を、比肩・食神・正財など 10 種類の星で表したもの。'],
  ['十二運', '日干の勢いを、人の一生（長生・帝旺・墓など）にたとえた 12 段階。'],
  ['五行', '木・火・土・金・水の 5 つの気。命式の中のバランスが、性格や運気の傾向を表します。'],
  ['空亡（天中殺）', '十干と十二支を組み合わせたとき余る 2 つの支。その支が巡る時期は、準備や整理に向くとされます。'],
  ['干合・支合・冲', '干支どうしの結びつき（合）や、ぶつかり合い（冲）。運勢や相性を読む手がかりになります。'],
]

export function AboutPage() {
  return (
    <>
      <section className="card">
        <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">四柱推命と、このサイトについて</h1>
        <p className="mt-3 text-sm sm:text-[15px]">
          四柱推命は、生まれた年・月・日・時を 4 本の柱（四柱）に見立て、それぞれを干支で表した「命式」から、その人の性質や運気の流れを読む東洋の占術です。このサイトでは、入力された生年月日から命式を計算し、あらかじめ用意した鑑定文を組み合わせて結果をお見せしています。
        </p>
        <Link to="/" className="btn-primary mt-5">
          鑑定してみる
        </Link>
      </section>

      <section className="card">
        <h2 className="heading mb-4">ことばの説明</h2>
        <dl className="space-y-3 text-sm sm:text-[15px]">
          {TERMS.map(([term, text]) => (
            <div key={term}>
              <dt className="font-serif text-base text-gold-200">{term}</dt>
              <dd className="text-ink/90">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2 className="heading mb-2">計算のルール</h2>
        <p className="mb-4 text-sm text-mute">
          四柱推命には多くの流派があり、細かな取り決めが異なります。このサイトは次のルールで計算しています。
        </p>
        <dl className="space-y-3 text-sm sm:text-[15px]">
          {RULES.map(([term, text]) => (
            <div key={term} className="grid gap-x-4 sm:grid-cols-[7rem_1fr]">
              <dt className="font-serif text-base text-gold-200">{term}</dt>
              <dd className="text-ink/90">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="hint mt-4">対応範囲は 1900〜2100 年生まれ、時刻は日本時間です。海外生まれには対応していません。</p>
      </section>

      <section className="card">
        <h2 className="heading mb-3">ご利用にあたって</h2>
        <ul className="list-inside list-disc space-y-2 text-sm sm:text-[15px]">
          <li>鑑定結果は娯楽としてお楽しみください。健康・お金・法律など大切な判断は、専門家にご相談ください。</li>
          <li>入力した生年月日などは、すべてお使いの端末の中で計算されます。サーバーへは送信しません。</li>
          <li>「保存」したプロフィールは、この端末のブラウザ（localStorage）にのみ残ります。</li>
          <li>共有用の URL には生年月日などの鑑定条件が含まれます。共有する相手にご注意ください。</li>
        </ul>
      </section>
    </>
  )
}
