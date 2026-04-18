'use client'
import ToggleThemeProvider from '@/context/themeContext'
import './globals.css'
import ReduxProvider from '@/lib/Provider'
import Providers from '@/components/Providers'
import { Toaster } from 'react-hot-toast'

export default function RootLayout({ children }) {
  return (
    <html lang="sv" suppressHydrationWarning>
      <head>
        <title>Lomex AI</title>
        <meta name="description" content="Lomex AI — Enterprise AI Platform" />
        <link rel="icon" href="/favicon/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon/favicon-96x96.png" type="image/png" sizes="96x96" />
        <link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png" />
        <link rel="manifest" href="/favicon/site.webmanifest" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme') || 'light';
                  var root = document.documentElement;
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
              gutter={10}
              toastOptions={{
                duration: 4000,
                style: {
                  fontFamily: "'Inter', -apple-system, sans-serif",
                  fontSize: '13px',
                  fontWeight: '500',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  background: '#fff',
                  color: '#18181b',
                  border: '1px solid rgba(0,0,0,0.08)',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.10), 0 1px 3px rgba(0,0,0,0.06)',
                  maxWidth: '360px',
                },
                success: {
                  duration: 3000,
                  style: {
                    background: '#fff',
                    color: '#18181b',
                  },
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 4500,
                  style: {
                    background: '#fff',
                    color: '#18181b',
                  },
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
