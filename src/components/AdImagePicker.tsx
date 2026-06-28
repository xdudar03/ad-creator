import type { ChangeEvent } from 'react'

type AdImagePickerProps = {
  imageUrl: string | null
  inputId: string
  onImageChange: (imageUrl: string) => void
  onError: (message: string) => void
}

export function AdImagePicker({
  imageUrl,
  inputId,
  onImageChange,
  onError,
}: AdImagePickerProps) {
  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (!file.type.startsWith('image/')) {
      onError('Choose an image file to replace the ad image.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImageChange(reader.result)
      }
    }
    reader.onerror = () => {
      onError('Could not read this image. Try another file.')
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="relative h-40 w-full bg-muted">
      {imageUrl ? (
        <img src={imageUrl} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          No image selected
        </div>
      )}
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleImageUpload}
      />
      <label
        htmlFor={inputId}
        className="absolute right-2 top-2 cursor-pointer rounded-md bg-white/90 px-3 py-1 text-sm font-medium text-foreground shadow-sm transition hover:bg-white focus-within:ring-2 focus-within:ring-ring/30"
        title="Replace ad image"
      >
        {imageUrl ? 'Change image' : 'Upload image'}
      </label>
    </div>
  )
}
