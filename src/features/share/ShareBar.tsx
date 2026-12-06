import { useState } from 'react'
import { canvasToBlob } from '../../lib/shareImage'

interface Props {
  /** 共有時の一文 */
  text: string
  /** 結果カードを描く関数 */
  draw: () => HTMLCanvasElement
  fileName: string
}

/** 結果の共有（URL コピー・共有シート・画像保存） */
export function ShareBar({ text, draw, fileName }: Props) {
  const [message, setMessage] = useState<string | null>(null)
  const url = window.location.href
  const canShare = typeof navigator.share === 'function'

  const notify = (next: string) => {
    setMessage(next)
    window.setTimeout(() => setMessage(null), 3000)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      notify('URL をコピーしました')
    } catch {
      notify('コピーできませんでした。アドレスバーの URL をコピーしてください')
    }
  }

  const share = async () => {
    try {
      const file = new File([await canvasToBlob(draw())], fileName, { type: 'image/png' })
      const withImage = { title: '四柱暦', text, url, files: [file] }
      await navigator.share(navigator.canShare?.(withImage) ? withImage : { title: '四柱暦', text, url })
    } catch (error) {
      // 共有シートを閉じただけなら何も言わない
      if (error instanceof DOMException && error.name === 'AbortError') return
      notify('共有できませんでした')
    }
  }

  const download = async () => {
    try {
      const blob = await canvasToBlob(draw())
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = fileName
      link.click()
      URL.revokeObjectURL(link.href)
    } catch {
      notify('画像を作成できませんでした')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={copy}>
          URL をコピー
        </button>
        {canShare && (
          <button type="button" className="btn-ghost" onClick={share}>
            共有する
          </button>
        )}
        <button type="button" className="btn-ghost" onClick={download}>
          画像を保存
        </button>
      </div>
      <p className="hint mt-2" aria-live="polite">
        {message ?? '共有 URL には生年月日などの鑑定条件が含まれます。'}
      </p>
    </div>
  )
}
