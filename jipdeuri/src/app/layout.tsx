import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/lib/site';
import './globals.css';

export const dynamic = 'force-dynamic';
export function generateMetadata(): Metadata {
  return { metadataBase: new URL(siteUrl()), title: '온라인 집들이', description: '집 사진을 올리면 귤 하우스처럼 놀러 갈 수 있는 도트 집을 지어 드려요.', openGraph: { images: ['/og.png'], type: 'website', locale: 'ko_KR' }, icons: '/favicon.svg' };
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko"><head>
      <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap" />
    </head><body>{children}</body></html>
  );
}
