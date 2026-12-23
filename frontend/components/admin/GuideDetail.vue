<script setup lang="ts">
import { ArrowRight, Info } from 'lucide-vue-next'
import type { GuideItem } from '~/utils/guide'

defineProps<{ item: GuideItem; hideTitle?: boolean }>()
const isExternal = (to: string) => to.startsWith('http')
</script>

<template>
  <div>
    <h3 v-if="!hideTitle" class="mb-2 text-xl font-bold text-slate-900">{{ item.title }}</h3>
    <p class="text-[15px] leading-relaxed text-slate-700">{{ item.detail }}</p>
    <ol v-if="item.steps?.length" class="mt-4 space-y-2.5">
      <li v-for="(step, index) in item.steps" :key="index" class="flex gap-3 text-[15px] leading-relaxed text-slate-800">
        <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{{ index + 1 }}</span>
        <span>{{ step }}</span>
      </li>
    </ol>
    <p v-if="item.note" class="mt-4 flex gap-2.5 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
      <Info class="mt-0.5 h-4 w-4 shrink-0" /> <span>{{ item.note }}</span>
    </p>
    <NuxtLink
      v-if="item.to"
      :to="item.to"
      :target="isExternal(item.to) ? '_blank' : undefined"
      class="btn-primary mt-5"
    >
      {{ item.toLabel }} <ArrowRight class="h-4 w-4" />
    </NuxtLink>
  </div>
</template>
