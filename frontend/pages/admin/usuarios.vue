<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import type { User, UserRole } from '~/types'
import { usersService } from '~/services'
import { USER_ROLE_LABELS, useFormat } from '~/composables/useFormat'
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const auth = useAuthStore()
const { date } = useFormat()
const toast = useToast()

const users = ref<User[]>([])
const loading = ref(true)
const loadError = ref('')
// Desde Clientes → "Cambiar rol" se llega con el email ya buscado.
const search = ref(String(useRoute().query.buscar || ''))
const saving = ref<string | null>(null)

const roles: UserRole[] = ['DEVELOPER', 'ADMIN', 'CUSTOMER']

onMounted(async () => {
  try {
    users.value = await usersService.allWithRoles()
  } catch (error: any) {
    loadError.value = error?.message || 'No se pudieron cargar los usuarios'
  } finally {
    loading.value = false
  }
})

// El equipo se muestra siempre completo; el buscador filtra sólo a los clientes.
const sections = computed(() => {
  const q = search.value.trim().toLowerCase()
  const customers = users.value.filter((u) => u.role === 'CUSTOMER')
  return [
    {
      key: 'team',
      title: 'Equipo',
      users: users.value
        .filter((u) => u.role !== 'CUSTOMER')
        .sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role)),
      empty: 'No hay administradores ni desarrolladores.',
    },
    {
      key: 'customers',
      title: 'Clientes',
      users: customers.filter((u) => !q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)),
      empty: q ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no hay clientes registrados.',
    },
  ]
})

async function changeRole(user: User, event: Event) {
  const select = event.target as HTMLSelectElement
  const role = select.value as UserRole
  const ok = window.confirm(
    `¿Cambiar a ${user.email} de ${USER_ROLE_LABELS[user.role]} a ${USER_ROLE_LABELS[role]}?`,
  )
  if (!ok) {
    select.value = user.role
    return
  }
  saving.value = user.id
  try {
    const updated = await usersService.updateRole(user.id, role)
    user.role = updated.role
    toast.success(`${user.firstName} ahora es ${USER_ROLE_LABELS[updated.role]}`)
  } catch (error: any) {
    select.value = user.role
    toast.error(error?.message || 'No se pudo cambiar el rol')
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-bold text-slate-900">Usuarios y roles</h2>
      <p class="text-sm text-slate-500">
        Para que vea los cambios en el menú, el usuario tiene que cerrar sesión y volver a entrar.
      </p>
    </div>

    <div v-if="loading" class="card space-y-3 p-6">
      <BaseSkeleton v-for="i in 5" :key="i" class="h-14" />
    </div>
    <p v-else-if="loadError" class="card p-6 text-sm text-red-600">{{ loadError }}</p>
    <template v-else>
      <section v-for="section in sections" :key="section.key" class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h3 class="font-bold text-slate-900">{{ section.title }}</h3>
          <div v-if="section.key === 'customers'" class="relative w-full max-w-sm">
            <Search class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input v-model="search" class="input-base !pl-9" placeholder="Buscar cliente por nombre o email..." aria-label="Buscar cliente" />
          </div>
        </div>
        <div class="card overflow-hidden">
          <div v-if="section.users.length" class="overflow-x-auto">
            <table class="w-full table-fixed text-sm" style="min-width: 560px">
              <thead>
                <tr class="border-b border-slate-100 bg-slate-50 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                  <th class="w-1/2 px-4 py-3">Usuario</th>
                  <th class="px-4 py-3">Registro</th>
                  <th class="px-4 py-3">Rol</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in section.users" :key="user.id" class="border-b border-slate-50">
                  <td class="px-4 py-3">
                    <p class="truncate font-semibold text-slate-800">{{ user.firstName }} {{ user.lastName }}</p>
                    <p class="truncate text-xs text-slate-500">{{ user.email }}</p>
                  </td>
                  <td class="px-4 py-3 text-slate-600">{{ date(user.createdAt) }}</td>
                  <td class="px-4 py-3">
                    <p v-if="user.id === auth.user?.id" class="font-semibold text-slate-700">
                      {{ USER_ROLE_LABELS[user.role] }} <span class="font-normal text-slate-500">(vos)</span>
                    </p>
                    <select
                      v-else
                      class="input-base !w-auto"
                      :value="user.role"
                      :disabled="saving === user.id"
                      :aria-label="`Rol de ${user.email}`"
                      @change="changeRole(user, $event)"
                    >
                      <option v-for="role in roles" :key="role" :value="role">{{ USER_ROLE_LABELS[role] }}</option>
                    </select>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="p-6 text-center text-sm text-slate-500">{{ section.empty }}</p>
        </div>
      </section>
    </template>
  </div>
</template>
