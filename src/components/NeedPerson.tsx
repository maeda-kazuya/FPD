import { Link } from 'react-router'

/** 鑑定条件が URL にないときの案内 */
export function NeedPerson({ what }: { what: string }) {
  return (
    <section className="card text-center">
      <h1 className="heading">生年月日を入力してください</h1>
      <p className="mt-3 text-sm text-mute">{what}を見るには、まず生年月日の入力が必要です。</p>
      <Link to="/" className="btn-primary mt-5">
        入力画面へ
      </Link>
    </section>
  )
}
