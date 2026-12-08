import { useId } from 'react'
import { MIN_YEAR } from '../../core/chart'
import { PREFECTURES } from '../../data/prefectures'
import { todayJst } from '../../lib/date'
import { describePerson } from '../../lib/person'
import { useProfiles } from '../../lib/storage'
import { draftFromPerson } from './personDraft'
import type { PersonDraft } from './personDraft'

// 生年月日なので、選べるのは今年（日本時間）まで
const THIS_YEAR = todayJst().year
const YEARS = Array.from({ length: THIS_YEAR - MIN_YEAR + 1 }, (_, i) => THIS_YEAR - i)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

const daysIn = (year: string, month: string) =>
  year && month ? new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() : 31

interface Props {
  value: PersonDraft
  onChange: (next: PersonDraft) => void
  /** 性別欄を出すか（大運にだけ使う） */
  showGender?: boolean
}

export function PersonFields({ value, onChange, showGender = true }: Props) {
  const id = useId()
  const profiles = useProfiles()
  const set = <K extends keyof PersonDraft>(key: K, next: PersonDraft[K]) => {
    const draft = { ...value, [key]: next }
    // 月や年を変えて存在しない日になったら、日を選び直してもらう
    if (Number(draft.day) > daysIn(draft.year, draft.month)) draft.day = ''
    onChange(draft)
  }
  const dayCount = daysIn(value.year, value.month)

  return (
    <div className="space-y-4">
      {profiles.length > 0 && (
        <div>
          <label className="label" htmlFor={`${id}-saved`}>
            保存したプロフィールから選ぶ
          </label>
          <select
            id={`${id}-saved`}
            className="field"
            value=""
            onChange={(e) => {
              const found = profiles.find((p) => p.id === e.target.value)
              if (found) onChange(draftFromPerson(found))
            }}
          >
            <option value="">選択してください</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name ? `${p.name}（${describePerson(p)}）` : describePerson(p)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="label" htmlFor={`${id}-name`}>
          お名前・ニックネーム <span className="hint">（任意）</span>
        </label>
        <input
          id={`${id}-name`}
          className="field"
          maxLength={20}
          autoComplete="off"
          value={value.name}
          onChange={(e) => set('name', e.target.value)}
        />
      </div>

      <fieldset>
        <legend className="label">
          生年月日 <span className="text-xs text-[#f0a090]">（必須）</span>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          <select aria-label="年" className="field" value={value.year} onChange={(e) => set('year', e.target.value)}>
            <option value="">年</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}年
              </option>
            ))}
          </select>
          <select aria-label="月" className="field" value={value.month} onChange={(e) => set('month', e.target.value)}>
            <option value="">月</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}月
              </option>
            ))}
          </select>
          <select aria-label="日" className="field" value={value.day} onChange={(e) => set('day', e.target.value)}>
            <option value="">日</option>
            {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}日
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gold-200">
          <input
            type="checkbox"
            className="size-4 accent-gold-400"
            checked={value.timeKnown}
            onChange={(e) => set('timeKnown', e.target.checked)}
          />
          出生時刻がわかる（時柱まで鑑定する）
        </label>
        {value.timeKnown && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor={`${id}-time`}>
                出生時刻
              </label>
              <input
                id={`${id}-time`}
                type="time"
                className="field"
                value={value.time}
                onChange={(e) => set('time', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor={`${id}-pref`}>
                出生地 <span className="hint">（任意）</span>
              </label>
              <select
                id={`${id}-pref`}
                className="field"
                value={value.pref}
                onChange={(e) => set('pref', e.target.value)}
              >
                <option value="">指定しない（補正なし）</option>
                {PREFECTURES.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <p className="hint sm:col-span-2">
              出生地を選ぶと、明石（東経 135°）との経度差で「地方時」に補正して日柱・時柱を求めます（東京なら約 +19 分）。
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-mute sm:col-span-2">
              <input
                type="checkbox"
                className="size-4 accent-gold-400"
                checked={value.late}
                onChange={(e) => set('late', e.target.checked)}
              />
              23 時（子の刻）から翌日の日柱にする（既定は暦どおり 0 時で切り替え）
            </label>
          </div>
        )}
      </div>

      {showGender && (
        <fieldset>
          <legend className="label">
            性別 <span className="hint">（任意・大運の計算にのみ使います）</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['', '指定しない'],
                ['f', '女性'],
                ['m', '男性'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition ${
                  value.gender === key
                    ? 'border-gold-400 bg-gold-400/20 text-gold-200'
                    : 'border-white/15 text-mute hover:border-gold-400/50'
                }`}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${id}-gender`}
                  checked={value.gender === key}
                  onChange={() => set('gender', key)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  )
}
