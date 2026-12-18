import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Outfit } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AuthProvider } from '@/components/AuthProvider';
import { CartProvider } from '@/components/CartProvider';
import { Toaster } from 'react-hot-toast';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Nithya Bake Lab — Slice of Heaven | Vizag',
  description:
    '100% Eggless homemade celebration & custom theme cakes in Marripalem, Visakhapatnam by Aruna. FSSAI registered baker.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Nithya Bake Lab',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF8F3' },
    { media: '(prefers-color-scheme: dark)', color: '#110E0D' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${outfit.variable}`}
    >
      <body
        className={`${jakarta.className} bg-[#FBF8F3] text-[#1C1613] dark:bg-[#110E0D] dark:text-[#F8F3EC] antialiased selection:bg-[#C89236]/25 selection:text-[#1C1613] dark:selection:text-amber-200 transition-colors duration-300`}
      >
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 3000,
                  style: {
                    borderRadius: '1rem',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    padding: '10px 14px',
                  },
                }}
              />
              {children}
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
