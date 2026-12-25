import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { beforeEach, describe, expect, it } from 'vitest'
import { useUserPreferencesStore } from '../../stores/userPreferences'
import type { QuizHistoryEntry } from '../../types'
import { controlsVisibilityCases, idsFrom, makeEntries, pageSizeCases } from './fixtures/historyList.fixture'
import { replayQuestions } from './fixtures/replayControls.fixture'
import QuizHistoryItem from './QuizHistoryItem.vue'
import QuizHistoryList from './QuizHistoryList.vue'

function createTestPinia() {
  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  return pinia
}

function mountList(entries: QuizHistoryEntry[], pinia = createTestPinia()) {
  return mount(QuizHistoryList, { props: { entries, flaggedIds: [] }, global: { plugins: [pinia] } })
}

const renderedIds = (wrapper: ReturnType<typeof mountList>) =>
  wrapper.findAllComponents(QuizHistoryItem).map((item) => item.props('entry').id)

const pageButtons = (wrapper: ReturnType<typeof mountList>) => wrapper.findAll('.history-pagination__page')

beforeEach(() => {
  localStorage.clear()
})

describe('QuizHistoryList', () => {
  it('emits review with the entry id instead of navigating itself', async () => {
    const wrapper = mountList(makeEntries(1))

    await wrapper.findComponent(QuizHistoryItem).vm.$emit('review')

    expect(wrapper.emitted('review')).toEqual([['h1']])
  })

  it('forwards replay with its questions from the item', async () => {
    const wrapper = mountList(makeEntries(1))

    await wrapper.findComponent(QuizHistoryItem).vm.$emit('replay', replayQuestions)

    expect(wrapper.emitted('replay')).toEqual([[replayQuestions]])
  })

  it('forwards requestDelete from the item', async () => {
    const wrapper = mountList(makeEntries(1))

    await wrapper.findComponent(QuizHistoryItem).vm.$emit('request-delete', 'h1')

    expect(wrapper.emitted('requestDelete')).toEqual([['h1']])
  })
})

describe('QuizHistoryList pagination', () => {
  it('shows the first 10 entries by default', () => {
    expect(renderedIds(mountList(makeEntries(25)))).toEqual(idsFrom(1, 10))
  })

  it('navigates with Next, Previous and numbered buttons', async () => {
    const wrapper = mountList(makeEntries(25))

    await wrapper.find('.history-pagination__next').trigger('click')
    expect(renderedIds(wrapper)).toEqual(idsFrom(11, 20))

    await wrapper.find('.history-pagination__prev').trigger('click')
    expect(renderedIds(wrapper)).toEqual(idsFrom(1, 10))

    await pageButtons(wrapper).find((button) => button.text() === '3')!.trigger('click')
    expect(renderedIds(wrapper)).toEqual(idsFrom(21, 25))
    expect(wrapper.find('[aria-current="page"]').text()).toBe('3')
  })

  it('disables Previous on the first page and Next on the last page', async () => {
    const wrapper = mountList(makeEntries(15))

    expect(wrapper.find('.history-pagination__prev').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.history-pagination__next').attributes('disabled')).toBeUndefined()

    await wrapper.find('.history-pagination__next').trigger('click')

    expect(wrapper.find('.history-pagination__prev').attributes('disabled')).toBeUndefined()
    expect(wrapper.find('.history-pagination__next').attributes('disabled')).toBeDefined()
  })

  it.each(pageSizeCases)('size $value shows $expectedCount of $entryCount entries', async ({ value, entryCount, expectedCount }) => {
    const wrapper = mountList(makeEntries(entryCount))

    await wrapper.find('.history-pagination__size').setValue(value)

    expect(renderedIds(wrapper)).toEqual(idsFrom(1, expectedCount))
  })

  it('offers exactly 5, 10, 25, 50, 100 and all', () => {
    const wrapper = mountList(makeEntries(25))

    const values = wrapper.findAll('.history-pagination__size option').map((option) => option.attributes('value'))

    expect(values).toEqual(['5', '10', '25', '50', '100', 'all'])
  })

  it('goes back to page 1 when the size changes', async () => {
    const wrapper = mountList(makeEntries(25))
    await wrapper.find('.history-pagination__next').trigger('click')

    await wrapper.find('.history-pagination__size').setValue('5')

    expect(renderedIds(wrapper)).toEqual(idsFrom(1, 5))
    expect(wrapper.find('[aria-current="page"]').text()).toBe('1')
  })

  it('stores the chosen size in the preferences', async () => {
    const pinia = createTestPinia()
    const wrapper = mountList(makeEntries(25), pinia)

    await wrapper.find('.history-pagination__size').setValue('50')
    expect(useUserPreferencesStore(pinia).historyPageSize).toBe(50)

    await wrapper.find('.history-pagination__size').setValue('all')
    expect(useUserPreferencesStore(pinia).historyPageSize).toBe('all')
  })

  it('uses the size already stored in the preferences', () => {
    const pinia = createTestPinia()
    useUserPreferencesStore(pinia).setHistoryPageSize(25)

    expect(renderedIds(mountList(makeEntries(30), pinia))).toEqual(idsFrom(1, 25))
  })

  it.each(controlsVisibilityCases)('controls visible: $visible with $entryCount entries', ({ entryCount, visible }) => {
    expect(mountList(makeEntries(entryCount)).find('.history-pagination').exists()).toBe(visible)
  })

  it('never renders more than 7 page buttons', async () => {
    const wrapper = mountList(makeEntries(250))
    await wrapper.find('.history-pagination__size').setValue('5')

    expect(pageButtons(wrapper).length).toBeLessThanOrEqual(7)

    await pageButtons(wrapper).find((button) => button.text() === '5')!.trigger('click')

    expect(pageButtons(wrapper).length).toBeLessThanOrEqual(7)
    expect(wrapper.find('[aria-current="page"]').text()).toBe('5')
  })

  it('falls back to the last page when entries shrink below the current page', async () => {
    const wrapper = mountList(makeEntries(25))
    await pageButtons(wrapper).find((button) => button.text() === '3')!.trigger('click')

    await wrapper.setProps({ entries: makeEntries(20) })

    expect(renderedIds(wrapper)).toEqual(idsFrom(11, 20))
    expect(wrapper.find('[aria-current="page"]').text()).toBe('2')
  })
})
