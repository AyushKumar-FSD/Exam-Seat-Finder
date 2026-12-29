import type { NextConfig } from 'next'
const config: NextConfig = {
  devIndicators: false,
  output: 'export',
  // Excel import runs in the browser. Keep the Node streaming reader out of prerendering.
  serverExternalPackages: ['exceljs'],
  images: { unoptimized: true },
}
export default config
