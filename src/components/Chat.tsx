import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Ad } from '#/types/Ads'
import { checkUrlReachable, createAds } from '#/lib/adClient'
import type { EditableAdField } from './EditableAdTextarea'
import { AdCard } from './AdCard'
import { UrlSubmitForm } from './UrlSubmitForm'

export function Chat() {
  const [url, setUrl] = useState('')
  const [ads, setAds] = useState<Array<Ad>>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [regeneratingAdIndex, setRegeneratingAdIndex] = useState<number | null>(
    null,
  )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const trimmedUrl = url.trim()
    if (!trimmedUrl || isLoading) {
      return
    }

    setIsLoading(true)
    setError(null)
    setAds([])

    try {
      setStatus('Checking website...')
      const reachableUrl = await checkUrlReachable(trimmedUrl)
      setStatus('Generating ads...')
      setAds(await createAds(reachableUrl))
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Could not generate ads.',
      )
    } finally {
      setIsLoading(false)
      setStatus(null)
    }
  }

  const handleRegenerateAd = async (adIndex: number) => {
    if (isLoading || regeneratingAdIndex !== null) return

    setError(null)
    setRegeneratingAdIndex(adIndex)

    try {
      const regeneratedAds = await createAds(url)
      const replacementAd = regeneratedAds[adIndex] ?? regeneratedAds[0]

      setAds((currentAds) =>
        currentAds.map((ad, index) =>
          index === adIndex ? replacementAd : ad,
        ),
      )
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Could not regenerate this ad.',
      )
    } finally {
      setRegeneratingAdIndex(null)
    }
  }

  const handleInputChange = (
    adIndex: number,
    field: EditableAdField,
    value: string,
  ) => {
    setAds((currentAds) =>
      currentAds.map((ad, index) =>
        index === adIndex ? { ...ad, [field]: value } : ad,
      ),
    )
  }

  const handleImageChange = (adIndex: number, imageUrl: string) => {
    setError(null)
    setAds((currentAds) =>
      currentAds.map((ad, index) =>
        index === adIndex ? { ...ad, selectedImageUrl: imageUrl } : ad,
      ),
    )
  }

  return (
    <div className="flex flex-col h-screen gap-4">
      <h1 className="text-4xl font-bold mt-4 self-center">
        Enter your brand URL to create an ad!
      </h1>
      <UrlSubmitForm
        url={url}
        isLoading={isLoading}
        onUrlChange={setUrl}
        onSubmit={handleSubmit}
      />
      {/* Error */}
      {error && (
        <p role="alert" className="px-4 text-red-600">
          {error}
        </p>
      )}
      {/* Ads */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 justify-center items-center">
        {isLoading && <p className="text-gray-500">{status}</p>}

        {!isLoading && ads.length === 0 && !error && (
          <p className="text-gray-500">Enter a website URL to generate ads.</p>
        )}

        {ads.length > 0 && (
          <p className="w-full text-sm text-muted-foreground">
            Tip: click any text to edit it, or change the image on each card.
          </p>
        )}

        <div className="grid w-full gap-4 md:grid-cols-3">
          {ads.map((ad, index) => (
            <AdCard
              key={index}
              ad={ad}
              adIndex={index}
              onTextChange={handleInputChange}
              onImageChange={handleImageChange}
              onImageError={setError}
              onRegenerate={handleRegenerateAd}
              isRegenerating={regeneratingAdIndex === index}
              isRegenerateDisabled={isLoading || regeneratingAdIndex !== null}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
