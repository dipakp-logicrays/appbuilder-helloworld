export function formatPlainText (html) {
  if (typeof html !== 'string' || html.length === 0) {
    return ''
  }

  const NAMED_ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: '\'',
    nbsp: ' ',
    trade: '™',
    reg: '®',
    copy: '©',
    bull: '•',
    ndash: '–',
    mdash: '—',
    lsquo: '‘',
    rsquo: '’',
    ldquo: '“',
    rdquo: '”',
    hellip: '…',
    times: '×',
    deg: '°',
    frac14: '¼',
    frac12: '½',
    frac34: '¾'
  }

  const withoutBlocks = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|div|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, '')

  const decoded = withoutBlocks.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const code = Number.parseInt(entity.slice(2), 16)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
      }
      if (entity.startsWith('#')) {
        const code = Number.parseInt(entity.slice(1), 10)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
      }
      const lower = entity.toLowerCase()
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : match
    }
  )

  return decoded.replace(/\s+/g, ' ').trim()
}

export function formatPrice (value, currency = 'USD') {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return ''
  }
  const safeCurrency = typeof currency === 'string' && currency.trim() ? currency.trim() : 'USD'
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency
    }).format(value)
  } catch {
    return `${safeCurrency} ${value.toFixed(2)}`
  }
}
