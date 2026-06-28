import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Ad } from '#/types/Ads'
import { Textarea } from './ui/textarea'
import { cn } from '#/lib/utils'

export type EditableAdField = Exclude<keyof Ad, 'selectedImageUrl'>

export function EditableAdTextarea({
  label,
  field,
  adIndex,
  value,
  rows,
  className,
  onChange,
}: {
  label: string
  field: EditableAdField
  adIndex: number
  value: string
  rows: number
  className?: string
  onChange: (adIndex: number, field: EditableAdField, value: string) => void
}) {
  const [draftValue, setDraftValue] = useState(value)

  useEffect(() => {
    setDraftValue(value)
  }, [value])

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraftValue(event.target.value)
  }

  const handleBlur = () => {
    if (draftValue !== value) {
      onChange(adIndex, field, draftValue)
    }
  }

  return (
    <Textarea
      value={draftValue}
      rows={rows}
      aria-label={`Edit ${label.toLowerCase()}`}
      title={`Edit ${label.toLowerCase()}`}
      onChange={handleChange}
      onBlur={handleBlur}
      className={cn(
        'min-h-0 cursor-text resize-y border border-transparent bg-transparent p-0 shadow-none transition hover:border-input hover:bg-white/60 hover:px-2 hover:py-1 focus-visible:border-ring focus-visible:bg-white/80 focus-visible:px-2 focus-visible:py-1 focus-visible:ring-2 focus-visible:ring-ring/30 md:text-sm',
        className,
      )}
    />
  )
}
