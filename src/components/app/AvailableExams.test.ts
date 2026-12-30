import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { certFamilyGroups } from '../../utils/fixtures/certBundle.fixture'
import RetirementNotice from '../cert/RetirementNotice.vue'
import { activeCert, retiredCert, userDataCases } from '../cert/fixtures/retiredCerts.fixture'
import AvailableExams from './AvailableExams.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/certs/:certCode', name: 'quiz-dashboard', component: { template: '<div/>' } }],
})

function mountList(groups = certFamilyGroups) {
  return mount(AvailableExams, { global: { plugins: [router] }, props: { groups } })
}

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('AvailableExams', () => {
  it('is open by default so the certification links are visible', () => {
    expect(mountList().find('details.available-exams').attributes('open')).toBeDefined()
  })

  it('links same-named certifications by their distinct codes and dashboard URLs', () => {
    const links = mountList().findAll('a.available-exams__name')
    expect(links).toHaveLength(2)
    for (const [i, code] of ['FIX-001', 'FIX-002'].entries()) {
      expect(links[i].text()).toContain('Fixture Certification')
      expect(links[i].text()).toContain(code)
      expect(links[i].text()).not.toContain('practice test')
      expect(links[i].attributes('href')).toBe(`/certs/${code}`)
    }
  })
})

describe('AvailableExams retired certs', () => {
  const retiredGroups = [{ familyId: 'f', label: 'Family', certs: [activeCert, retiredCert] }]

  it('hides a retired cert from a user with no data for it', () => {
    const wrapper = mountList(retiredGroups)

    expect(wrapper.text()).toContain(activeCert.exam.name)
    expect(wrapper.text()).not.toContain(retiredCert.exam.name)
  })

  it.each(userDataCases)('lists a retired cert with its notice for a user with $name on it', ({ seed }) => {
    seed()
    const wrapper = mountList(retiredGroups)

    expect(wrapper.text()).toContain(retiredCert.exam.name)
    expect(wrapper.findComponent(RetirementNotice).exists()).toBe(true)
  })
})
