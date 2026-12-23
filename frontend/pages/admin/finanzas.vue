<script setup lang="ts">
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
  Pencil,
  Trash2,
} from 'lucide-vue-next'
import type { FinanceMovement } from '~/types'
import { financeService } from '~/services'
import { MOVEMENT_CATEGORY_LABELS, useFormat } from '~/composables/useFormat'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { currency, date } = useFormat()
const toast = useToast()

const movements = ref<FinanceMovement[]>([])
const summary = ref<any>(null)
const monthly = ref<{ label: string; income: number; expense: number }[]>([])
const loading = ref(true)
const page = ref(1)
const totalPages = ref(1)
const typeFilter = ref('')
const limit = 12

type MovementType = FinanceMovement['type']

const CATEGORIES: Record<MovementType, string[]> = {
  INCOME: ['SALE', 'OTHER'],
  EXPENSE: ['MERCHANDISE', 'LOGISTICS', 'ADVERTISING', 'SALARY', 'OTHER'],
}

/** Un solo formulario para cargar y para editar ingresos y gastos. */
const showModal = ref(false)
const editing = ref<FinanceMovement | null>(null)
const formType = ref<MovementType>('EXPENSE')
const saving = ref(false)
const deleting = ref<string | null>(null)
const form = reactive({ category: '', description: '', amount: null as number | null, date: '' })

const modalTitle = computed(
  () => `${editing.value ? 'Editar' : 'Registrar'} ${formType.value === 'INCOME' ? 'ingreso' : 'gasto'}`,
)

/** Fecha en formato yyyy-mm-dd, en el huso de Argentina. */
function toInputDate(value: string | Date) {
  return new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
}

function openCreate(type: MovementType) {
  editing.value = null
  formType.value = type
  form.category = CATEGORIES[type][0]
  form.description = ''
  form.amount = null
  form.date = toInputDate(new Date())
  showModal.value = true
}

function openEdit(movement: FinanceMovement) {
  editing.value = movement
  formType.value = movement.type
  form.category = movement.category
  form.description = movement.description
  form.amount = Number(movement.amount)
  form.date = toInputDate(movement.date)
  showModal.value = true
}

onMounted(load)

async function load() {
  loading.value = true
  try {
    const [m, s, monthlyData] = await Promise.all([
      financeService.movements({ page: page.value, limit, type: typeFilter.value || undefined }),
      financeService.summary(),
      financeService.monthly(6),
    ])
    movements.value = m.items
    totalPages.value = m.meta?.totalPages || 1
    summary.value = s
    monthly.value = monthlyData
  } finally {
    loading.value = false
  }
}

function changeType() {
  page.value = 1
  load()
}

async function save() {
  const description = form.description.trim()
  const amount = Math.round(Number(form.amount) * 100) / 100
  if (!description || !(amount > 0)) {
    toast.error('Completá la descripción y un monto válido')
    return
  }
  const data = { category: form.category, description, amount, date: form.date || undefined }
  saving.value = true
  try {
    if (editing.value) {
      // Si la fecha no cambió no se manda, para conservar la hora original.
      if (data.date === toInputDate(editing.value.date)) data.date = undefined
      await financeService.update(editing.value.id, data)
    } else if (formType.value === 'INCOME') {
      await financeService.recordIncome(data)
    } else {
      await financeService.recordExpense(data)
    }
    toast.success(editing.value ? 'Movimiento actualizado' : 'Movimiento registrado')
    showModal.value = false
    await load()
  } catch (error: any) {
    toast.error(error.message)
  } finally {
    saving.value = false
  }
}

async function removeMovement(movement: FinanceMovement) {
  const warning = movement.referenceId ? '\n\nViene de una venta: el pedido y el pago no se modifican.' : ''
  if (
    !window.confirm(
      `¿Eliminar "${movement.description}" por ${currency(movement.amount)}?${warning}\n\nEsta acción no se puede deshacer.`,
    )
  )
    return
  deleting.value = movement.id
  try {
    await financeService.remove(movement.id)
    toast.success('Movimiento eliminado')
    if (movements.value.length === 1 && page.value > 1) page.value--
    await load()
  } catch (error: any) {
    toast.error(error.message)
  } finally {
    deleting.value = null
  }
}

const chartMax = computed(() => Math.max(1, ...monthly.value.flatMap((m) => [m.income, m.expense])))

const categoryColors: Record<string, string> = {
  SALE: 'bg-emerald-50 text-emerald-700',
  MERCHANDISE: 'bg-blue-50 text-blue-700',
  LOGISTICS: 'bg-indigo-50 text-indigo-700',
  ADVERTISING: 'bg-pink-50 text-pink-700',
  SALARY: 'bg-amber-50 text-amber-700',
  OTHER: 'bg-slate-100 text-slate-600',
}

function categoryLabel(movement: FinanceMovement) {
  return MOVEMENT_CATEGORY_LABELS[movement.category] || movement.category
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-slate-900">Finanzas</h2>
        <p class="text-sm text-slate-500">Libro contable simplificado</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-secondary" @click="openCreate('INCOME')">
          <Plus class="h-4 w-4" /> Registrar ingreso
        </button>
        <button class="btn-primary" @click="openCreate('EXPENSE')">
          <Plus class="h-4 w-4" /> Registrar gasto
        </button>
      </div>
    </div>

    <div v-if="loading" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <BaseSkeleton v-for="i in 4" :key="i" class="h-28 !rounded-xl" />
    </div>

    <div v-else-if="summary" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="card p-5">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500">Ingresos totales</p>
            <p class="mt-2 text-2xl font-extrabold text-emerald-600">{{ currency(summary.totalIncome) }}</p>
          </div>
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp class="h-5.5 w-5.5" />
          </span>
        </div>
      </div>
      <div class="card p-5">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500">Gastos totales</p>
            <p class="mt-2 text-2xl font-extrabold text-red-600">{{ currency(summary.totalExpense) }}</p>
          </div>
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <TrendingDown class="h-5.5 w-5.5" />
          </span>
        </div>
      </div>
      <div class="card p-5">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500">Ganancia</p>
            <p class="mt-2 text-2xl font-extrabold" :class="summary.profit >= 0 ? 'text-slate-900' : 'text-red-600'">
              {{ currency(summary.profit) }}
            </p>
          </div>
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Wallet class="h-5.5 w-5.5" />
          </span>
        </div>
      </div>
      <div class="card p-5">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500">Del mes</p>
            <p class="mt-2 text-2xl font-extrabold text-slate-900">{{ currency(summary.monthProfit) }}</p>
            <p class="mt-0.5 text-xs text-slate-400">{{ currency(summary.monthIncome) }} ingresos / {{ currency(summary.monthExpense) }} gastos</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Monthly chart -->
    <div v-if="!loading && monthly.length" class="card p-6">
      <h3 class="mb-6 font-bold text-slate-900">Ingresos y gastos por mes</h3>
      <div class="flex h-52 items-end gap-3">
        <div v-for="item in monthly" :key="item.label" class="flex h-full flex-1 flex-col items-center gap-2">
          <div class="flex min-h-0 w-full flex-1 items-end justify-center gap-1">
            <div class="w-1/3 rounded-t bg-emerald-500 transition-all" :style="{ height: `${Math.max(2, (item.income / chartMax) * 100)}%` }" />
            <div class="w-1/3 rounded-t bg-red-400 transition-all" :style="{ height: `${Math.max(2, (item.expense / chartMax) * 100)}%` }" />
          </div>
          <span class="text-[11px] font-medium text-slate-500">{{ item.label }}</span>
        </div>
      </div>
      <div class="mt-3 flex justify-center gap-5 text-xs text-slate-500">
        <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Ingresos</span>
        <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-red-400" /> Gastos</span>
      </div>
    </div>

    <!-- Movements -->
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-slate-900">Movimientos</h3>
      <select v-model="typeFilter" class="input-base !w-auto !py-1.5" @change="changeType">
        <option value="">Todos</option>
        <option value="INCOME">Ingresos</option>
        <option value="EXPENSE">Gastos</option>
      </select>
    </div>

    <div class="card overflow-hidden">
      <div v-if="loading" class="space-y-3 p-6">
        <BaseSkeleton v-for="i in 6" :key="i" class="h-12" />
      </div>
      <div v-else-if="movements.length" class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
              <th class="px-4 py-3">Fecha</th>
              <th class="px-4 py-3">Descripción</th>
              <th class="px-4 py-3">Categoría</th>
              <th class="px-4 py-3 text-right">Monto</th>
              <th class="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="movement in movements" :key="movement.id" class="border-b border-slate-50">
              <td class="px-4 py-3 text-slate-600">{{ date(movement.date) }}</td>
              <td class="px-4 py-3 font-medium text-slate-800">{{ movement.description }}</td>
              <td class="px-4 py-3">
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="categoryColors[movement.category]">
                  {{ categoryLabel(movement) }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <span class="flex items-center justify-end gap-1.5 font-bold" :class="movement.type === 'INCOME' ? 'text-emerald-600' : 'text-red-600'">
                  <ArrowDownToLine v-if="movement.type === 'INCOME'" class="h-4 w-4" />
                  <ArrowUpFromLine v-else class="h-4 w-4" />
                  {{ movement.type === 'INCOME' ? '+' : '-' }}{{ currency(movement.amount) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex justify-end gap-1">
                  <button
                    class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    title="Editar"
                    :aria-label="`Editar ${movement.description}`"
                    @click="openEdit(movement)"
                  >
                    <Pencil class="h-4 w-4" />
                  </button>
                  <button
                    class="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    title="Eliminar"
                    :aria-label="`Eliminar ${movement.description}`"
                    :disabled="deleting === movement.id"
                    @click="removeMovement(movement)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState v-else icon="inbox" title="Sin movimientos" description="No hay movimientos financieros todavía." />
    </div>

    <div v-if="totalPages > 1" class="flex justify-center gap-2">
      <button
        v-for="p in totalPages"
        :key="p"
        class="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold"
        :class="p === page ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white text-slate-600'"
        @click="page = p; load()"
      >
        {{ p }}
      </button>
    </div>

    <!-- Alta y edición -->
    <BaseModal :open="showModal" :title="modalTitle" @close="showModal = false">
      <div class="grid gap-4">
        <div>
          <label class="label-base" for="mov-category">Categoría</label>
          <select id="mov-category" v-model="form.category" class="input-base">
            <option v-for="category in CATEGORIES[formType]" :key="category" :value="category">
              {{ MOVEMENT_CATEGORY_LABELS[category] }}
            </option>
          </select>
        </div>
        <div>
          <label class="label-base" for="mov-description">Descripción *</label>
          <input id="mov-description" v-model="form.description" class="input-base" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label-base" for="mov-amount">Monto *</label>
            <input id="mov-amount" v-model.number="form.amount" type="number" min="0.01" step="0.01" class="input-base" />
          </div>
          <div>
            <label class="label-base" for="mov-date">Fecha</label>
            <input id="mov-date" v-model="form.date" type="date" class="input-base" />
          </div>
        </div>
        <p v-if="editing?.referenceId" class="text-xs text-slate-500">
          Este ingreso viene de una venta. Editarlo cambia Finanzas, no el pedido.
        </p>
      </div>
      <template #footer>
        <button class="btn-secondary" @click="showModal = false">Cancelar</button>
        <button class="btn-primary" :disabled="saving" @click="save">
          <Loader2 v-if="saving" class="h-4 w-4 animate-spin" />
          {{ editing ? 'Guardar cambios' : 'Registrar' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>
