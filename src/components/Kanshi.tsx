import { ELEMENT_TEXTS } from '../content/elements'
import { BRANCHES, STEMS, branchElement, stemElement } from '../core/constants'

/** 五行の色をつけた十干 1 文字 */
export function StemChar({ stem, className = '' }: { stem: number; className?: string }) {
  return (
    <span className={className} style={{ color: ELEMENT_TEXTS[stemElement(stem)].color }}>
      {STEMS[stem]}
    </span>
  )
}

/** 五行の色をつけた十二支 1 文字 */
export function BranchChar({ branch, className = '' }: { branch: number; className?: string }) {
  return (
    <span className={className} style={{ color: ELEMENT_TEXTS[branchElement(branch)].color }}>
      {BRANCHES[branch]}
    </span>
  )
}

/** 干支ひと組（例: 甲子） */
export function PillarChars({ stem, branch, className = '' }: { stem: number; branch: number; className?: string }) {
  return (
    <span className={`font-serif ${className}`}>
      <StemChar stem={stem} />
      <BranchChar branch={branch} />
    </span>
  )
}
