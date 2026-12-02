<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import api from '../plugins/axios'
import { useAuthStore } from '../stores'

interface UsuarioCuenta {
  idUsuario: number
  nombreCompleto: string | null
  celular: string
  rol: string
  estado: string
}

interface DetallePedidoCliente {
  cantidad: number
  nombrePresentacion: string
  subtotal: string
}

interface PedidoCliente {
  idPedido: number
  fechaCompra: string
  fechaEntrega: string
  horaEntrega: string
  modalidad: string
  total: string
  estado: string
  detalles: DetallePedidoCliente[]
}

const auth = useAuthStore()
const esAdministrador = computed(() => auth.user?.rol === 'administrador')
const usuarios = ref<UsuarioCuenta[]>([])
const pedidosPorUsuario = ref<Record<number, PedidoCliente[]>>({})
const pedidoExpandidoId = ref<number | null>(null)
const cargandoPedidosId = ref<number | null>(null)
const error = ref('')

async function cargar() {
  try {
    usuarios.value = (await api.get<UsuarioCuenta[]>('/usuarios')).data
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? 'No se pudieron cargar los clientes.'
      : 'No se pudieron cargar los clientes.'
  }
}

async function mostrarPedidos(idUsuario: number) {
  error.value = ''
  if (pedidoExpandidoId.value === idUsuario) {
    pedidoExpandidoId.value = null
    return
  }

  pedidoExpandidoId.value = idUsuario
  if (idUsuario in pedidosPorUsuario.value) return

  cargandoPedidosId.value = idUsuario
  try {
    const { data } = await api.get<PedidoCliente[]>(`/usuarios/${idUsuario}/pedidos`)
    pedidosPorUsuario.value[idUsuario] = data
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? 'No se pudieron cargar los pedidos.'
      : 'No se pudieron cargar los pedidos.'
    pedidoExpandidoId.value = null
  } finally {
    cargandoPedidosId.value = null
  }
}

async function accion(id: number, tipo: string) {
  const motivo = prompt('Motivo de la acción:')
  if (!motivo) return
  try {
    await api.post(`/usuarios/${id}/${tipo}`, { motivo })
    await cargar()
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? 'No se pudo completar la acción.'
      : 'No se pudo completar la acción.'
  }
}

function formatoBs(valor: string) {
  return `${Number(valor).toFixed(2)} Bs`
}

onMounted(cargar)
</script>

<template>
  <section class="container py-5">
    <h1 class="h2 fw-bold mb-4">{{ esAdministrador ? 'Clientes y usuarios' : 'Clientes' }}</h1>
    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <div class="table-responsive">
      <table class="table align-middle">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Celular</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Pedidos</th>
            <th v-if="esAdministrador">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="usuario in usuarios" :key="usuario.idUsuario">
            <tr>
              <td>{{ usuario.nombreCompleto || 'Sin nombre' }}</td>
              <td>{{ usuario.celular }}</td>
              <td>{{ usuario.rol }}</td>
              <td>{{ usuario.estado }}</td>
              <td>
                <button
                  v-if="usuario.rol === 'cliente'"
                  class="btn btn-sm btn-outline-primary"
                  type="button"
                  @click="mostrarPedidos(usuario.idUsuario)"
                >
                  {{ pedidoExpandidoId === usuario.idUsuario ? 'Ocultar' : 'Ver pedidos' }}
                </button>
                <span v-else class="text-secondary">—</span>
              </td>
              <td v-if="esAdministrador">
                <button
                  v-if="usuario.estado === 'activo' && usuario.rol === 'cliente'"
                  class="btn btn-sm btn-outline-warning me-1"
                  type="button"
                  @click="accion(usuario.idUsuario, 'suspender')"
                >
                  Suspender
                </button>
                <button
                  v-if="usuario.estado === 'suspendido'"
                  class="btn btn-sm btn-outline-success"
                  type="button"
                  @click="accion(usuario.idUsuario, 'levantar-suspension')"
                >
                  Levantar
                </button>
                <button
                  v-if="usuario.estado !== 'baneado' && usuario.rol === 'cliente'"
                  class="btn btn-sm btn-outline-danger ms-1"
                  type="button"
                  @click="accion(usuario.idUsuario, 'banear')"
                >
                  Banear
                </button>
              </td>
            </tr>
            <tr v-if="pedidoExpandidoId === usuario.idUsuario">
              <td :colspan="esAdministrador ? 6 : 5">
                <p v-if="cargandoPedidosId === usuario.idUsuario" class="mb-0 text-secondary">
                  Cargando pedidos…
                </p>
                <p
                  v-else-if="!pedidosPorUsuario[usuario.idUsuario]?.length"
                  class="mb-0 text-secondary"
                >
                  Este cliente aún no tiene pedidos.
                </p>
                <ul v-else class="list-group">
                  <li
                    v-for="pedido in pedidosPorUsuario[usuario.idUsuario]"
                    :key="pedido.idPedido"
                    class="list-group-item"
                  >
                    <strong>Pedido #{{ pedido.idPedido }}</strong>
                    · {{ pedido.estado }}
                    · Entrega: {{ pedido.fechaEntrega }} {{ pedido.horaEntrega }}
                    · {{ formatoBs(pedido.total) }}
                    <ul class="small text-secondary mt-2 mb-0">
                      <li v-for="(detalle, indice) in pedido.detalles" :key="indice">
                        {{ detalle.cantidad }} × {{ detalle.nombrePresentacion }}
                        ({{ formatoBs(detalle.subtotal) }})
                      </li>
                    </ul>
                  </li>
                </ul>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </section>
</template>
