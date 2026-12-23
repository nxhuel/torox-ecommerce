<script setup lang="ts">
import { Bell, CircleHelp, Menu, LogOut, UserCircle } from 'lucide-vue-next'
import type { Notification } from '~/types'
import { useAuthStore } from '~/stores/auth'
import { useNotificationsStore } from '~/stores/notifications'
import { notificationsService } from '~/services'
import { USER_ROLE_LABELS, useFormat } from '~/composables/useFormat'

defineProps<{
  title: string
}>()

const emit = defineEmits<{ menu: [] }>()

const auth = useAuthStore()
const router = useRouter()

// Campana de avisos (nueva venta). Consulta cada minuto si hay algo nuevo.
const notifications = useNotificationsStore()
const { dateTime } = useFormat()
const toast = useToast()
/** Ayuda de la pantalla en la que está. */
const route = useRoute()
const helpLink = computed(() => {
  const screen = route.path.split('/')[2] || 'dashboard'
  return screen === 'guia' ? null : { path: '/admin/guia', query: { ver: 'pantallas', tema: screen } }
})
const bellOpen = ref(false)
const bellRef = ref<HTMLElement | null>(null)
const recent = computed(() => notifications.items.slice(0, 6))
let timer: ReturnType<typeof setInterval> | undefined

async function checkNew() {
  try {
    const unread = await notificationsService.unreadCount()
    if (unread === notifications.unread) return
    const hasNew = unread > notifications.unread
    await notifications.load()
    if (hasNew && notifications.items[0]) toast.info(notifications.items[0].title)
  } catch {
    /* sin conexión: se reintenta en el próximo minuto */
  }
}

async function openNotification(item: Notification) {
  bellOpen.value = false
  if (!item.isRead) notifications.markRead(item.id).catch(() => {})
  if (item.link?.startsWith('/')) await router.push(item.link)
}

function onDocumentClick(event: MouseEvent) {
  if (!bellRef.value?.contains(event.target as Node)) bellOpen.value = false
}

onMounted(async () => {
  document.addEventListener('click', onDocumentClick)
  timer = setInterval(checkNew, 60_000)
  auth.init()
  await notifications.load()
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  clearInterval(timer)
})

function logout() {
  auth.logout()
  router.push('/auth/login')
}
</script>

<template>
  <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
    <div class="flex items-center gap-3">
      <button
        class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Abrir menú"
        @click="emit('menu')"
      >
        <Menu class="h-5 w-5" />
      </button>
      <h1 class="text-lg font-bold text-slate-900">{{ title }}</h1>
    </div>
    <div class="flex items-center gap-3">
      <NuxtLink
        v-if="helpLink"
        :to="helpLink"
        class="flex items-center gap-1.5 rounded-lg p-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        aria-label="Ayuda de esta pantalla"
      >
        <CircleHelp class="h-5 w-5" /> <span class="hidden md:inline">Ayuda</span>
      </NuxtLink>
      <div ref="bellRef" class="relative">
        <button
          class="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
          :aria-label="`Avisos: ${notifications.unread} sin leer`"
          :aria-expanded="bellOpen"
          @click="bellOpen = !bellOpen"
        >
          <Bell class="h-5 w-5" />
          <span
            v-if="notifications.unread > 0"
            class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
          >
            {{ notifications.unread > 9 ? '9+' : notifications.unread }}
          </span>
        </button>
        <div
          v-if="bellOpen"
          class="absolute -right-16 top-full z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-lg sm:right-0"
        >
          <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p class="text-sm font-bold text-slate-900">Avisos</p>
            <button
              v-if="notifications.unread > 0"
              class="text-xs font-semibold text-brand-600 hover:text-brand-700"
              @click="notifications.markAllRead()"
            >
              Marcar todos como leídos
            </button>
          </div>
          <div v-if="recent.length" class="max-h-96 overflow-y-auto">
            <button
              v-for="item in recent"
              :key="item.id"
              class="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
              @click="openNotification(item)"
            >
              <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="item.isRead ? 'bg-slate-200' : 'bg-brand-500'" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold text-slate-800">{{ item.title }}</span>
                <span class="mt-0.5 block text-xs text-slate-500">{{ item.message }}</span>
                <span class="mt-0.5 block text-xs text-slate-400">{{ dateTime(item.createdAt) }}</span>
              </span>
            </button>
          </div>
          <p v-else class="px-4 py-6 text-center text-sm text-slate-400">Todavía no hay avisos</p>
        </div>
      </div>
      <div class="hidden items-center gap-2.5 sm:flex">
        <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <UserCircle class="h-5 w-5" />
        </span>
        <div class="leading-tight">
          <p class="text-sm font-semibold text-slate-800">{{ auth.user?.firstName }} {{ auth.user?.lastName }}</p>
          <p class="text-xs text-slate-400">{{ USER_ROLE_LABELS[auth.user?.role || 'ADMIN'] }}</p>
        </div>
      </div>
      <button
        class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:text-red-600"
        @click="logout"
      >
        <LogOut class="h-4 w-4" />
        <span class="hidden sm:inline">Salir</span>
      </button>
    </div>
  </header>
</template>