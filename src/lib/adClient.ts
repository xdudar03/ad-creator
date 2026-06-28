import type { Ad } from '#/types/Ads'

type CreateAdsResponse = {
  ok: boolean
  ads: Array<Ad>
  error?: string
}

const URL_CHECK_TIMEOUT_MS = 8_000

export async function checkUrlReachable(inputUrl: string): Promise<string> {
  const normalizedUrl = normalizeInputUrl(inputUrl)
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => {
    controller.abort()
  }, URL_CHECK_TIMEOUT_MS)

  try {
    await fetch(normalizedUrl, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal,
    })

    return normalizedUrl
  } catch (caughtError) {
    if (
      caughtError instanceof DOMException &&
      caughtError.name === 'AbortError'
    ) {
      throw new Error('The website took too long to respond. Try another URL.')
    }

    throw new Error(
      'Could not reach this website. Check the URL and try again.',
    )
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export async function createAds(url: string): Promise<Array<Ad>> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url }),
  })

  const body = (await response.json()) as CreateAdsResponse

  if (!response.ok || !body.ok) {
    throw new Error(body.error || 'Could not generate ads.')
  }

  return body.ads
}

function normalizeInputUrl(input: string): string {
  const withProtocol = /^https?:\/\//i.test(input) ? input : `https://${input}`

  try {
    const url = new URL(withProtocol)

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error()
    }

    return url.toString()
  } catch {
    throw new Error('Enter a valid website URL.')
  }
}
