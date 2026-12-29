import { test, expect, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const site = process.env.SITE_URL || 'https://ayushkumar-fsd.github.io/Exam-Seat-Finder/'
const video = resolve('test-results/slip.y4m')
test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + video],
  },
})
test.setTimeout(90_000)

async function openScanner(page: Page) {
  await page.getByRole('button', { name: 'Switch portal, Student' }).click()
  await page.getByRole('menuitem', { name: 'Invigilator' }).click()
  await page.getByRole('button', { name: 'Verify slip', exact: true }).click()
}

async function slipImage(page: Page) {
  const src = await page.getByAltText('Seat verification QR').getAttribute('src')
  expect(src).toMatch(/^data:image\/png;base64,/)
  return { name: 'slip.png', mimeType: 'image/png', buffer: Buffer.from(src!.split(',')[1], 'base64') }
}

test('scan the student slip by camera and file, then reject it for another session', async ({ page }) => {
  await page.goto(site)
  await page.getByRole('button', { name: 'Seat slip' }).click()
  const qr = page.getByAltText('Seat verification QR')
  const file = await slipImage(page)

  // Chromium loops a single monochrome Y4M frame made from the actual student QR.
  const luma = await qr.evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 640, 480)
    ctx.drawImage(img, 180, 100, 280, 280)
    return Array.from(ctx.getImageData(0, 0, 640, 480).data.filter((_, i) => i % 4 === 0))
  })
  mkdirSync('test-results', { recursive: true })
  writeFileSync(video, Buffer.concat([
    Buffer.from('YUV4MPEG2 W640 H480 F30:1 Ip A1:1 C420jpeg\nFRAME\n'),
    Buffer.from(luma), Buffer.alloc(640 * 480 / 2, 128),
  ]))
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await openScanner(page)
  await page.getByRole('button', { name: 'Start camera' }).click()
  const seat = page.getByText('DEMO-CS001 · CS501 · Seat C04')
  await expect(seat).toBeVisible({ timeout: 15000 })
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByLabel('Verification reference').fill('other')
  await expect(seat).toBeHidden()
  await page.getByLabel('QR image').setInputFiles(file)
  await expect(seat).toBeVisible()
  await page.getByRole('combobox', { name: 'Exam session' }).click()
  await page.getByRole('option', { name: /CS502/ }).click()
  await page.getByLabel('QR image').setInputFiles(file)
  await expect(page.getByText('No match.', { exact: false })).toBeVisible()
  await expect(seat).toBeHidden()
})

test('reload offline, generate a QR and PDF, verify the image and retain attendance', async ({ page, context }) => {
  await page.goto(site)
  const slip = page.getByRole('button', { name: 'Seat slip' })
  await expect(slip).toBeVisible()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  const response = await page.reload()
  expect(response?.fromServiceWorker()).toBe(true)
  await slip.click()
  const file = await slipImage(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  const pdf = await download
  expect(pdf.suggestedFilename()).toBe('CS501-DEMO-CS001-slip.pdf')
  expect(await pdf.failure()).toBeNull()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await openScanner(page)
  await page.getByLabel('QR image').setInputFiles(file)
  const attendance = page.getByRole('combobox', { name: 'Attendance for DEMO-CS001' })
  await expect(attendance).toHaveText('Pending')
  await attendance.click()
  await page.getByRole('option', { name: 'Present', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Attendance', exact: true }).click()
  await expect(attendance).toHaveText('Present')
})
