// Talks to the editor's Preview Pane: https://sveltiacms.app/docs/api/live-preview
// Loaded only when the site is shown inside a frame, never for visitors.

export type Draft = {
  collection: string
  file?: string
  slug: string
  path: string
  data: Record<string, unknown>
  assets: { path: string; url: string; file: File }[]
}

/**
 * Makes `target` equal to `source` without replacing any object inside it: pages keep parts of their
 * content file in constants, so the nested objects have to stay the same ones.
 */
export function replaceContents(target: object, source: object) {
  const to = target as Record<string, unknown>;
  const from = source as Record<string, unknown>;
  if (Array.isArray(target)) target.length = Math.min(target.length, (source as unknown[]).length);
  else for (const key of Object.keys(to)) if (!(key in from)) delete to[key];
  for (const [key, value] of Object.entries(from)) {
    const old = to[key];
    if (value && old && typeof value === 'object' && typeof old === 'object' && Array.isArray(value) === Array.isArray(old)) {
      replaceContents(old, value);
    } else to[key] = value;
  }
}

const imageUrls = new Map<string, string>()

/** Images not saved yet have an address only the editor can open, so give them one that works here. */
function withLocalImages<T>(value: T, assets: Draft['assets']): T {
  if (typeof value === 'string') {
    let text: string = value
    for (const { url, file } of assets) {
      if (!text.includes(url)) continue
      if (!imageUrls.has(url)) imageUrls.set(url, URL.createObjectURL(file))
      text = text.split(url).join(imageUrls.get(url)!)
    }
    return text as T
  }
  if (Array.isArray(value)) return value.map((item) => withLocalImages(item, assets)) as T
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withLocalImages(v, assets)])) as T
  }
  return value
}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

/** Every text in the draft with its field path, e.g. ["sections.0.heading", "aboutus"]. */
function fieldTexts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return plain(value) ? [[path, plain(value)]] : []
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, item]) => fieldTexts(item, path ? `${path}.${key}` : key))
}

const elementText = (el: Element) =>
  plain(el instanceof HTMLImageElement ? (el.getAttribute('src') ?? '') : (el.textContent ?? ''))

/** Finds the field an element shows: the same text, or a paragraph inside a longer one. */
function findField(el: Element | null, texts: [string, string][]) {
  for (let node = el, depth = 0; node && node !== document.body && depth < 4; node = node.parentElement, depth++) {
    const text = elementText(node)
    if (!text) continue
    const match = texts.find(([, value]) => value === text) ??
      (text.length > 12 ? texts.find(([, value]) => value.includes(text)) : undefined)
    if (match) return match[0]
  }
}

function findElement(keyPath: string, texts: [string, string][]) {
  const value = texts.find(([path]) => path === keyPath)?.[1]
  if (!value) return
  const all = [...document.querySelectorAll('#root *')].reverse()
  return all.find((el) => elementText(el) === value) ??
    all.find((el) => { const text = elementText(el); return text.length > 12 && value.startsWith(text) })
}

export function connectCmsPreview(update: (draft: Draft) => void | Promise<void>) {
  const { port1: port, port2 } = new MessageChannel()
  let texts: [string, string][] = []

  port.onmessage = ({ data: message }) => {
    if (message.type === 'sveltia-cms:ping') port.postMessage({ type: 'sveltia-cms:pong' })
    if (message.type === 'sveltia-cms:scroll-to') {
      findElement(message.keyPath, texts)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    if (message.type === 'sveltia-cms:entry') {
      const data = withLocalImages(message.data, message.assets ?? [])
      texts = fieldTexts(data)
      void update({ ...message, data })
    }
  }

  // Clicking something highlights its field. Links stay put so the draft is not lost.
  document.addEventListener('click', (event) => {
    const target = event.target as Element
    if (target.closest('a')) event.preventDefault()
    const keyPath = findField(target, texts)
    if (keyPath) port.postMessage({ type: 'sveltia-cms:focus', keyPath })
  }, true)

  document.addEventListener('keydown', (event) => {
    if (event.isTrusted && event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      port.postMessage({ type: 'sveltia-cms:escape' })
    }
  })

  window.parent.postMessage({ type: 'sveltia-cms:ready', version: 1 }, window.location.origin, [port2])
}
