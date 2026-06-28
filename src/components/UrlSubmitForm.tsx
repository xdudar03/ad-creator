import type { FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'

type UrlSubmitFormProps = {
  url: string
  isLoading: boolean
  onUrlChange: (url: string) => void
  onSubmit: (event: FormEvent) => void
}

export function UrlSubmitForm({
  url,
  isLoading,
  onUrlChange,
  onSubmit,
}: UrlSubmitFormProps) {
  return (
    <form onSubmit={onSubmit} className="p-4 border-t">
      <div className="flex gap-2">
        <Input
          value={url}
          onChange={(event) => {
            onUrlChange(event.target.value)
          }}
          placeholder="https://www.example.com"
          disabled={isLoading}
        />
        <Button type="submit" disabled={!url.trim() || isLoading}>
          {isLoading ? 'Creating...' : 'Create Ad'}
        </Button>
      </div>
    </form>
  )
}
