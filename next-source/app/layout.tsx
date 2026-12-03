import type { Metadata, Viewport } from 'next';
import './globals.css';

const SITE_URL = 'https://rafiq-nursing.com';
const SITE_TITLE = 'رفيق | بنك أسئلة التمريض — ذاكر صح';
const SITE_DESC = 'منصة رفيق المجانية لطلاب التمريض: بنك أسئلة بالعربي من منهجك، بطاقات مراجعة، تحديات مع أصحابك، نقاط وسلسلة يومية تخليك تذاكر كل يوم وتجهز للامتحان.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  description: SITE_DESC,
  keywords: ['تمريض', 'أسئلة تمريض', 'بنك أسئلة تمريض', 'اختبارات تمريض', 'مراجعة تمريض', 'nursing questions', 'rafiq nursing', 'رفيق'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
      description: SITE_DESC,
    url: SITE_URL,
    siteName: 'رفيق | RAFIQ',
    type: 'website',
    locale: 'ar_EG',
    images: [{ url: '/og-cover.png', width: 1200, height: 630, alt: 'رفيق — بنك أسئلة التمريض' }],
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESC, images: ['/og-cover.png'] },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
  appleWebApp: { statusBarStyle: 'black-translucent', title: 'رفيق' },
  other: { 'mobile-web-app-capable': 'yes', 'apple-mobile-web-app-capable': 'yes' },
};
export const viewport: Viewport = {
  themeColor: '#0b1020',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* Start fetching boot data while the JS bundle downloads */}
        <link rel="preload" href="/data/meta.json" as="fetch" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.onesignal.com" />
        <link rel="dns-prefetch" href="https://qabank-6f97a-default-rtdb.firebaseio.com" />
        {/* OneSignal is not needed for first paint: load it after the page is idle so it
            stays out of the main-thread blocking window on mobile. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){function L(){if(window.__osL)return;window.__osL=1;var s=document.createElement('script');s.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';s.defer=true;document.head.appendChild(s);}function W(){setTimeout(L,600);}if(document.readyState==='complete'){W();}else{window.addEventListener('load',W);}})();",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
