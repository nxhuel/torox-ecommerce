<script setup lang="ts">
import { Clock, Loader2 } from 'lucide-vue-next'
import type { Order } from '~/types'
import { useCheckoutReturn } from '~/composables/useCheckoutReturn'

const route = useRoute()
const router = useRouter()
const { checkPayment, isPaid, loadOrder } = useCheckoutReturn()

const orderId = computed(() => String(route.query.orderId || ''))
const order = ref<Order | null>(null)
const loading = ref(true)

onMounted(async () => {
  if (!orderId.value) return router.replace('/')
  const status = await checkPayment(orderId.value, 2)
  if (isPaid(status)) return router.replace(`/checkout/success?orderId=${orderId.value}`)
  if (status === 'REJECTED') return router.replace(`/checkout/failure?orderId=${orderId.value}`)
  order.value = await loadOrder(orderId.value)
  loading.value = false
})
</script>

<template>
  <div class="container-torox w-full py-12">
    <div class="mx-auto max-w-lg text-center">
      <div v-if="loading" class="py-12">
        <Loader2 class="mx-auto h-12 w-12 animate-spin text-amber-600" />
        <p class="mt-4 text-lg font-medium text-slate-600">Consultando a Mercado Pago...</p>
      </div>
      <div v-else class="space-y-6">
        <div class="rounded-xl border border-amber-200 bg-amber-50 p-8">
          <Clock class="mx-auto h-16 w-16 text-amber-600" />
          <h1 class="mt-4 text-2xl font-bold text-amber-900">Todavía no se acreditó el pago</h1>
          <p class="mt-2 text-amber-800">
            <template v-if="order">El pedido <strong>{{ order.orderNumber }}</strong> se confirma</template>
            <template v-else>Tu pedido se confirma</template>
            cuando Mercado Pago nos avise que está pago. Si pagaste en efectivo puede tardar.
          </p>
          <p class="mt-1 text-sm text-amber-800">Te vamos a mandar un mail apenas se acredite.</p>
        </div>
        <button class="btn-primary" @click="router.push(`/pedidos/${orderId}`)">Ver mi pedido</button>
      </div>
    </div>
  </div>
</template>
