'use client'
import ToggleThemeProvider from '@/context/themeContext'
import './globals.css'
import ReduxProvider from '@/lib/Provider'
import Providers from '@/components/Providers'
import { Toaster } from 'react-hot-toast'


export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Lomex AI</title>
        <meta name="description" content="Lomex AI" />
        <link rel="icon" type="image/svg+xml" href="/lomex-ai.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const theme = localStorage.getItem('theme') || 'light';
                  const root = document.documentElement;
                  root.setAttribute('data-theme', theme);
                  if (theme === 'dark') {
                    root.classList.add('dark');
                  } else {
                    root.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased">
        <ReduxProvider>
        <ToggleThemeProvider>
        <Providers>{children}</Providers>
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#000',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        </ToggleThemeProvider>
        </ReduxProvider>
      </body>
    </html>
  )
}
