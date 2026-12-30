<script setup lang="ts">
import { provide } from 'vue'
import AppFooter from './components/app/AppFooter.vue'
import AppHeader from './components/app/AppHeader.vue'
import SyncBanner from './components/app/SyncBanner.vue'
import { syncError } from './composables/useSync'
import { headerNoticesKey } from './headerNotices'

provide(headerNoticesKey, '#header-notices')

function dismissSyncError() {
  syncError.value = null
}
</script>

<template>
  <AppHeader />
  <div id="header-notices" />
  <SyncBanner v-if="syncError" :message="syncError" @dismiss="dismissSyncError" />
  <main>
    <RouterView v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>
  <AppFooter />
</template>

<style scoped>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
}
</style>
