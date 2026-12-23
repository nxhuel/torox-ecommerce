import type { Order } from '~/types'
import { ordersService } from '~/services'
import { useApi } from '~/composables/useApi'

export type MpStatus = 'APPROVED' | 'ALREADY_APPROVED' | 'REJECTED' | 'PENDING' | 'NOT_FOUND'

/**
 * Lo que comparten las páginas a las que vuelve el comprador desde Mercado
 * Pago. El estado sale siempre de lo que responde Mercado Pago, nunca de la URL.
 */
export function useCheckoutReturn() {
  const { api } = useApi()

  const isPaid = (status: MpStatus) => status === 'APPROVED' || status === 'ALREADY_APPROVED'

  /** NOT_FOUND = no hay ningún pago (canceló) o MP todavía no lo registró. */
  async function checkPayment(orderId: string, attempts = 1): Promise<MpStatus> {
    let status: MpStatus = 'NOT_FOUND'
    for (let i = 0; i < attempts; i++) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 2500))
      try {
        const res = await api<{ status: MpStatus }>(`/payments/mercadopago/confirm/${orderId}`, { method: 'POST' })
        status = res.status
        if (isPaid(status) || status === 'REJECTED') return status
      } catch {
        /* se reintenta; el aviso automático también puede confirmarlo */
      }
    }
    return status
  }

  /** Quien compra sin cuenta no puede leer el pedido: se usa la copia del checkout. */
  async function loadOrder(orderId: string): Promise<Order | null> {
    try {
      return await ordersService.get(orderId)
    } catch {
      try {
        const saved = JSON.parse(sessionStorage.getItem('torox_last_order') || 'null')
        return saved?.id === orderId ? saved : null
      } catch {
        return null
      }
    }
  }

  /** Vuelve a abrir Mercado Pago para el mismo pedido. */
  async function retryPayment(order: Order) {
    const result = await api<{ initPoint: string }>('/payments/mercadopago/create-preference', {
      method: 'POST',
      body: {
        orderId: order.id,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        customerPhone: order.customerPhone || undefined,
      },
    })
    window.location.href = result.initPoint
  }

  return { checkPayment, isPaid, loadOrder, retryPayment }
}
