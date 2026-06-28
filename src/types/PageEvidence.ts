export type PageEvidence = {
  url: string
  title: string | null
  metaDescription: string | null
  ogTitle: string | null
  ogDescription: string | null
  headings: Array<string>
  textSnippets: Array<string>
  colors: Array<string>
  images: Array<{
    url: string
    alt: string | null
    source: 'og' | 'img' | 'icon'
    width?: number
    height?: number
  }>
}
