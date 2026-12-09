import { expect, test } from '@playwright/test'
import { texts } from '../src/texts/en'
import { earlierFinishedAt, historyToMerge, mergedDuration } from './fixtures/historyMerge'

test.use({ locale: 'en-US', timezoneId: 'UTC' })

const expectedDate = earlierFinishedAt.toLocaleDateString('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

test('merging two quizzes shows the oldest finish date and the summed duration', async ({ page }) => {
  await page.addInitScript((entries) => {
    localStorage.setItem('quizHistory', JSON.stringify({ entries }))
  }, historyToMerge)

  await page.goto('/certs/DVA-C02')
  await expect(page.locator('.entry')).toHaveCount(2)

  await page.locator('.merge-btn').click()
  for (const checkbox of await page.locator('input.entry-select').all()) {
    await checkbox.check()
  }
  await page.locator('.merge-confirm-btn').click()
  await page.getByRole('button', { name: texts.mergeQuizzes, exact: true }).click()

  const merged = page.locator('.entry')
  await expect(merged).toHaveCount(1)
  await expect(merged.locator('.entry-date')).toHaveText(expectedDate)
  await expect(merged.locator('.entry-duration')).toHaveText(texts.completedIn(mergedDuration))
})
