// src/app/layout.tsx
import './globals.css';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/ThemeProvider';

export const metadata = {
  title: 'GoalOps — Goal Setting & Tracking Portal',
  description: 'Audit-ready enterprise goal lifecycle portal'
};

// Inline script: read theme from localStorage BEFORE first paint to prevent flash.
const noFlashScript = `
(function() {
  try {
    var t = localStorage.getItem('goalops_theme');
    if (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) t = 'light';
    if (t === 'light') {
      document.documentElement.classList.add('light-mode');
      document.body && document.body.classList.add('light-mode');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <ThemeProvider>
          {children}
          <Toaster
            richColors
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card-solid)',
                color: 'var(--fg-primary)',
                border: '1px solid var(--border-strong)'
              }
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}