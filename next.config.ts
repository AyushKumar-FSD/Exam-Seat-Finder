import type { NextConfig } from 'next'
const config: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  devIndicators: false,
  output: 'export',
  // Excel import runs in the browser. Keep the Node streaming reader out of prerendering.
  serverExternalPackages: ['exceljs'],
  images: { unoptimized: true },
}
export default config
