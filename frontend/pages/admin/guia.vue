<script setup lang="ts">
import { ChevronDown, Pin, PinOff, Search } from 'lucide-vue-next'
import { LANES, PROBLEMS, SALE_FLOW, SCREENS, SETUP, type GuideItem, type GuideLane } from '~/utils/guide'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const TABS = [
  { id: 'venta', label: 'Cómo es una venta', intro: 'Todo lo que pasa desde que alguien compra hasta que cobrás. Lo azul es lo que hacés vos.', items: SALE_FLOW },
  { id: 'inicio', label: 'Antes de vender', intro: 'Lo que tenés que dejar listo una sola vez, en este orden.', items: SETUP },
  { id: 'pantallas', label: 'Las pantallas', intro: 'Para qué sirve cada parte del menú.', items: SCREENS },
  { id: 'problemas', label: 'Si algo sale mal', intro: 'Los problemas más comunes y cómo resolverlos.', items: PROBLEMS },
]

const route = useRoute()
const tabId = ref('venta')
const activeId = ref(SALE_FLOW[0].id)
const pinned = ref(false)
const lane = ref<GuideLane | ''>('')
const search = ref('')

const tab = computed(() => TABS.find((t) => t.id === tabId.value) || TABS[0])

/** El botón "?" de cada pantalla trae a /admin/guia?ver=pantallas&tema=pedidos. */
function openFromQuery() {
  const wanted = TABS.find((t) => t.id === route.query.ver)
  if (!wanted) return
  tabId.value = wanted.id
  const item = wanted.items.find((i) => i.id === route.query.tema)
  activeId.value = (item || wanted.items[0]).id
  pinned.value = !!item
}
openFromQuery()
watch(() => route.query, openFromQuery)

function openTab(id: string) {
  tabId.value = id
  search.value = ''
  pinned.value = false
  activeId.value = tab.value.items[0].id
}

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const results = computed(() => {
  const words = normalize(search.value).split(/\s+/).filter((w) => w.length > 2)
  if (!words.length) return null
  return TABS.flatMap((t) => t.items).filter((item) => {
    const text = normalize([item.title, item.short, item.detail, item.note, ...(item.steps || [])].join(' '))
    return words.every((word) => text.includes(word))
  })
})

const items = computed<GuideItem[]>(() => results.value ?? tab.value.items)
const active = computed(() => items.value.find((i) => i.id === activeId.value) || items.value[0])
watch(results, () => (pinned.value = false))

// Pasar por encima muestra la explicación; un clic la deja fija para poder ir
// hasta ella con el mouse. La demora evita que cambie al cruzar el mapa.
let timer: ReturnType<typeof setTimeout> | undefined
function hover(id: string) {
  clearTimeout(timer)
  if (pinned.value) return
  timer = setTimeout(() => (activeId.value = id), 130)
}
const leave = () => clearTimeout(timer)
function pick(id: string) {
  clearTimeout(timer)
  pinned.value = !(pinned.value && activeId.value === id)
  activeId.value = id
}
onBeforeUnmount(() => clearTimeout(timer))

// En pantallas chicas la explicación se abre debajo de cada paso.
const openId = ref<string | null>(null)
watch(
  [tabId, activeId, pinned],
  () => {
    if (pinned.value) openId.value = activeId.value
  },
  { immediate: true },
)
const laneTitle = (id?: GuideLane) => LANES.find((l) => l.id === id)?.title
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-slate-900">Documentación</h2>
        <p class="mt-1 text-slate-600">{{ results ? `${results.length} resultados` : tab.intro }}</p>
      </div>
      <div class="relative w-full sm:w-80">
        <Search class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input v-model="search" class="input-base !pl-9" placeholder="¿Qué necesitás? Ej: etiqueta" aria-label="Buscar en la documentación" />
      </div>
    </div>

    <nav class="flex gap-1 overflow-x-auto border-b border-slate-300" aria-label="Partes de la documentación">
      <button
        v-for="t in TABS"
        :key="t.id"
        type="button"
        class="-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors"
        :class="!results && t.id === tabId ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-600 hover:text-slate-900'"
        :aria-current="!results && t.id === tabId ? 'page' : undefined"
        @click="openTab(t.id)"
      >
        {{ t.label }}
      </button>
    </nav>

    <div v-if="tabId === 'venta' && !results" class="flex flex-wrap items-center gap-2">
      <span class="text-sm text-slate-600">Mostrar:</span>
      <button
        v-for="option in [{ id: '' as const, title: 'Todo' }, ...LANES]"
        :key="option.id"
        type="button"
        class="rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors"
        :class="lane === option.id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'"
        :aria-pressed="lane === option.id"
        @click="lane = option.id"
      >
        {{ option.title }}
      </button>
    </div>

    <p v-if="!items.length" class="card p-8 text-center text-slate-600">
      No encontramos nada con “{{ search }}”. Probá con otra palabra, como “envío” o “pago”.
    </p>

    <template v-else>
      <!-- Pantalla grande: mapa a la izquierda, explicación a la derecha -->
      <div class="hidden items-start gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="card p-5">
          <GuideFlow v-if="tabId === 'venta' && !results" :items="items" :active-id="active.id" :lane="lane" @hover="hover" @leave="leave" @pick="pick" />
          <ol v-else class="grid gap-3" :class="tabId === 'inicio' && !results ? '' : 'grid-cols-2'">
            <li v-for="(item, index) in items" :key="item.id" class="relative">
              <span
                v-if="tabId === 'inicio' && !results && index < items.length - 1"
                class="absolute left-[34px] top-full h-3 w-0.5 bg-slate-300"
                aria-hidden="true"
              />
              <button
                type="button"
                class="flex h-full w-full items-center gap-3 rounded-xl border-2 bg-white p-4 text-left transition-shadow"
                :class="item.id === active.id ? 'border-brand-600 ring-4 ring-brand-500/20' : 'border-slate-200 hover:shadow-md'"
                :aria-pressed="item.id === active.id"
                @mouseenter="hover(item.id)"
                @mouseleave="leave"
                @focus="hover(item.id)"
                @click="pick(item.id)"
              >
                <span v-if="tabId === 'inicio' && !results" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{{ index + 1 }}</span>
                <span>
                  <span class="block font-bold text-slate-900">{{ item.title }}</span>
                  <span class="block text-sm text-slate-600">{{ item.short }}</span>
                </span>
              </button>
            </li>
          </ol>
        </div>

        <aside class="card sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-6">
          <div class="mb-3 flex min-h-[28px] items-center justify-between gap-2 text-sm">
            <span class="font-semibold text-slate-600">{{ active.lane ? laneTitle(active.lane) : '' }}</span>
            <button v-if="pinned" type="button" class="flex items-center gap-1.5 font-semibold text-brand-700 hover:underline" @click="pinned = false">
              <PinOff class="h-4 w-4" /> Soltar
            </button>
            <span v-else class="flex items-center gap-1.5 text-slate-500"><Pin class="h-4 w-4" /> Clic para dejarlo fijo</span>
          </div>
          <GuideDetail :item="active" />
        </aside>
      </div>

      <!-- Pantalla chica: se toca un paso y se abre debajo -->
      <ol class="space-y-3 xl:hidden">
        <li
          v-for="(item, index) in items"
          :key="item.id"
          class="card overflow-hidden"
          :class="lane && tabId === 'venta' && !results && item.lane !== lane ? 'hidden' : ''"
        >
          <button
            type="button"
            class="flex w-full items-center gap-3 p-4 text-left"
            :aria-expanded="openId === item.id"
            @click="openId = openId === item.id ? null : item.id"
          >
            <span
              v-if="!results && (tabId === 'venta' || tabId === 'inicio')"
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold"
              :class="tabId === 'inicio' || item.lane === 'store' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'"
            >{{ item.id === 'nopaga' ? '!' : tabId === 'venta' && index > 6 ? index : index + 1 }}</span>
            <span class="min-w-0 flex-1">
              <span v-if="item.lane && !results" class="block text-xs font-semibold text-slate-500">{{ laneTitle(item.lane) }}</span>
              <span class="block font-bold text-slate-900">{{ item.title }}</span>
              <span class="block text-sm text-slate-600">{{ item.short }}</span>
            </span>
            <ChevronDown class="h-5 w-5 shrink-0 text-slate-500 transition-transform" :class="openId === item.id ? 'rotate-180' : ''" />
          </button>
          <div v-if="openId === item.id" class="border-t border-slate-200 p-4">
            <GuideDetail :item="item" hide-title />
          </div>
        </li>
      </ol>
    </template>
  </div>
</template>
