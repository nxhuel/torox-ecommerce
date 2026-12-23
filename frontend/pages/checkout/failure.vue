<script setup lang="ts">
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import type { Order } from '~/types'
import { useCheckoutReturn, type MpStatus } from '~/composables/useCheckoutReturn'

// Acá llega quien canceló en Mercado Pago y también a quien le rechazaron el pago.
const route = useRoute()
const router = useRouter()
const toast = useToast()
const { checkPayment, isPaid, loadOrder, retryPayment } = useCheckoutReturn()

const orderId = computed(() => String(route.query.orderId || ''))
const order = ref<Order | null>(null)
const status = ref<MpStatus>('NOT_FOUND')
const loading = ref(true)
const retrying = ref(false)

onMounted(async () => {
  if (!orderId.value) return router.replace('/')
  status.value = await checkPayment(orderId.value)
  if (isPaid(status.value)) return router.replace(`/checkout/success?orderId=${orderId.value}`)
  if (status.value === 'PENDING') return router.replace(`/checkout/pending?orderId=${orderId.value}`)
  order.value = await loadOrder(orderId.value)
  loading.value = false
})

async function retry() {
  if (!order.value) return
  retrying.value = true
  try {
    await retryPayment(order.value)
  } catch (error: any) {
    toast.error(error?.message || 'No se pudo abrir Mercado Pago. Probá de nuevo.')
    retrying.value = false
  }
}
</script>

<template>
  <div class="container-torox w-full py-12">
    <div class="mx-auto max-w-lg text-center">
      <div v-if="loading" class="py-12">
        <Loader2 class="mx-auto h-12 w-12 animate-spin text-amber-600" />
        <p class="mt-4 text-lg font-medium text-slate-600">Consultando a Mercado Pago...</p>
      </div>
      <div v-else class="space-y-6">
        <div class="rounded-xl border border-red-200 bg-red-50 p-8">
          <AlertCircle class="mx-auto h-16 w-16 text-red-600" />
          <h1 class="mt-4 text-2xl font-bold text-red-900">
            {{ status === 'REJECTED' ? 'Mercado Pago rechazó el pago' : 'No completaste el pago' }}
          </h1>
          <p class="mt-2 text-red-800">
            La compra no está confirmada<template v-if="order"> (pedido {{ order.orderNumber }})</template>.
            {{ status === 'REJECTED' ? 'Podés intentar con otro medio de pago.' : 'Podés retomarla cuando quieras.' }}
          </p>
        </div>
        <div class="flex flex-col gap-3">
          <button v-if="order?.status === 'PENDING_PAYMENT'" class="btn-primary" :disabled="retrying" @click="retry">
            <Loader2 v-if="retrying" class="h-4 w-4 animate-spin" />
            Volver a intentar el pago
          </button>
          <button class="btn-secondary" @click="router.push('/productos')">Seguir comprando</button>
        </div>
      </div>
    </div>
  </div>
</template>
