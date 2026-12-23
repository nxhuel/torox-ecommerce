<script setup lang="ts">
import { LANES, type GuideItem, type GuideLane } from '~/utils/guide'

/** Mapa de una venta: una columna por quien hace cada cosa, de arriba a abajo. */
const props = defineProps<{ items: GuideItem[]; activeId: string; lane: GuideLane | '' }>()
defineEmits<{ hover: [id: string]; leave: []; pick: [id: string] }>()

const ROW = 88
const NODE = 62
const rows = computed(() => Math.max(...props.items.map((i) => i.row || 1)))
const column = (item: GuideItem) => LANES.findIndex((l) => l.id === item.lane)
const main = computed(() => props.items.filter((i) => i.id !== 'nopaga'))
/** Número de cada paso; el desvío "si no paga" no lleva número. */
const numbers = computed(() => new Map(main.value.map((item, index) => [item.id, index + 1])))

/** Líneas entre pasos. El ancho del dibujo son 300 unidades: 100 por columna. */
const lines = computed(() => {
  const line = (from: GuideItem, to: GuideItem) => {
    const x1 = column(from) * 100 + 50
    const x2 = column(to) * 100 + 50
    const y1 = (from.row! - 0.5) * ROW + NODE / 2
    const y2 = (to.row! - 0.5) * ROW - NODE / 2
    const middle = (y1 + y2) / 2
    return `M${x1} ${y1} V${middle} H${x2} V${y2}`
  }
  const result = main.value.slice(1).map((item, i) => ({ key: item.id, d: line(main.value[i], item), dashed: false }))
  const pay = props.items.find((i) => i.id === 'paga')
  const noPay = props.items.find((i) => i.id === 'nopaga')
  if (pay && noPay) result.push({ key: noPay.id, d: line(pay, noPay), dashed: true })
  return result
})

const styles: Record<GuideLane, string> = {
  buyer: 'border-brass-500 bg-white text-slate-900',
  system: 'border-slate-300 bg-slate-50 text-slate-900',
  store: 'border-brand-700 bg-brand-600 text-white',
}
</script>

<template>
  <div>
    <div class="grid grid-cols-3">
      <div v-for="l in LANES" :key="l.id" class="px-2 pb-3 text-center">
        <p class="font-bold text-slate-900">{{ l.title }}</p>
        <p class="text-xs text-slate-500">{{ l.hint }}</p>
      </div>
    </div>
    <div class="relative">
      <div class="absolute inset-0 grid grid-cols-3 divide-x divide-slate-200" aria-hidden="true"><span /><span /><span /></div>
      <svg
        class="absolute inset-0 h-full w-full"
        :viewBox="`0 0 300 ${rows * ROW}`"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          v-for="line in lines"
          :key="line.key"
          :d="line.d"
          fill="none"
          stroke-width="2"
          vector-effect="non-scaling-stroke"
          :stroke-dasharray="line.dashed ? '5 5' : undefined"
          :class="line.key === activeId ? 'stroke-brand-600' : 'stroke-slate-300'"
        />
      </svg>
      <ol class="relative grid grid-cols-3" :style="{ gridTemplateRows: `repeat(${rows}, ${ROW}px)` }">
        <li
          v-for="item in items"
          :key="item.id"
          class="flex items-center px-2 transition-opacity duration-200"
          :class="lane && item.lane !== lane ? 'opacity-30' : ''"
          :style="{ gridColumn: column(item) + 1, gridRow: item.row }"
        >
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-xl border-2 px-3 text-left transition-shadow"
            :class="[styles[item.lane!], item.id === activeId ? 'ring-4 ring-brand-500/30' : 'hover:shadow-md', item.id === 'nopaga' ? 'border-dashed' : '']"
            :style="{ height: `${NODE}px` }"
            :aria-pressed="item.id === activeId"
            @mouseenter="$emit('hover', item.id)"
            @mouseleave="$emit('leave')"
            @focus="$emit('hover', item.id)"
            @click="$emit('pick', item.id)"
          >
            <span v-if="numbers.get(item.id)" class="w-5 shrink-0 text-center text-sm font-bold" :class="item.lane === 'store' ? 'text-white' : 'text-slate-500'">{{ numbers.get(item.id) }}</span>
            <span class="min-w-0">
              <span class="block text-sm font-bold leading-tight">{{ item.title }}</span>
              <span class="mt-0.5 block truncate text-xs" :class="item.lane === 'store' ? 'text-brand-50' : 'text-slate-500'">{{ item.short }}</span>
            </span>
          </button>
        </li>
      </ol>
    </div>
  </div>
</template>
