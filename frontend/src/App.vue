<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getHealth } from './api/health'

const state = ref<'checking' | 'connected' | 'failed'>('checking')
const message = ref('')

async function check() {
  state.value = 'checking'
  message.value = 'Checking the API...'
  try {
    const health = await getHealth()
    state.value = 'connected'
    message.value = `API connected (status: ${health.status})`
  } catch (error) {
    state.value = 'failed'
    message.value = error instanceof Error ? error.message : 'Unknown error'
  }
}

onMounted(check)
</script>

<template>
  <main>
    <h1>TripPlanner</h1>
    <p>Flight, hotel and rental car, booked together.</p>
    <p class="status" :class="state" role="status">{{ message }}</p>
    <button type="button" :disabled="state === 'checking'" @click="check">Check again</button>
  </main>
</template>

<style scoped>
main {
  max-width: 36rem;
  margin: 0 auto;
  padding: 4rem 1.25rem;
}
.status {
  margin: 2rem 0 1rem;
  padding: 0.75rem 1rem;
  border-left: 4px solid #6b7280;
  background: #f3f4f6;
  overflow-wrap: anywhere;
}
.connected {
  border-color: #15803d;
}
.failed {
  border-color: #b91c1c;
}
button {
  min-height: 2.75rem;
  padding: 0 1.25rem;
  font: inherit;
}
</style>
