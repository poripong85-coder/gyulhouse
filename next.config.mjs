/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 개발용 내장 DB는 wasm 파일을 직접 읽으므로 번들에 넣지 않는다
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
