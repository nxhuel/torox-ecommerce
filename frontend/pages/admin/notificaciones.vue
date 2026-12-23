<script setup lang="ts">
import { Send, Loader2, Bell, Gift, Tag, Package, Truck, Info, Mail } from 'lucide-vue-next'
import type { Broadcast } from '~/types'
import { notificationsService } from '~/services'
import { NOTIFICATION_TYPE_LABELS, useFormat } from '~/composables/useFormat'
import { useApi } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { dateTime } = useFormat()
const toast = useToast()
const broadcasts = ref<Broadcast[]>([])
const loading = ref(true)
const sending = ref(false)
const testingMail = ref(false)
const { api } = useApi()

/** Manda un mail de prueba al usuario logueado y avisa si salió o por qué falló. */
async function testMail() {
  testingMail.value = true
  try {
    const result = await api<{ ok: boolean; error?: string }>('/mail/test', { method: 'POST' })
    if (result.ok) toast.success('Mail de prueba enviado. Revisá tu bandeja de entrada y spam.')
    else toast.show(`No se pudo enviar el mail: ${result.error}`, 'error', 10000)
  } catch (e: any) {
    toast.show(`No se pudo enviar el mail: ${e?.message}`, 'error', 10000)
  } finally {
    testingMail.value = false
  }
}

const form = reactive({
  type: 'PROMOTION',
  title: '',
  message: '',
  link: '',
  sendEmail: false,
})
const broadcastResult = ref<Awaited<ReturnType<typeof notificationsService.broadcast>> | null>(null)

const typeIcons: Record<string, Component> = {
  PROMOTION: Gift,
  OFFER: Tag,
  ORDER_STATUS: Package,
  SHIPMENT_STATUS: Truck,
  SYSTEM: Info,
}

onMounted(async () => {
  try {
    broadcasts.value = await notificationsService.broadcasts()
  } catch (error: any) {
    toast.error(error?.message || 'No se pudo cargar el historial')
  } finally {
    loading.value = false
  }
})

async function send() {
  if (!form.title || !form.message) {
    toast.error('Completá título y mensaje')
    return
  }
  if (
    form.sendEmail &&
    !window.confirm('Se va a mandar también por mail a todos los clientes registrados. No se puede deshacer. ¿Enviar?')
  )
    return
  sending.value = true
  broadcastResult.value = null
  try {
    const result = await notificationsService.broadcast({
      type: form.type,
      title: form.title,
      message: form.message,
      link: form.link || undefined,
      sendEmail: form.sendEmail,
    })
    broadcastResult.value = result
    if (result.email?.failed) toast.error('Se avisó en el sistema, pero fallaron mails')
    else toast.success('Notificación enviada')
    form.title = ''
    form.message = ''
    form.link = ''
    form.sendEmail = false
    broadcasts.value = await notificationsService.broadcasts()
  } catch (error: any) {
    toast.error(error.message)
  } finally {
    sending.value = false
  }
}

const typeStyles: Record<string, string> = {
  PROMOTION: 'bg-pink-50 text-pink-600',
  OFFER: 'bg-amber-50 text-amber-600',
  ORDER_STATUS: 'bg-brand-50 text-brand-600',
  SHIPMENT_STATUS: 'bg-indigo-50 text-indigo-600',
  SYSTEM: 'bg-slate-100 text-slate-500',
}
</script>

<template>
 <div>
  <div class="mb-6 flex justify-end">
    <button class="btn-secondary" :disabled="testingMail" @click="testMail">
      <Loader2 v-if="testingMail" class="h-4 w-4 animate-spin" />
      <Mail v-else class="h-4 w-4" />
      Probar envío de mails
    </button>
  </div>
  <div class="grid gap-6 lg:grid-cols-2">
    <!-- Broadcast form -->
    <div class="card h-fit p-6">
      <h2 class="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900">
        <Send class="h-5 w-5 text-brand-600" /> Enviar notificación
      </h2>
      <p class="mb-5 text-sm text-slate-500">Se envía a todos los clientes registrados</p>

      <div class="space-y-4">
        <div>
          <label class="label-base">Tipo</label>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
              v-for="(label, key) in NOTIFICATION_TYPE_LABELS"
              :key="key"
              class="rounded-lg border px-3 py-2 text-xs font-semibold transition"
              :class="form.type === key ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'"
              @click="form.type = key"
            >
              {{ label }}
            </button>
          </div>
        </div>
        <div>
          <label class="label-base">Título *</label>
          <input v-model="form.title" class="input-base" placeholder="¡Nueva oferta disponible!" />
        </div>
        <div>
          <label class="label-base">Mensaje *</label>
          <textarea v-model="form.message" rows="3" class="input-base" placeholder="Descripción de la notificación" />
        </div>
        <div>
          <label class="label-base">Link (opcional)</label>
          <input v-model="form.link" class="input-base" placeholder="/productos" />
        </div>
        <div>
          <label class="label-base">¿Por dónde se envía?</label>
          <div class="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              class="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition"
              :class="!form.sendEmail ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'"
              :aria-pressed="!form.sendEmail"
              @click="form.sendEmail = false"
            >
              <Bell class="h-4 w-4" /> Solo sistema
            </button>
            <button
              type="button"
              class="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition"
              :class="form.sendEmail ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'"
              :aria-pressed="form.sendEmail"
              @click="form.sendEmail = true"
            >
              <Mail class="h-4 w-4" /> Sistema y mail
            </button>
          </div>
          <p v-if="form.sendEmail" class="mt-2 text-xs text-slate-500">
            El mail incluye un link de baja. No les llega a quienes ya se dieron de baja.
          </p>
        </div>
        <button class="btn-primary w-full" :disabled="sending" @click="send">
          <Loader2 v-if="sending" class="h-4 w-4 animate-spin" />
          <Send v-else class="h-4 w-4" />
          Enviar a todos los clientes
        </button>
        <div
          v-if="broadcastResult"
          class="rounded-lg p-3 text-sm"
          :class="broadcastResult.email?.failed ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'"
        >
          <p>En el sistema: {{ broadcastResult.notified }} clientes.</p>
          <template v-if="broadcastResult.email">
            <p>
              Por mail: {{ broadcastResult.email.sent }} enviados, {{ broadcastResult.email.failed }} fallidos,
              {{ broadcastResult.email.unsubscribed }} dados de baja.
            </p>
            <p v-if="broadcastResult.email.error">Motivo: {{ broadcastResult.email.error }}</p>
          </template>
        </div>
      </div>
    </div>

    <!-- Historial de envíos -->
    <div>
      <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
        <Bell class="h-5 w-5 text-brand-600" /> Notificaciones enviadas
      </h2>
      <div v-if="loading" class="space-y-3">
        <BaseSkeleton v-for="i in 4" :key="i" class="h-20 !rounded-xl" />
      </div>
      <div v-else-if="broadcasts.length" class="space-y-3">
        <div v-for="notification in broadcasts" :key="notification.id" class="card p-4">
          <div class="flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" :class="typeStyles[notification.type]">
              <component :is="typeIcons[notification.type] || Bell" class="h-4.5 w-4.5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-bold text-slate-900">{{ notification.title }}</p>
                <span class="text-xs text-slate-400">{{ dateTime(notification.createdAt) }}</span>
              </div>
              <p class="mt-0.5 line-clamp-2 text-sm text-slate-600">{{ notification.message }}</p>
              <p class="mt-1 text-xs text-slate-400">
                {{ NOTIFICATION_TYPE_LABELS[notification.type] }} • {{ notification.notified }}
                {{ notification.notified === 1 ? 'cliente' : 'clientes' }} en el sistema
                <template v-if="notification.sendEmail">
                  • {{ notification.emailSent }} por mail<span v-if="notification.emailFailed" class="text-red-600">, {{ notification.emailFailed }} fallidos</span>
                </template>
              </p>
            </div>
          </div>
        </div>
      </div>
      <EmptyState v-else icon="bell" title="Todavía no enviaste notificaciones" description="Las que envíes a tus clientes van a quedar registradas acá." />
    </div>
  </div>
 </div>
</template>