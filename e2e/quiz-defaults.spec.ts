import { texts } from '../src/texts/en'
import { certCode, scriptedQuestions, themeGroup, themeValues, topicFilter } from './fixtures/deploymentQuiz'
import { configureFilteredQuiz, expectMatchingCount } from './helpers/quiz'
import { expect, test } from '@playwright/test'

const savedMinutes = 45

test('a guest saves the quiz settings of a certification, finds them after a reload, and can clear them', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: texts.welcomeNoAccountCta }).click()
  await expect(page.getByRole('heading', { name: texts.selectCertification })).toBeVisible()
  await page.goto(`/certs/${certCode}/configure`)

  await test.step('configure a filtered, timed quiz and save it as the default', async () => {
    await configureFilteredQuiz(page, { topic: topicFilter, themeGroup, themeValues })
    await page.getByLabel(texts.timerEnable).check()
    await page.getByLabel(texts.timerMinutesLabel).fill(String(savedMinutes))
    await page.getByLabel(texts.timerMinutesLabel).press('Tab')
    await expectMatchingCount(page, scriptedQuestions.length)

    await page.getByRole('button', { name: texts.defaultsSave, exact: true }).click()

    await expect(page.getByRole('button', { name: texts.defaultsSaved, exact: true })).toBeDisabled()
  })

  await test.step('find the same settings after a reload', async () => {
    await page.reload()

    await expectMatchingCount(page, scriptedQuestions.length)
    await expect(page.getByLabel(texts.timerEnable)).toBeChecked()
    await expect(page.getByLabel(texts.timerMinutesLabel)).toHaveValue(String(savedMinutes))
    await expect(page.getByRole('button', { name: texts.defaultsSaved, exact: true })).toBeDisabled()
    await page.locator('summary').filter({ hasText: texts.filterQuestionsLabel }).click()
    await expect(page.getByLabel(topicFilter, { exact: true })).toBeChecked()
  })

  await test.step('clear the saved defaults and get the built-in settings after a reload', async () => {
    await page.getByRole('button', { name: texts.defaultsClear, exact: true }).click()
    await page.reload()

    await expect(page.getByLabel(texts.timerEnable)).not.toBeChecked()
    await expect(page.locator('.match-preview')).not.toHaveText(texts.matchingCountValue(scriptedQuestions.length))
    await expect(page.getByRole('button', { name: texts.defaultsSave, exact: true })).toBeEnabled()
    await expect(page.getByRole('button', { name: texts.defaultsClear, exact: true })).toHaveCount(0)
  })
})
