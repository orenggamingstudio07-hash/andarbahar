import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import './CopyRoundId.css'

export default function CopyRoundId({ roundId }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const value = String(roundId)
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      return
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <button
      type="button"
      className="copy-round"
      onClick={copy}
      aria-label={copied ? `Copied round ${roundId}` : `Copy round ${roundId}`}
    >
      <span>{roundId}</span>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </button>
  )
}
