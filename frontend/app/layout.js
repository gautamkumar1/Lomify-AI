// app/layout.js
import './globals.css'
import Providers from '@/components/Providers'

export const metadata = {
  title: 'LomexAI',
  description: 'Enterprise RAG-powered AI platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
