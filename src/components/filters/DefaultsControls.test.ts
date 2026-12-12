import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DefaultsControls from './DefaultsControls.vue'

const mountControls = (hasSnapshot: boolean, isSaved: boolean) =>
  mount(DefaultsControls, { props: { hasSnapshot, isSaved } })

describe('DefaultsControls', () => {
  it.each([
    { hasSnapshot: false, isSaved: false, saveDisabled: false, resetShown: false, clearShown: false },
    { hasSnapshot: true, isSaved: false, saveDisabled: false, resetShown: true, clearShown: true },
    { hasSnapshot: true, isSaved: true, saveDisabled: true, resetShown: false, clearShown: true },
  ])(
    'with snapshot=$hasSnapshot and saved=$isSaved: save disabled=$saveDisabled, reset shown=$resetShown, clear shown=$clearShown',
    ({ hasSnapshot, isSaved, saveDisabled, resetShown, clearShown }) => {
      const wrapper = mountControls(hasSnapshot, isSaved)

      expect(wrapper.find('.defaults-save').attributes('disabled') !== undefined).toBe(saveDisabled)
      expect(wrapper.find('.defaults-reset').exists()).toBe(resetShown)
      expect(wrapper.find('.defaults-clear').exists()).toBe(clearShown)
    },
  )

  it.each([
    { selector: '.defaults-save', event: 'save' },
    { selector: '.defaults-reset', event: 'reset' },
    { selector: '.defaults-clear', event: 'clear' },
  ])('emits $event when $selector is clicked', async ({ selector, event }) => {
    const wrapper = mountControls(true, false)

    await wrapper.find(selector).trigger('click')

    expect(wrapper.emitted(event)).toHaveLength(1)
  })

  it('does not emit save while the form equals the saved defaults', async () => {
    const wrapper = mountControls(true, true)

    await wrapper.find('.defaults-save').trigger('click')

    expect(wrapper.emitted('save')).toBeUndefined()
  })
})
