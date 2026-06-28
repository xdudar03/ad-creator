import { createFileRoute } from '@tanstack/react-router'
import { Chat } from '#/components/Chat'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-screen gap-8">
      <Chat />
    </div>
  )
}
