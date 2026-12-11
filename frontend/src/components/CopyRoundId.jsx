import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import './CopyRoundId.css'

function copyText(value) {
  let copied = false
  const onCopy = (event) => {
    event.preventDefault()
    event.clipboardData.setData('text/plain', value)
    copied = true
  }
  document.addEventListener('copy', onCopy)
  const area = document.createElement('textarea')
  area.value = value
  area.setAttribute('aria-hidden', 'true')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.left = '0'
  area.style.width = '2em'
  area.style.height = '2em'
  area.style.padding = '0'
  area.style.border = 'none'
  area.style.outline = 'none'
  area.style.boxShadow = 'none'
  area.style.background = 'transparent'
  area.style.fontSize = '16px'
  document.body.appendChild(area)
  const selection = document.getSelection()
  area.focus()
  area.select()
  area.setSelectionRange(0, value.length)
  try {
    copied = document.execCommand('copy') || copied
  } catch {
    copied = false
  }
  document.removeEventListener('copy', onCopy)
  area.remove()
  selection?.removeAllRanges()
  return copied
}

export default function CopyRoundId({ roundId }) {
  const [copied, setCopied] = useState(false)

  const markCopied = () => {
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  const copy = () => {
    const value = String(roundId ?? '')
    if (!value) return
    window.focus()
    if (copyText(value)) {
      markCopied()
      return
    }
    const write = navigator.clipboard?.writeText
    if (!write) return
    write.call(navigator.clipboard, value).then(markCopied).catch(() => {})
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
