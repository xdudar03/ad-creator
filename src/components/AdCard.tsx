import type { Ad } from '#/types/Ads'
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
import { AdImagePicker } from './AdImagePicker'

type AdCardProps = {
  ad: Ad
  adIndex: number
  onTextChange: (adIndex: number, field: EditableAdField, value: string) => void
  onImageChange: (adIndex: number, imageUrl: string) => void
  onImageError: (message: string) => void
  onRegenerate: (adIndex: number) => void
  isRegenerating: boolean
  isRegenerateDisabled: boolean
}

export function AdCard({
  ad,
  adIndex,
  onTextChange,
  onImageChange,
  onImageError,
  onRegenerate,
  isRegenerating,
  isRegenerateDisabled,
}: AdCardProps) {
  return (
    <Card className="h-full overflow-hidden">
      <AdImagePicker
        imageUrl={ad.selectedImageUrl}
        inputId={`ad-image-upload-${adIndex}`}
        onImageChange={(imageUrl) => onImageChange(adIndex, imageUrl)}
        onError={onImageError}
      />
      <CardHeader>
        <CardDescription>
          <EditableAdTextarea
            label="Creative idea"
            field="creativeIdea"
            adIndex={adIndex}
            value={ad.creativeIdea}
            rows={2}
            className="text-sm text-muted-foreground"
            onChange={onTextChange}
          />
        </CardDescription>
        <CardTitle>
          <EditableAdTextarea
            label="Headline"
            field="headline"
            adIndex={adIndex}
            value={ad.headline}
            rows={2}
            className="text-xl font-semibold leading-snug"
            onChange={onTextChange}
          />
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        <EditableAdTextarea
          label="Primary text"
          field="primaryText"
          adIndex={adIndex}
          value={ad.primaryText}
          rows={4}
          onChange={onTextChange}
        />
        <EditableAdTextarea
          label="Description"
          field="description"
          adIndex={adIndex}
          value={ad.description}
          rows={3}
          className="text-sm text-muted-foreground"
          onChange={onTextChange}
        />
      </CardContent>
      <CardFooter className="justify-between gap-3">
        <EditableAdTextarea
          label="CTA button"
          field="cta"
          adIndex={adIndex}
          value={ad.cta}
          rows={1}
          className="min-h-9 w-auto resize-none rounded bg-blue-600 px-3 py-1 text-center text-sm font-medium text-white hover:bg-blue-700 focus-visible:bg-blue-700"
          onChange={onTextChange}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRegenerateDisabled}
          onClick={() => onRegenerate(adIndex)}
        >
          {isRegenerating ? 'Regenerating...' : 'Regenerate'}
        </Button>
      </CardFooter>
    </Card>
  )
}
