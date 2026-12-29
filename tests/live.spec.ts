import { chromium, test, expect, type Page } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const site = process.env.SITE_URL || 'https://ayushkumar-fsd.github.io/Exam-Seat-Finder/'
test.setTimeout(90_000)
test.use({ actionTimeout: 15000, launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test('tab changes keep the header and content aligned', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 735 })
  await page.goto(site)
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const positions = () =>
    page.locator('.topbar, nav button, main.content').evaluateAll((elements) =>
      elements.map((el) => {
        const { left, width } = el.getBoundingClientRect()
        return [left, width]
      }),
    )
  const initial = await positions()
  for (const name of ['My exams', 'Seat map', 'Directions', 'Overview']) {
    const tab = nav.getByRole('button', { name, exact: true })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'page')
    expect(await positions()).toEqual(initial)
  }
})

test('inspect desks freely and preview only an explicit swap or move', async ({ page }) => {
  await page.goto(site)
  await page.getByRole('button', { name: 'Switch portal, Student' }).click()
  await page.getByRole('menuitem', { name: 'Admin' }).click()
  await page.getByRole('button', { name: 'Seating', exact: true }).click()
  const desk = (code: string) => page.getByRole('button', { name: new RegExp('^' + code + ' ') })
  const details = page.locator('.seat-details')
  const move = page.getByRole('button', { name: 'Move or swap' })
  const discard = page.getByRole('button', { name: 'Discard preview' })

  await desk('C04').click()
  await expect(details).toContainText('Aryan Kumar')
  await desk('C06').click()
  await expect(details).toContainText('Riya Joshi')
  await expect(desk('C04')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('.desk-scroll').click({ position: { x: 5, y: 10 } })
  await expect(details).toBeHidden()
  await desk('C04').click()
  await desk('C04').click()
  await expect(details).toBeHidden()
  await expect(discard).toBeHidden()

  await desk('C04').click()
  await move.click()
  await desk('A01').click()
  await expect(page.getByRole('status')).toContainText('Choose a standard desk')
  await desk('C06').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Aryan Kumar')
  await expect(dialog).toContainText('Riya Joshi')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(discard).toBeHidden()
  await move.click()
  await desk('C06').click()
  await dialog.getByRole('button', { name: 'Preview swap' }).click()
  await expect(desk('C06')).toHaveAccessibleName(/DEMO-CS001/)
  await desk('C04').click()
  await expect(details).toContainText('Riya Joshi')
  await discard.click()
  await expect(desk('C04')).toHaveAccessibleName(/DEMO-CS001/)

  await desk('C04').click()
  await move.click()
  await page.getByRole('combobox', { name: 'Preview hall' }).click()
  await page.getByRole('option', { name: 'Hall C-103' }).click()
  await desk('F06').click()
  await dialog.getByRole('button', { name: 'Preview move' }).click()
  await expect(desk('F06')).toHaveAccessibleName(/DEMO-CS001/)
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
  await discard.click()
  await expect(desk('F06')).toHaveAccessibleName(/free/)
})

async function openScanner(page: Page) {
  await page.getByRole('button', { name: 'Switch portal, Student' }).click()
  await page.getByRole('menuitem', { name: 'Invigilator' }).click()
  await page.getByRole('button', { name: 'Verify slip', exact: true }).click()
}

test('scan the student slip with a virtual camera', async ({ page, context }, testInfo) => {
  await page.goto(site)
  await page.getByRole('button', { name: 'Seat slip' }).click()
  const qr = page.getByAltText('Seat verification QR')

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
  const video = testInfo.outputPath('slip.y4m')
  writeFileSync(video, Buffer.concat([
    Buffer.from('YUV4MPEG2 W640 H480 F30:1 Ip A1:1 C420jpeg\nFRAME\n'),
    Buffer.from(luma), Buffer.alloc(640 * 480 / 2, 128),
  ]))
  // Start the virtual camera only once its input exists. Reuse the same demo seat references.
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--use-file-for-fake-video-capture=' + video,
    ],
  })
  try {
    const scanner = await browser.newPage({ storageState: await context.storageState() })
    await scanner.goto(site)
    await openScanner(scanner)
    await scanner.getByRole('button', { name: 'Start camera' }).click()
    const result = scanner.getByText(/Matches this session|No match\./).or(scanner.getByRole('status'))
    await expect(result).toContainText('Matches this session and hall', { timeout: 15000 })
    await expect(scanner.getByText('DEMO-CS001 · CS501 · Seat C04')).toBeVisible()
    await expect(scanner.locator('video')).toHaveCount(0)
  } finally {
    await browser.close()
  }
})

test('reload offline, generate a QR and PDF, verify the image and retain attendance', async ({ page, context }) => {
  await page.goto(site)
  const slip = page.getByRole('button', { name: 'Seat slip' })
  await expect(slip).toBeVisible()
  await page.getByRole('button', { name: 'Account, Aryan Kumar' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page.getByText('Ready for offline use')).toBeVisible({ timeout: 45000 })
  await context.setOffline(true)
  const response = await page.reload()
  expect(response?.fromServiceWorker()).toBe(true)
  await slip.click()
  const image = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Save QR image' }).click()
  const file = await (await image).path()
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
  await page.getByRole('combobox', { name: 'Exam session' }).click()
  await page.getByRole('option').filter({ hasText: 'CS502' }).click()
  await page.getByLabel('QR image').setInputFiles(file)
  await expect(page.getByText('No match.', { exact: false })).toBeVisible()
  await expect(attendance).toHaveCount(0)
  await page.reload()
  await page.getByRole('button', { name: 'Attendance', exact: true }).click()
  await expect(attendance).toHaveText('Present')
})
