<script setup lang="ts">
import { CheckCircle, Loader2 } from 'lucide-vue-next'
import type { Order } from '~/types'
import { useCheckoutReturn } from '~/composables/useCheckoutReturn'
import { useFormat } from '~/composables/useFormat'

const route = useRoute()
const router = useRouter()
const { currency } = useFormat()
const { checkPayment, isPaid, loadOrder } = useCheckoutReturn()

const orderId = computed(() => String(route.query.orderId || ''))
const order = ref<Order | null>(null)
const loading = ref(true)

onMounted(async () => {
  if (!orderId.value) return router.replace('/')
  const status = await checkPayment(orderId.value, 4)
  if (!isPaid(status)) {
    // Sólo se felicita si Mercado Pago confirmó el pago.
    const page = status === 'REJECTED' ? 'failure' : 'pending'
    return router.replace(`/checkout/${page}?orderId=${orderId.value}`)
  }
  order.value = await loadOrder(orderId.value)
  loading.value = false
})
</script>

<template>
  <div class="container-torox w-full py-12">
    <div class="mx-auto max-w-lg text-center">
      <div v-if="loading" class="py-12">
        <Loader2 class="mx-auto h-12 w-12 animate-spin text-brand-600" />
        <p class="mt-4 text-lg font-medium text-slate-600">Confirmando el pago con Mercado Pago...</p>
      </div>
      <div v-else class="space-y-6">
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-8">
          <CheckCircle class="mx-auto h-16 w-16 text-emerald-600" />
          <h1 class="mt-4 text-2xl font-bold text-emerald-900">¡Pago aprobado!</h1>
          <p class="mt-2 text-emerald-700">
            <template v-if="order">Tu pedido <strong>{{ order.orderNumber }}</strong> por {{ currency(order.total) }} está confirmado.</template>
            <template v-else>Tu pedido está confirmado.</template>
          </p>
          <p class="mt-1 text-sm text-emerald-700">Te mandamos un mail con la confirmación.</p>
        </div>
        <button class="btn-primary" @click="router.push(`/pedidos/${orderId}`)">Ver mi pedido</button>
      </div>
    </div>
  </div>
</template>
