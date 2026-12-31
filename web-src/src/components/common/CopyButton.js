import React from 'react'
import { Button } from '@adobe/react-spectrum'

export default function CopyButton ({
  text = '',
  label = 'Copy',
  copiedLabel = 'Copied!',
  timeoutMs = 1800,
  variant = 'secondary'
}) {
  const [copied, setCopied] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const timerRef = React.useRef(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  function scheduleReset () {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      setCopied(false)
      setFailed(false)
      timerRef.current = null
    }, timeoutMs)
  }

  async function handleCopy () {
    if (!text) {
      return
    }
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable')
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setFailed(false)
      scheduleReset()
    } catch {
      setCopied(false)
      setFailed(true)
      scheduleReset()
    }
  }

  const displayLabel = copied ? copiedLabel : (failed ? 'Copy failed' : label)

  return (
    <Button
      variant={variant}
      isDisabled={!text}
      onPress={handleCopy}
    >
      {displayLabel}
    </Button>
  )
}
