import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Ad } from '#/types/Ads'
import { checkUrlReachable, createAds } from '#/lib/adClient'
import { Input } from './ui/input'
import { Button } from './ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './ui/card'
import { EditableAdTextarea } from './EditableAdTextarea'
import type { EditableAdField } from './EditableAdTextarea'

export function Chat() {
  const [url, setUrl] = useState('')
  const [ads, setAds] = useState<Array<Ad>>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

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

  const handleRegenerate = async () => {
    setStatus('Regenerating ads...')
    console.log('regenerating ads for url', url)
    setAds(await createAds(url))
    setStatus(null)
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

  return (
    <div className="flex flex-col h-screen gap-4">
      <h1 className="text-4xl font-bold mt-4 self-center">
        Enter your brand URL to create an ad!
      </h1>
      {/* Input and submit button */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
            }}
            placeholder="https://www.example.com"
            disabled={isLoading}
          />
          <Button type="submit" disabled={!url.trim() || isLoading}>
            {isLoading ? 'Creating...' : 'Create Ad'}
          </Button>
        </div>
      </form>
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
            Tip: click any text in a card to edit it.
          </p>
        )}

        <div className="grid w-full gap-4 md:grid-cols-3">
          {ads.map((ad, index) => (
            <Card
              key={`${ad.headline}-${index}`}
              className="h-full overflow-hidden"
            >
              {ad.selectedImageUrl && (
                <img
                  src={ad.selectedImageUrl}
                  alt=""
                  className="h-40 w-full object-cover"
                />
              )}
              <CardHeader>
                <CardDescription>
                  <EditableAdTextarea
                    label="Creative idea"
                    field="creativeIdea"
                    adIndex={index}
                    value={ad.creativeIdea}
                    rows={2}
                    className="text-sm text-muted-foreground"
                    onChange={handleInputChange}
                  />
                </CardDescription>
                <CardTitle>
                  <EditableAdTextarea
                    label="Headline"
                    field="headline"
                    adIndex={index}
                    value={ad.headline}
                    rows={2}
                    className="text-xl font-semibold leading-snug"
                    onChange={handleInputChange}
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <EditableAdTextarea
                  label="Primary text"
                  field="primaryText"
                  adIndex={index}
                  value={ad.primaryText}
                  rows={4}
                  onChange={handleInputChange}
                />
                <EditableAdTextarea
                  label="Description"
                  field="description"
                  adIndex={index}
                  value={ad.description}
                  rows={3}
                  className="text-sm text-muted-foreground"
                  onChange={handleInputChange}
                />
              </CardContent>
              <CardFooter>
                <EditableAdTextarea
                  label="CTA button"
                  field="cta"
                  adIndex={index}
                  value={ad.cta}
                  rows={1}
                  className="min-h-9 w-auto resize-none rounded bg-blue-600 px-3 py-1 text-center text-sm font-medium text-white hover:bg-blue-700 focus-visible:bg-blue-700"
                  onChange={handleInputChange}
                />
              </CardFooter>
            </Card>
          ))}
        </div>
        {/* Regenerate ads button */}
        {ads.length > 0 && (
          <Button
            onClick={handleRegenerate}
            disabled={isLoading}
            className="mt-4"
          >
            {isLoading ? 'Regenerating...' : 'Regenerate Ads'}
          </Button>
        )}
      </div>
    </div>
  )
}
