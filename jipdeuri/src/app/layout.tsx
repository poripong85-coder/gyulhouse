import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/lib/site';
import './globals.css';

export const dynamic = 'force-dynamic';
export function generateMetadata(): Metadata {
  return { metadataBase: new URL(siteUrl()), title: '온라인 집들이', description: '집 사진을 올리면 귤 하우스처럼 놀러 갈 수 있는 도트 집을 지어 드려요.', openGraph: { images: ['/og.png'], type: 'website', locale: 'ko_KR' }, icons: { icon: '/favicon.svg', apple: '/apple-icon.png' }, appleWebApp: { capable: true, title: '집들이', statusBarStyle: 'default' } };
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#E3EFD3' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko"><head>
      <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap" />
      {/* 설치 신호는 화면이 준비되기 전에 올 수 있어서 먼저 받아 둬요 */}
      <script dangerouslySetInnerHTML={{ __html: "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__ask=e;dispatchEvent(new Event('askready'))});if('serviceWorker'in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})" }} />
    </head><body>{children}</body></html>
  );
}
