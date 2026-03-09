import ToggleThemeProvider from '@/context/themeContext'
import './globals.css'
import ReduxProvider from '@/lib/Provider'
import Providers from '@/components/Providers'

export const metadata = {
  title: 'LomexAI',
  description: 'Enterprise RAG-powered AI platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
        </ToggleThemeProvider>
        </ReduxProvider>
      </body>
    </html>
  )
}
