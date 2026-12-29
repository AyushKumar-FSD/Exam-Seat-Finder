import '@fontsource-variable/inter'
import './globals.css'
import './forms.css'
import './menus.css'
import { appName } from '../lib/brand'

export const metadata = {
  title: appName,
  description: 'Your exam schedule, seat maps and campus guide. An interactive local demonstration.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
