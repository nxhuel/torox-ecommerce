<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { notificationsService } from '~/services'

// La baja se confirma con un botón: algunos correos abren los links solos para
// revisarlos y darían de baja al cliente sin que lo pida.
const route = useRoute()
const user = computed(() => String(route.query.user || ''))
const token = computed(() => String(route.query.token || ''))
const saving = ref(false)
const done = ref(false)
const error = ref('')

useHead({ title: 'Dejar de recibir novedades | TOROX', meta: [{ name: 'robots', content: 'noindex' }] })

async function confirm() {
  saving.value = true
  error.value = ''
  try {
    await notificationsService.unsubscribe(user.value, token.value)
    done.value = true
  } catch {
    error.value = 'No pudimos darte de baja. Abrí de nuevo el link del mail o escribinos por WhatsApp.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="container-torox py-16">
    <div class="card mx-auto max-w-lg p-6 text-center">
      <template v-if="done">
        <h1 class="text-xl font-bold text-slate-900">Listo, te dimos de baja</h1>
        <p class="mt-2 text-sm text-slate-500">
          No vas a recibir más novedades por mail. Los avisos de tus compras te van a seguir llegando.
        </p>
      </template>
      <template v-else>
        <h1 class="text-xl font-bold text-slate-900">¿Dejar de recibir novedades?</h1>
        <p class="mt-2 text-sm text-slate-500">
          No te vamos a mandar más ofertas por mail. Los avisos de tus compras te van a seguir llegando.
        </p>
        <button class="btn-primary mt-5" :disabled="saving || !user || !token" @click="confirm">
          <Loader2 v-if="saving" class="h-4 w-4 animate-spin" />
          Darme de baja
        </button>
        <p v-if="!user || !token" class="mt-3 text-sm text-red-600">El link está incompleto. Abrilo desde el mail.</p>
        <p v-if="error" class="mt-3 text-sm text-red-600">{{ error }}</p>
      </template>
    </div>
  </div>
</template>
