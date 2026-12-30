<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAccount } from '../../composables/useAccount'
import { useCertListing } from '../../composables/useCertListing'
import { useUserFavoritesStore } from '../../stores/userFavorites'
import { texts } from '../../texts/en'
import type { CertBundleMeta } from '../../types'
import Card from '../ui/BaseCard.vue'
import CertCodeBadge from './CertCodeBadge.vue'
import CertFact from './CertFact.vue'
import ExamFacts from './ExamFacts.vue'
import RetirementCardWarning from './RetirementCardWarning.vue'
import FavoriteButton from './FavoriteButton.vue'

const props = defineProps<{ cert: CertBundleMeta }>()

const favoritesStore = useUserFavoritesStore()
const { pushLocalDataDebounced } = useAccount()
const { displayName } = useCertListing()

const isFavorite = computed(() => favoritesStore.isFavorite(props.cert.exam.code))

function toggleFavorite() {
  favoritesStore.toggleFavorite(props.cert.exam.code)
  void pushLocalDataDebounced()
}
</script>

<template>
  <div class="cert-card">
    <Card
      :as="RouterLink"
      :to="{ name: 'quiz-dashboard', params: { certCode: cert.exam.code } }"
      padding="lg"
      bg="bg"
      shadow
      hoverable
      class="cert-card__link"
    >
      <h2>{{ cert.exam.name }}</h2>
      <CertCodeBadge :code="cert.exam.code" />
      <RetirementCardWarning
        v-if="cert.retiredAfter"
        :retired-after="cert.retiredAfter"
        :replaced-by="cert.replacedBy"
      />
      <ExamFacts :exam="cert.exam">
        <CertFact :label="texts.questionBankLabel" :value="String(cert.questionCount)" />
      </ExamFacts>
      <p v-if="cert.exam.instructions" class="cert-instructions">{{ cert.exam.instructions }}</p>
      <p class="cert-cta">{{ texts.viewDashboardCta }}</p>
    </Card>
    <FavoriteButton
      class="cert-card__favorite"
      :active="isFavorite"
      :cert-name="displayName(cert.exam)"
      @toggle="toggleFavorite"
    />
  </div>
</template>

<style scoped>
.cert-card {
  position: relative;
  display: flex;
  flex-direction: column;
}

.cert-card__link {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  text-decoration: none;
}

.cert-card__link h2 {
  padding-right: 32px;
}

.cert-card__favorite {
  position: absolute;
  top: 12px;
  right: 12px;
}

.cert-instructions {
  font-size: 14px;
  color: var(--text);
  text-align: left;
}

.cert-cta {
  margin-top: auto;
  font-weight: 500;
  color: var(--accent);
}
</style>
