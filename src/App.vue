<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted } from 'vue';
import { useAppLifecycle } from '@/modules/navigation/useAppLifecycle';
import ControlsModal from '@/modules/settings/ControlsModal.vue';
import TitleView from '@/modules/title/TitleView.vue';

const RosterView = defineAsyncComponent(() => import('@/modules/roster/selection/RosterView.vue'));
const BattleView = defineAsyncComponent(() => import('@/modules/battle/arena/BattleView.vue'));

const { navigationStore, settingsStore, settingsAction, initApp, cleanupApp } = useAppLifecycle();

onMounted(() => {
  initApp();
});

onUnmounted(() => {
  cleanupApp();
});
</script>

<template>
  <TitleView v-if="navigationStore.screen === 'title'" />
  <RosterView v-else-if="navigationStore.screen === 'roster'" />
  <BattleView v-else />

  <ControlsModal v-if="settingsStore.isControlsOpen" @close="settingsAction.closeControls()" />
</template>
