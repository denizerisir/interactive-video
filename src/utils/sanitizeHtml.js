const ALLOWED_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 'p', 'br', 'ul', 'ol', 'li', 'a', 'span', 'div',
])

const DROP_WITH_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'noscript', 'template',
])

const isSafeHref = (rawHref) => {
  if (!rawHref || typeof rawHref !== 'string') return false
  const trimmed = rawHref.trim()
  if (!trimmed) return false
  // Kontrol karakterlerini ve boşlukları kaldırarak protokol kontrolü yap
  const normalized = Array.from(trimmed)
    .filter((ch) => {
      const code = ch.charCodeAt(0)
      return code > 0x1F && code !== 0x7F && !/\s/.test(ch)
    })
    .join('')
    .toLowerCase()
  if (normalized.startsWith('javascript:') || normalized.startsWith('data:') || normalized.startsWith('vbscript:')) {
    return false
  }
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  )
}

const isExternalHref = (href) => {
  const lower = href.trim().toLowerCase()
  return lower.startsWith('https://') || lower.startsWith('http://')
}

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const sanitizeNode = (node, doc) => {
  const children = Array.from(node.childNodes)
  for (const child of children) {
    if (child.nodeType === 1) {
      const tag = child.tagName.toLowerCase()
      if (DROP_WITH_CONTENT_TAGS.has(tag)) {
        node.removeChild(child)
        continue
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Güvenli olmayan etiketleri soy, alt düğümleri koruyarak temizle
        sanitizeNode(child, doc)
        while (child.firstChild) {
          node.insertBefore(child.firstChild, child)
        }
        node.removeChild(child)
        continue
      }

      const attrs = Array.from(child.attributes)
      let safeHrefValue = null
      for (const attr of attrs) {
        const name = attr.name.toLowerCase()
        if (tag === 'a' && name === 'href' && isSafeHref(attr.value)) {
          safeHrefValue = attr.value.trim()
        }
        child.removeAttribute(attr.name)
      }

      if (tag === 'a' && safeHrefValue) {
        child.setAttribute('href', safeHrefValue)
        if (isExternalHref(safeHrefValue)) {
          child.setAttribute('target', '_blank')
          child.setAttribute('rel', 'noopener noreferrer')
        }
      }

      sanitizeNode(child, doc)
    } else if (child.nodeType === 8) {
      // HTML yorumlarını kaldır
      node.removeChild(child)
    }
  }
}

/**
 * Node.js (test) ortamı için DOMParser olmadığında kullanılan güvenli fallback temizleyici.
 */
const sanitizeHtmlFallback = (raw) => {
  let cleaned = raw
  // İçeriğiyle birlikte kaldırılması gereken tehlikeli bloklar
  cleaned = cleaned.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ''
  )
  // Kapanmamış veya self-closing tehlikeli etiketler
  cleaned = cleaned.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*\/?>/gi,
    ''
  )
  // HTML yorumları
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '')

  // Kalan etiketleri allowlist üzerinden süz
  cleaned = cleaned.replace(/<\s*(\/?)\s*([a-zA-Z0-9-]+)([^>]*)>/g, (_match, slash, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) return ''
    if (slash) return `</${tag}>`
    if (tag === 'br') return '<br>'

    if (tag === 'a') {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i)
      const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '').trim() : ''
      if (isSafeHref(href)) {
        const extra = isExternalHref(href) ? ' target="_blank" rel="noopener noreferrer"' : ''
        return `<a href="${escapeAttr(href)}"${extra}>`
      }
      return '<a>'
    }

    return `<${tag}>`
  })

  return cleaned
}

/**
 * Kullanıcı veya yönetici tarafından girilen zengin metin HTML içeriğini XSS'e karşı temizler.
 */
export const sanitizeHtml = (html) => {
  if (!html || typeof html !== 'string') return ''

  if (typeof window !== 'undefined' && typeof window.DOMParser !== 'undefined') {
    const parser = new window.DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    sanitizeNode(doc.body, doc)
    return doc.body.innerHTML
  }

  return sanitizeHtmlFallback(html)
}
