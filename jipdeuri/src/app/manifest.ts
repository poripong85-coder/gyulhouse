import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { id: '/', name: '온라인 집들이', short_name: '집들이', description: '우리 집으로 놀러 와. 사진으로 짓는 작은 도트 집', lang: 'ko', start_url: '/?app=1', scope: '/', display: 'standalone', background_color: '#E3EFD3', theme_color: '#E3EFD3',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
