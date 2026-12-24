import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * One line of a list of folded sections (.rbl-folds in site.css). The line gives the section's main fact, so a reader can
 * often skip opening it.
 */
export default function Fold({ id, title, fact, children }: { id: string; title: string; fact: ReactNode; children: ReactNode }) {
  return (
    <details id={id} className="rbl-fold">
      <summary>
        <h3>{title}</h3>
        <span>{fact}</span>
        <ChevronDown aria-hidden="true" size={18} strokeWidth={2.25} />
      </summary>
      <div className="rbl-fold-body">{children}</div>
    </details>
  )
}
