import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { EvidenceList } from '../../components/Evidence'
import { StemChar } from '../../components/Kanshi'
import { NeedPerson } from '../../components/NeedPerson'
import { Radar } from '../../components/Radar'
import { DAY_MASTERS } from '../../content/dayMaster'
import { DAY_PILLARS } from '../../content/dayPillars'
import { ELEMENT_TEXTS, STRENGTH_TEXTS } from '../../content/elements'
import { GOD_GROUP_TEXTS } from '../../content/godBalance'
import { INTERACTION_LABELS, interactionText } from '../../content/interactions'
import { PATTERN_TEXTS } from '../../content/patterns'
import { READING_RULES, THEME_LABELS, keywordsOf } from '../../content/reading'
import { SHINSATSU_TEXTS } from '../../content/shinsatsu'
import { ROLE_DESCRIPTIONS, YOJIN_TEXTS } from '../../content/yojin'
import { GOD_GROUPS, PATTERN_NAMES, PILLAR_LABELS, elementGroup } from '../../core/analysis'
import type { Analysis } from '../../core/analysis'
import { BRANCHES, ELEMENTS, STEMS, STEM_READINGS, TEN_GODS, hiddenRole, pillarIndex, pillarName } from '../../core/constants'
import { elementExtremes, elementShares } from '../../core/elements'
import { THEMES, composeReading } from '../../core/reading'
import type { Chart } from '../../core/types'
import { jstDate, todayJst } from '../../lib/date'
import { describePerson, usePerson } from '../../lib/person'
import { drawChartCard } from '../../lib/shareImage'
import { addProfile, isSaved, useProfiles } from '../../lib/storage'
import { useAnalysis } from '../../lib/useAnalysis'
import { ShareBar } from '../share/ShareBar'
import { DaiunTimeline } from './DaiunTimeline'
import { PillarTable } from './PillarTable'

const pad = (n: number) => String(n).padStart(2, '0')

function TimeNotes({ chart }: { chart: Chart }) {
  const { time, ambiguousMonth } = chart
  const notes: string[] = []
  if (time.wall) {
    const clock = `${pad(time.wall.hour)}:${pad(time.wall.minute)}`
    const sign = time.correctionMinutes >= 0 ? '+' : '−'
    const diff = `${sign}${Math.abs(time.correctionMinutes)} 分`
    if (time.trueSolar) {
      notes.push(`出生地の経度で補正した地方時 ${clock}（入力時刻から ${diff}${time.dst ? '・夏時間の補正を含む' : ''}）で日柱・時柱を求めています。`)
    } else if (time.dst) {
      notes.push(`当時は夏時間だったため、標準時 ${clock}（${diff}）として計算しています。`)
    } else {
      notes.push('出生地の指定がないため、日本標準時のまま計算しています。')
    }
  } else {
    notes.push('出生時刻が不明のため、年柱・月柱・日柱の三柱で鑑定しています。')
  }
  if (ambiguousMonth) {
    const at = new Date(ambiguousMonth.termUtcMs + 9 * 3600_000)
    const clock = `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`
    notes.push(
      `この日は ${clock} に「${ambiguousMonth.termName}」の節入りがあります。それより前の生まれなら月柱は${pillarName(ambiguousMonth.before)}、後なら${pillarName(ambiguousMonth.after)}です${ambiguousMonth.termName === '立春' ? '。立春は年の変わり目でもあるため、年柱も変わります' : ''}（正午生まれとして表示中）。出生時刻を入力すると確定できます。`,
    )
  }
  return (
    <ul className="mt-4 space-y-1 text-xs text-mute">
      {notes.map((note) => (
        <li key={note}>※ {note}</li>
      ))}
    </ul>
  )
}

const fmt = (utcMs: number) => {
  const d = new Date(utcMs + 9 * 3600_000)
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** 命式を求めた過程。ほかのサイトや本と結果が違うときに、どこで差が出たかを確かめられるようにする */
function CalcDetails({ chart }: { chart: Chart }) {
  const { time, zokan, input } = chart
  const late = Boolean(input.lateZiNextDay)
  const days = Math.floor(zokan.elapsedDays) + 1
  const rows: [string, string][] = [
    ['生まれた瞬間', time.hasTime ? `${fmt(time.utcMs)}（日本標準時）` : `${input.year}年${input.month}月${input.day}日（時刻不明のため正午として計算）`],
  ]
  if (time.wall) {
    const sign = time.correctionMinutes >= 0 ? '+' : '−'
    rows.push([
      '日柱・時柱に使った時刻',
      `${time.wall.year}年${time.wall.month}月${time.wall.day}日 ${pad(time.wall.hour)}:${pad(time.wall.minute)}（${
        time.trueSolar ? `経度差で補正した地方時・${sign}${Math.abs(time.correctionMinutes)} 分` : time.dst ? '夏時間を標準時に直した時刻' : '補正なし'
      }）`,
    ])
  }
  rows.push(['日の切り替わり', late ? '23 時（子の刻）から翌日の日柱' : '0 時（暦どおり）。23 時台の時干は翌日の日干から出します'])
  rows.push(['直前の節入り', `${zokan.setsuName}：${fmt(zokan.setsuUtcMs)}（年柱・月柱はここで切り替わります）`])
  rows.push(['次の節入り', `${zokan.nextSetsuName}：${fmt(zokan.nextSetsuUtcMs)}`])
  rows.push([
    '蔵干の選び方',
    `節入りから ${days} 日目（経過 ${zokan.elapsedDays.toFixed(1)} 日）。各地支でこの日数を司る蔵干を選び、月支では ${STEMS[chart.pillars.month.active]}（${hiddenRole(chart.pillars.month.branch, chart.pillars.month.activeIndex)}）→ 中心星「${TEN_GODS[chart.pillars.month.branchGod]}」`,
  ])
  return (
    <details className="group mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
      <summary className="cursor-pointer list-none text-gold-300 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="mr-1 inline-block transition group-open:rotate-90">
          ▸
        </span>
        計算の詳細（ほかのサイトと結果が違うとき）
      </summary>
      <dl className="mt-3 space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-x-3 sm:grid-cols-[10rem_1fr]">
            <dt className="text-gold-200">{label}</dt>
            <dd className="text-ink/90">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 text-xs text-mute">
        <p>四柱推命は流派で取り決めが異なるため、ほかのサイトや本と違うことがあります。よくある理由は次のとおりです。</p>
        <ul className="mt-1 list-inside list-disc space-y-0.5">
          <li>日の切り替わり（0 時か 23 時か）。23 時台の生まれは日柱が 1 日ずれます。入力画面の設定で切り替えられます。</li>
          <li>出生地の補正の有無。補正すると時刻が数十分動き、刻の境目付近では時柱が変わります。出生地を空欄にすると補正しません。</li>
          <li>節入りを「時刻」で判定しているか「日付」だけで判定しているか。このサイトは分単位の時刻で判定します。節入り当日生まれの年柱・月柱は、時刻で変わります。</li>
          <li>蔵干の選び方（月律分野か本気固定か）と、その日数配分。</li>
        </ul>
      </div>
    </details>
  )
}

function Interactions({ analysis }: { analysis: Analysis }) {
  const items = [...analysis.interactions].sort((a, b) => Number(b.adjacent) - Number(a.adjacent))
  if (items.length === 0) {
    return <p className="mt-4 text-sm text-mute">命式の柱どうしに、目立った合・冲はありません。それぞれの領域が独立して働く、素直な命式です。</p>
  }
  return (
    <div className="mt-5">
      <h3 className="text-sm font-semibold text-gold-300">柱どうしの関係（合・冲）</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {items.map(({ pair: [a, b], kind, adjacent }) => (
          <li key={`${a}-${b}-${kind}`} className="rounded-xl bg-white/[0.04] p-3">
            <span className="mr-2 inline-block rounded-full border border-gold-400/40 px-2 py-0.5 text-xs text-gold-200">
              {PILLAR_LABELS[a]} × {PILLAR_LABELS[b]}・{INTERACTION_LABELS[kind]}
            </span>
            {!adjacent && <span className="text-xs text-mute">（離れた柱なので影響は穏やか）</span>}
            <p className="mt-1">{interactionText(kind, a, b)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Readings({ analysis }: { analysis: Analysis }) {
  const reading = useMemo(() => composeReading(analysis, READING_RULES), [analysis])
  const themes = THEMES.filter((theme) => reading[theme].length > 0)
  return (
    <section className="card">
      <h2 className="heading mb-2">テーマ別の鑑定</h2>
      <p className="text-sm text-mute">命式の複数の要素を組み合わせて読んでいます。各段落の「根拠を見る」で、命式のどこからそう読んだかを確認できます。</p>
      <nav aria-label="鑑定の目次" className="mt-4 flex flex-wrap gap-2">
        {themes.map((theme) => (
          <a
            key={theme}
            href={`#theme-${theme}`}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(`theme-${theme}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            className="rounded-full border border-white/15 px-3 py-1 text-sm text-ink hover:border-gold-400/60 hover:text-gold-200"
          >
            {THEME_LABELS[theme].title}
          </a>
        ))}
      </nav>
      <div className="mt-6 space-y-8">
        {themes.map((theme) => (
          <article key={theme} id={`theme-${theme}`} className="scroll-mt-20">
            <h3 className="font-serif text-xl text-gold-200">{THEME_LABELS[theme].title}</h3>
            <p className="text-xs text-mute">{THEME_LABELS[theme].lead}</p>
            <div className="mt-3 space-y-4 text-sm leading-relaxed sm:text-[15px]">
              {reading[theme].map((p) => (
                <div key={p.id}>
                  <p>{p.text}</p>
                  <EvidenceList items={p.evidence} />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Talents({ analysis }: { analysis: Analysis }) {
  const { chart, godBalance, pattern } = analysis
  const { strongest, weakest } = elementExtremes(chart.elements)
  const strength = STRENGTH_TEXTS[chart.strength]
  const patternText = PATTERN_TEXTS[pattern.kind]
  const dominant = GOD_GROUP_TEXTS[godBalance.dominant]
  const weak = GOD_GROUP_TEXTS[godBalance.weakest]
  return (
    <section className="card">
      <h2 className="heading mb-4">資質と五行のバランス</h2>
      <div className="grid gap-6 md:grid-cols-2">
        <figure>
          <figcaption className="mb-2 text-center text-sm text-gold-300">資質の 5 軸（通変星のグループ）</figcaption>
          <Radar labels={GOD_GROUPS} shares={godBalance.shares} title="資質の 5 軸" />
          <p className="mt-2 text-center text-xs text-mute">
            {GOD_GROUPS.map((g, i) => `${g}＝${GOD_GROUP_TEXTS[i].trait}`).join('／')}
          </p>
        </figure>
        <figure>
          <figcaption className="mb-2 text-center text-sm text-gold-300">五行のバランス</figcaption>
          <Radar
            labels={ELEMENTS}
            shares={elementShares(chart.elements)}
            colors={ELEMENTS.map((_, i) => ELEMENT_TEXTS[i].color)}
            title="五行のバランス"
          />
          <p className="mt-2 text-center text-xs text-mute">
            {strength.label}・日主を支える気 {Math.round(chart.supportRatio * 100)}%
          </p>
        </figure>
      </div>
      <div className="mt-6 grid gap-4 text-sm sm:text-[15px] md:grid-cols-2">
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg text-gold-200">
            いちばん強い資質：{GOD_GROUPS[godBalance.dominant]}
            <span className="ml-2 text-xs text-mute">{dominant.trait}</span>
          </h3>
          <p className="mt-1">{dominant.strong}</p>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg text-gold-200">
            控えめな資質：{GOD_GROUPS[godBalance.weakest]}
            <span className="ml-2 text-xs text-mute">{weak.trait}</span>
          </h3>
          <p className="mt-1">{weak.weak}</p>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg" style={{ color: ELEMENT_TEXTS[strongest].color }}>
            多い五行：{ELEMENTS[strongest]}
            <span className="ml-2 text-xs text-mute">{ELEMENT_TEXTS[strongest].meaning}</span>
          </h3>
          <p className="mt-1">{ELEMENT_TEXTS[strongest].excess}</p>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg" style={{ color: ELEMENT_TEXTS[weakest].color }}>
            少ない五行：{ELEMENTS[weakest]}
            <span className="ml-2 text-xs text-mute">{ELEMENT_TEXTS[weakest].meaning}</span>
          </h3>
          <p className="mt-1">{ELEMENT_TEXTS[weakest].lack}</p>
        </div>
      </div>

      <div className="mt-6 text-sm sm:text-[15px]">
        <h3 className="font-serif text-xl text-gold-200">
          格局：{PATTERN_NAMES[pattern.kind]}
          <span className="ml-2 text-xs text-mute">生き方のテーマ「{patternText.theme}」</span>
        </h3>
        <p className="mt-2">{patternText.life}</p>
        <p className="mt-2">
          <span className="text-gold-300">向いている分野：</span>
          {patternText.jobs.join('、')}
        </p>
        <p className="mt-2">
          <span className="text-gold-300">伸ばし方：</span>
          {patternText.grow}
        </p>
        <EvidenceList items={pattern.evidence} label="格局の判定根拠" />
      </div>
    </section>
  )
}

function Yojin({ analysis }: { analysis: Analysis }) {
  const { yojin, chart } = analysis
  const useful = YOJIN_TEXTS[yojin.useful]
  const order = [0, 1, 2, 3, 4].sort((a, b) => yojin.scores[b] - yojin.scores[a])
  return (
    <section className="card">
      <h2 className="heading mb-2">用神と開運</h2>
      <p className="text-sm text-mute">命式の偏りを整えてくれる五行（用神）を、日主の強さと生まれた季節から判定しています。</p>
      <ol className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
        {order.map((e) => (
          <li
            key={e}
            className={`rounded-xl border px-1 py-2 text-center sm:p-3 ${
              e === yojin.useful ? 'border-gold-400 bg-gold-400/15' : e === yojin.harmful ? 'border-white/20 bg-white/[0.02]' : 'border-white/10 bg-white/[0.03]'
            }`}
          >
            <div className="text-[11px] text-mute sm:text-xs">{yojin.roles[e]}</div>
            <div className="font-serif text-2xl sm:text-3xl" style={{ color: ELEMENT_TEXTS[e].color }}>
              {ELEMENTS[e]}
            </div>
            <div className="text-[11px] text-mute">{GOD_GROUPS[elementGroup(chart.dayStem, e)]}</div>
          </li>
        ))}
      </ol>
      <div className="mt-5 grid gap-4 text-sm sm:text-[15px] md:grid-cols-2">
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg text-gold-200">用神「{ELEMENTS[yojin.useful]}」を取り入れる</h3>
          <p className="mt-1 text-xs text-mute">{ROLE_DESCRIPTIONS.用神}</p>
          <p className="mt-2">
            <span className="text-gold-300">行動：</span>
            {useful.actions}
          </p>
          <p className="mt-1">
            <span className="text-gold-300">伸びる分野：</span>
            {useful.fields}
          </p>
          <p className="mt-1">
            <span className="text-gold-300">色・方角：</span>
            {ELEMENT_TEXTS[yojin.useful].colorName}、{ELEMENT_TEXTS[yojin.useful].direction}／{ELEMENT_TEXTS[yojin.useful].items}
          </p>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-4">
          <h3 className="font-serif text-lg text-gold-200">忌神「{ELEMENTS[yojin.harmful]}」に気をつける</h3>
          <p className="mt-1 text-xs text-mute">{ROLE_DESCRIPTIONS.忌神}</p>
          <p className="mt-2">
            <span className="text-gold-300">避けたい状況：</span>
            {YOJIN_TEXTS[yojin.harmful].avoid}
          </p>
          {yojin.climate !== null && (
            <p className="mt-2">
              <span className="text-gold-300">季節の調整：</span>
              {chart.pillars.month.branch >= 5 && chart.pillars.month.branch <= 7 ? '夏' : '冬'}生まれのため、「{ELEMENTS[yojin.climate]}」で気候を整えることも大切です。
            </p>
          )}
        </div>
      </div>
      <EvidenceList items={yojin.evidence} label="用神の判定根拠" />
    </section>
  )
}

function Shinsatsu({ analysis }: { analysis: Analysis }) {
  if (analysis.shinsatsu.length === 0) return null
  return (
    <section className="card">
      <h2 className="heading mb-2">命式にある星（神殺）</h2>
      <p className="text-sm text-mute">干支の組み合わせから出る補助の星です。出ている柱によって、どの領域で働くかが変わります。</p>
      <ul className="mt-4 grid gap-3 text-sm sm:text-[15px] md:grid-cols-2">
        {analysis.shinsatsu.map(({ kind, pillars }) => {
          const text = SHINSATSU_TEXTS[kind]
          return (
            <li key={kind} className="rounded-xl bg-white/[0.04] p-4">
              <h3 className="font-serif text-lg text-gold-200">
                {text.name}
                <span className="ml-2 text-xs text-mute">
                  {text.reading}・{text.tone === 'good' ? '吉星' : text.tone === 'caution' ? '注意の星' : '吉凶両面'}
                </span>
              </h3>
              <p className="mt-1">{text.meaning}</p>
              <ul className="mt-2 space-y-1 text-mute">
                {pillars.map((key) => (
                  <li key={key}>
                    <span className="text-gold-300">{PILLAR_LABELS[key]}：</span>
                    {text.where[key] ?? ''}
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ChartPage() {
  const person = usePerson()
  const { search } = useLocation()
  const profiles = useProfiles()
  const analysis = useAnalysis(person)
  const [today] = useState(todayJst)
  const keywords = useMemo(() => (analysis ? keywordsOf(analysis) : []), [analysis])

  if (!person || !analysis) return <NeedPerson what="命式" />

  // 12 月・1 月は来年の年間鑑定への入口を出す
  const nextYear =
    today.month === 12 || today.month === 1
      ? (() => {
          const year = today.month === 12 ? today.year + 1 : today.year
          const params = new URLSearchParams(search)
          params.set('v', 'year')
          params.set('on', `${year}-07-01`)
          return { year, search: `?${params}` }
        })()
      : null

  const { chart } = analysis
  const master = DAY_MASTERS[chart.dayStem]
  const dayPillar = DAY_PILLARS[pillarIndex(chart.pillars.day)]
  const saved = isSaved(profiles, person)
  const born = jstDate(chart.time.utcMs)

  return (
    <>
      <section className="card">
        <p className="text-sm text-mute">
          {person.name ? `${person.name} さん・` : ''}
          {describePerson(person)} 生まれ
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <StemChar stem={chart.dayStem} className="font-serif text-7xl leading-none" />
          <div>
            <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">
              日柱「{pillarName(chart.pillars.day)}」— {dayPillar.catchphrase}
            </h1>
            <p className="text-sm text-mute">
              日干 {STEMS[chart.dayStem]}（{STEM_READINGS[chart.dayStem]}）・{master.symbol}の人
            </p>
          </div>
        </div>
        <div className="mt-5">
          <h2 className="text-xs font-semibold tracking-wider text-gold-300">あなたを表す 3 つのキーワード</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {keywords.map((k) => (
              <li key={k.word} className="rounded-xl border border-gold-400/30 bg-gold-400/[0.07] px-3 py-2">
                <div className="font-serif text-lg text-gold-200">{k.word}</div>
                <div className="text-xs text-mute">{k.source}から</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={{ pathname: '/fortune', search }} className="btn-primary">
            今日の運勢
          </Link>
          {nextYear && (
            <Link to={{ pathname: '/fortune', search: nextYear.search }} className="btn-primary">
              {nextYear.year}年の運勢
            </Link>
          )}
          <Link to={{ pathname: '/life', search }} className="btn-ghost">
            人生の運気グラフ
          </Link>
          <Link to={{ pathname: '/compatibility', search }} className="btn-ghost">
            相性を占う
          </Link>
          <button type="button" className="btn-ghost" disabled={saved} onClick={() => addProfile(person)}>
            {saved ? '保存済み' : 'この人を保存'}
          </button>
          <Link to={{ pathname: '/', search }} className="btn-ghost">
            条件を変更
          </Link>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-4">命式</h2>
        <PillarTable chart={chart} shinsatsu={analysis.shinsatsu} />
        <p className="mt-4 text-sm">
          <span className="text-mute">空亡（天中殺）：</span>
          <span className="font-serif text-lg text-gold-200">{chart.voidBranches.map((b) => BRANCHES[b]).join('・')}</span>
        </p>
        <Interactions analysis={analysis} />
        <TimeNotes chart={chart} />
        <CalcDetails chart={chart} />
      </section>

      <Readings analysis={analysis} />
      <Talents analysis={analysis} />
      <Yojin analysis={analysis} />
      <Shinsatsu analysis={analysis} />

      <section className="card">
        <h2 className="heading mb-3">大運（10 年ごとの運気）</h2>
        <DaiunTimeline analysis={analysis} />
      </section>

      <section className="card">
        <h2 className="heading mb-3">結果をシェア</h2>
        <ShareBar
          text={`${person.name ? `${person.name} さん` : '私'}の日柱は「${pillarName(chart.pillars.day)}」— ${dayPillar.catchphrase}。キーワードは ${keywords.map((k) => `#${k.word}`).join(' ')}`}
          draw={() =>
            drawChartCard(
              chart,
              person.name,
              keywords.map((k) => k.word),
              dayPillar.catchphrase,
            )
          }
          fileName={`shichu-${born.year}${pad(born.month)}${pad(born.day)}.png`}
        />
      </section>
    </>
  )
}
