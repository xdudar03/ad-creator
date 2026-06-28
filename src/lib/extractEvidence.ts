import type { PageEvidence } from '#/types/PageEvidence'
import * as cheerio from 'cheerio'

type PageEvidenceErrorCode =
  | 'access_denied'
  | 'fetch_failed'
  | 'invalid_content_type'
  | 'invalid_url'
  | 'network_error'

type ImageAttributeReader = {
  attr: (name: string) => string | undefined
}

export class PageEvidenceError extends Error {
  status: number
  code: PageEvidenceErrorCode

  constructor(
    message: string,
    {
      status,
      code,
      cause,
    }: { status: number; code: PageEvidenceErrorCode; cause?: unknown },
  ) {
    super(message, { cause })
    this.name = 'PageEvidenceError'
    this.status = status
    this.code = code
  }
}

const BROWSER_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
} satisfies HeadersInit

const MAX_HEADINGS = 20
const MAX_TEXT_SNIPPETS = 40
const MAX_IMAGES = 12
const MAX_COLORS = 8
const DEFAULT_BROWSERLESS_CONTENT_URL =
  'https://production-sfo.browserless.io/content'
const BROWSERLESS_RENDER_TIMEOUT_MS = 30_000
const MIN_AD_IMAGE_WIDTH = 240
const MIN_AD_IMAGE_HEIGHT = 140
const BAD_IMAGE_URL_PARTS = [
  'avatar',
  'badge',
  'blank',
  'favicon',
  'icon',
  'loader',
  'loading',
  'logo',
  'pixel',
  'placeholder',
  'sprite',
  'tracking',
]

export function isJsRenderedPage(html: string): boolean {
  const $ = cheerio.load(html)

  $('script, style, noscript, iframe, svg').remove()

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim()
  const headings = $('h1, h2, h3').length
  const paragraphs = $('p, li').length

  const hasRootOnly =
    $("#root, #app, [data-reactroot], [id='__next'], [id='svelte']").length > 0

  return (
    bodyText.length < 300 || (hasRootOnly && headings === 0 && paragraphs === 0)
  )
}

export async function extractPageEvidence(
  inputUrl: string,
): Promise<PageEvidence> {
  const url = normalizeInputUrl(inputUrl)
  const response = await fetchPage(url)
  const html = await response.text()
  const staticEvidence = extractEvidenceFromHtml(html, url)

  if (!shouldTryRenderedFallback(html, staticEvidence)) {
    return staticEvidence
  }

  const renderedHtml = await fetchRenderedPageHtml(url)
  if (!renderedHtml) {
    return staticEvidence
  }

  const renderedEvidence = extractEvidenceFromHtml(renderedHtml, url)
  return evidenceScore(renderedEvidence) > evidenceScore(staticEvidence)
    ? renderedEvidence
    : staticEvidence
}

function extractEvidenceFromHtml(html: string, url: string): PageEvidence {
  const $ = cheerio.load(html)

  $('script, style, noscript, iframe, svg').remove()

  return {
    url,
    title: cleanText($('title').first().text()) || null,
    metaDescription: getMeta($, 'description'),
    ogTitle: getMeta($, 'og:title'),
    ogDescription: getMeta($, 'og:description'),
    headings: extractHeadings($),
    textSnippets: extractTextSnippets($),
    colors: extractColors(html),
    images: extractImages($, url).slice(0, MAX_IMAGES),
  }
}

function shouldTryRenderedFallback(
  html: string,
  evidence: PageEvidence,
): boolean {
  return isJsRenderedPage(html) || evidence.textSnippets.length === 0
}

async function fetchRenderedPageHtml(url: string): Promise<string | null> {
  const token = process.env.BROWSERLESS_TOKEN ?? process.env.BROWSERLESS_API_KEY
  if (!token) {
    console.warn(
      'JS-rendered page detected, but BROWSERLESS_TOKEN is not configured.',
    )
    return null
  }

  let endpoint: URL
  try {
    endpoint = new URL(
      process.env.BROWSERLESS_CONTENT_URL ?? DEFAULT_BROWSERLESS_CONTENT_URL,
    )
  } catch (error) {
    console.warn('Invalid BROWSERLESS_CONTENT_URL.', error)
    return null
  }

  if (!endpoint.searchParams.has('token')) {
    endpoint.searchParams.set('token', token)
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        url,
        gotoOptions: {
          waitUntil: 'networkidle2',
          timeout: BROWSERLESS_RENDER_TIMEOUT_MS,
        },
      }),
    })

    if (!response.ok) {
      console.warn(`Browserless render failed: ${response.status}`)
      return null
    }

    return response.text()
  } catch (error) {
    console.warn('Browserless render failed.', error)
    return null
  }
}

function evidenceScore(evidence: PageEvidence): number {
  return (
    evidence.textSnippets.length * 3 +
    evidence.headings.length +
    evidence.images.length +
    Number(Boolean(evidence.metaDescription)) +
    Number(Boolean(evidence.ogDescription))
  )
}

async function fetchPage(url: string): Promise<Response> {
  let response: Response

  try {
    response = await fetch(url, { headers: BROWSER_HEADERS })
  } catch (error) {
    throw new PageEvidenceError(
      'Could not reach the website. Check the URL and try again.',
      { status: 502, code: 'network_error', cause: error },
    )
  }

  if (!response.ok) {
    throw new PageEvidenceError(getFetchFailureMessage(response.status), {
      status: response.status === 403 ? 403 : 502,
      code: response.status === 403 ? 'access_denied' : 'fetch_failed',
    })
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) {
    throw new PageEvidenceError(`Expected HTML, got: ${contentType}`, {
      status: 415,
      code: 'invalid_content_type',
    })
  }

  return response
}

function normalizeInputUrl(input: string): string {
  const withProtocol = /^https?:\/\//i.test(input) ? input : `https://${input}`
  let url: URL

  try {
    url = new URL(withProtocol)
  } catch (error) {
    throw new PageEvidenceError('Enter a valid website URL.', {
      status: 400,
      code: 'invalid_url',
      cause: error,
    })
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new PageEvidenceError('Only http/https URLs are allowed.', {
      status: 400,
      code: 'invalid_url',
    })
  }

  return url.toString()
}

function extractHeadings($: cheerio.CheerioAPI): Array<string> {
  return unique(
    $('h1, h2, h3')
      .map((_, el) => cleanText($(el).text()))
      .get()
      .filter(Boolean),
  ).slice(0, MAX_HEADINGS)
}

function extractTextSnippets($: cheerio.CheerioAPI): Array<string> {
  return unique(
    $(
      [
        'main p',
        'main li',
        'main blockquote',
        'article p',
        'article li',
        'article blockquote',
        'section p',
        'section li',
        'section blockquote',
        'body p',
        'body li',
        'body blockquote',
        'body q',
        'body [itemprop="text"]',
        'body .text',
        'body [class*="quote"]',
      ].join(', '),
    )
      .map((_, el) => cleanText($(el).text()))
      .get()
      .filter((text) => text.length >= 40 && text.length <= 500),
  ).slice(0, MAX_TEXT_SNIPPETS)
}

function getFetchFailureMessage(status: number): string {
  if (status === 403) {
    return 'This website blocked automated access, so its page evidence could not be extracted.'
  }

  if (status === 404) {
    return 'The website page could not be found.'
  }

  return `Failed to fetch page: ${status}`
}

function getMeta($: cheerio.CheerioAPI, nameOrProperty: string): string | null {
  const value =
    $(`meta[name="${nameOrProperty}"]`).attr('content') ??
    $(`meta[property="${nameOrProperty}"]`).attr('content')

  const cleaned = cleanText(value ?? '')
  return cleaned || null
}

function cleanText(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim()
}

function unique<T>(items: Array<T>): Array<T> {
  return [...new Set(items)]
}

function toAbsoluteUrl(
  value: string | undefined,
  baseUrl: string,
): string | null {
  if (!value) return null

  try {
    return new URL(value, baseUrl).toString()
  } catch {
    return null
  }
}

function extractImages(
  $: cheerio.CheerioAPI,
  baseUrl: string,
): PageEvidence['images'] {
  const images: PageEvidence['images'] = []

  const ogImage = getMeta($, 'og:image')
  const absoluteOgImage = toAbsoluteUrl(ogImage ?? undefined, baseUrl)

  if (absoluteOgImage && isLikelyAdImageUrl(absoluteOgImage)) {
    images.push({
      url: absoluteOgImage,
      alt: null,
      source: 'og',
    })
  }

  $('img').each((_, el) => {
    const image = $(el)
    const src =
      bestSrcFromSrcset(image.attr('srcset') ?? image.attr('data-srcset')) ??
      image.attr('data-src') ??
      image.attr('data-lazy-src') ??
      image.attr('data-original') ??
      image.attr('src')

    const absolute = toAbsoluteUrl(src, baseUrl)
    if (!absolute || !isLikelyAdImageUrl(absolute)) return

    const width = readNumericAttr(image, 'width')
    const height = readNumericAttr(image, 'height')
    if (!hasUsefulAdImageSize(width, height)) return

    images.push({
      url: absolute,
      alt: cleanText(image.attr('alt') ?? '') || null,
      source: 'img',
      width,
      height,
    })
  })

  return dedupeBy(images, (image) => image.url)
}

function bestSrcFromSrcset(srcset: string | undefined): string | undefined {
  if (!srcset) return undefined

  let bestCandidate: { src: string; score: number } | null = null

  for (const candidate of srcset.split(',')) {
    const [src, descriptor] = candidate.trim().split(/\s+/)
    if (!src) continue

    const score = descriptor ? Number.parseFloat(descriptor) : 1
    if (!bestCandidate || score > bestCandidate.score) {
      bestCandidate = { src, score }
    }
  }

  return bestCandidate?.src
}

function readNumericAttr(image: ImageAttributeReader, name: string) {
  const value = image.attr(name)
  if (!value) return undefined

  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

function hasUsefulAdImageSize(
  width: number | undefined,
  height: number | undefined,
): boolean {
  if (width !== undefined && width < MIN_AD_IMAGE_WIDTH) return false
  if (height !== undefined && height < MIN_AD_IMAGE_HEIGHT) return false

  if (width !== undefined && height !== undefined) {
    const aspectRatio = width / height
    return aspectRatio >= 0.35 && aspectRatio <= 4.5
  }

  return true
}

function isLikelyAdImageUrl(url: string): boolean {
  if (url.startsWith('data:')) return false

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }

  const pathname = parsed.pathname.toLowerCase()
  if (/\.(svg|ico)(?:$|\?)/.test(pathname)) return false

  const searchable = decodeURIComponent(
    `${parsed.hostname}${parsed.pathname}`,
  ).toLowerCase()

  return !BAD_IMAGE_URL_PARTS.some((part) => searchable.includes(part))
}

function extractColors(html: string): Array<string> {
  const colors = new Set<string>()

  const hexMatches = html.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []
  for (const color of hexMatches) {
    colors.add(color.toLowerCase())
  }

  return [...colors]
    .filter((color) => !['#fff', '#ffffff', '#000', '#000000'].includes(color))
    .slice(0, MAX_COLORS)
}

function dedupeBy<T>(items: Array<T>, getKey: (item: T) => string): Array<T> {
  const seen = new Set<string>()
  const result: Array<T> = []

  for (const item of items) {
    const key = getKey(item)
    if (seen.has(key)) continue

    seen.add(key)
    result.push(item)
  }

  return result
}
