<script setup lang="ts">
import { onMounted, ref } from 'vue'
import axios from 'axios'
import api from '../plugins/axios'
import type { Presentacion, Producto } from '../models/producto'

interface FormularioPresentacion {
  nombre: string
  descripcion: string
  cantidadPersonas: string
  precio: string
  puntos: string
  activa: boolean
}

const productos = ref<Producto[]>([])
const productoSeleccionado = ref<Producto | null>(null)
const presentaciones = ref<Presentacion[]>([])
const error = ref('')
const mensaje = ref('')
const editando = ref<number | null>(null)
const mostrarFormularioProducto = ref(false)
const categorias = ['TORTAS', 'QUEQUES', 'PAY Y TARTAS', 'CHEESECAKES', 'BROWNIES Y ALFAJORES', 'GALLETAS', 'MASITAS', 'DONAS Y BERLINES', 'PANES']
const productoFormulario = ref({ nombre: '', categoria: '', descripcion: '', imagen: '' })
const formulario = ref<FormularioPresentacion>({
  nombre: '',
  descripcion: '',
  cantidadPersonas: '',
  precio: '',
  puntos: '0',
  activa: true,
})

function mostrarError(exception: unknown) {
  return axios.isAxiosError(exception)
    ? exception.response?.data?.message ?? 'No se pudo completar la operación.'
    : 'No se pudo completar la operación.'
}

async function cargarProductos() {
  try {
    productos.value = (await api.get<Producto[]>('/productos')).data
  } catch (exception) {
    error.value = mostrarError(exception)
  }
}

async function guardarProducto() {
  try {
    await api.post('/productos', {
      ...productoFormulario.value,
      imagen: productoFormulario.value.imagen || undefined,
    })
    mensaje.value = 'Producto creado correctamente.'
    mostrarFormularioProducto.value = false
    await cargarProductos()
  } catch (exception) {
    error.value = mostrarError(exception)
  }
}

async function seleccionar(producto: Producto) {
  productoSeleccionado.value = producto
  try {
    presentaciones.value = (
      await api.get<Presentacion[]>(`/productos/${producto.idProducto}/presentaciones`)
    ).data
  } catch (exception) {
    error.value = mostrarError(exception)
  }
}

function nuevaPresentacion() {
  editando.value = null
  formulario.value = {
    nombre: '',
    descripcion: '',
    cantidadPersonas: '',
    precio: '',
    puntos: '0',
    activa: true,
  }
}

function editar(item: Presentacion) {
  editando.value = item.idPresentacion
  formulario.value = {
    nombre: item.nombre,
    descripcion: item.descripcion ?? '',
    cantidadPersonas: item.cantidadPersonas?.toString() ?? '',
    precio: item.precio ?? '',
    puntos: String(item.puntos ?? 0),
    activa: item.activa,
  }
}

async function guardar() {
  if (!productoSeleccionado.value) return

  const body = {
    nombre: formulario.value.nombre,
    descripcion: formulario.value.descripcion.trim() || null,
    cantidadPersonas: formulario.value.cantidadPersonas
      ? Number(formulario.value.cantidadPersonas)
      : undefined,
    precio: formulario.value.precio === '' ? null : Number(formulario.value.precio),
    puntos: Number(formulario.value.puntos),
    activa: formulario.value.activa,
  }

  try {
    if (editando.value) {
      await api.patch(`/productos/presentaciones/${editando.value}`, body)
    } else {
      await api.post(`/productos/${productoSeleccionado.value.idProducto}/presentaciones`, body)
    }
    mensaje.value = 'Presentación guardada.'
    await seleccionar(productoSeleccionado.value)
    nuevaPresentacion()
  } catch (exception) {
    error.value = mostrarError(exception)
  }
}

async function cambiarEstado(item: Presentacion) {
  try {
    await api.patch(`/productos/presentaciones/${item.idPresentacion}`, { activa: !item.activa })
    if (productoSeleccionado.value) await seleccionar(productoSeleccionado.value)
  } catch (exception) {
    error.value = mostrarError(exception)
  }
}

onMounted(cargarProductos)
</script>

<template>
  <section class="container py-5">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h1 class="h2 fw-bold mb-0">Productos y presentaciones</h1>
      <RouterLink class="btn btn-primary" to="/admin/productos/nuevo">Agregar producto</RouterLink>
    </div>
    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
    <div v-if="mensaje" class="alert alert-success" role="status">{{ mensaje }}</div>

    <div v-if="mostrarFormularioProducto" class="card border-0 shadow-sm mb-4">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="h5 mb-0">Nuevo producto</h2>
          <button
            class="btn btn-sm btn-outline-secondary"
            type="button"
            @click="mostrarFormularioProducto = false"
          >
            Cancelar
          </button>
        </div>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="producto-categoria">Categoría</label>
            <select
              id="producto-categoria"
              v-model="productoFormulario.categoria"
              class="form-select"
            >
              <option value="" disabled>Selecciona una categoría</option>
              <option v-for="categoria in categorias" :key="categoria" :value="categoria">
                {{ categoria }}
              </option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="producto-nombre">Nombre</label>
            <input
              id="producto-nombre"
              v-model="productoFormulario.nombre"
              class="form-control"
              :disabled="!productoFormulario.categoria"
              required
            />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="producto-descripcion">Descripción</label>
            <input
              id="producto-descripcion"
              v-model="productoFormulario.descripcion"
              class="form-control"
              :disabled="!productoFormulario.categoria"
            />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="producto-imagen">URL de imagen</label>
            <input
              id="producto-imagen"
              v-model="productoFormulario.imagen"
              class="form-control"
              type="url"
              placeholder="https://..."
              :disabled="!productoFormulario.categoria"
            />
          </div>
        </div>
        <button
          class="btn btn-primary mt-3"
          type="button"
          :disabled="!productoFormulario.categoria || !productoFormulario.nombre.trim()"
          @click="guardarProducto"
        >
          Guardar producto
        </button>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-12 col-lg-4">
        <div class="list-group shadow-sm">
          <button
            v-for="producto in productos"
            :key="producto.idProducto"
            class="list-group-item list-group-item-action d-flex justify-content-between"
            :class="{ active: productoSeleccionado?.idProducto === producto.idProducto }"
            type="button"
            @click="seleccionar(producto)"
          >
            <span>{{ producto.nombre }}</span>
            <span class="badge text-bg-light">{{ producto.categoria }}</span>
          </button>
        </div>
      </div>
      <div class="col-12 col-lg-8">
        <div v-if="!productoSeleccionado" class="alert alert-info">
          Selecciona un producto para administrar sus presentaciones.
        </div>
        <template v-else>
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 class="h4 mb-1">{{ productoSeleccionado.nombre }}</h2>
              <span class="text-secondary">Presentaciones disponibles</span>
            </div>
            <button class="btn btn-primary" type="button" @click="nuevaPresentacion">
              Nueva presentación
            </button>
          </div>
          <div class="table-responsive mb-4">
            <table class="table align-middle">
              <thead>
                <tr>
                  <th>Tamaño</th>
                  <th>Descripción</th>
                  <th>Personas</th>
                  <th>Precio</th>
                  <th>Puntos</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in presentaciones" :key="item.idPresentacion">
                  <td>{{ item.nombre }}</td>
                  <td>{{ item.descripcion || '—' }}</td>
                  <td>{{ item.cantidadPersonas || '—' }}</td>
                  <td>{{ item.precio === null ? 'A coordinar' : `${Number(item.precio).toFixed(2)} Bs` }}</td>
                  <td>{{ item.puntos }}</td>
                  <td>{{ item.activa ? 'Activa' : 'Inactiva' }}</td>
                  <td class="text-nowrap">
                    <button
                      class="btn btn-sm btn-outline-primary me-1"
                      type="button"
                      @click="editar(item)"
                    >
                      Editar
                    </button>
                    <button
                      class="btn btn-sm btn-outline-secondary"
                      type="button"
                      @click="cambiarEstado(item)"
                    >
                      {{ item.activa ? 'Desactivar' : 'Activar' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="card border-0 shadow-sm">
            <div class="card-body">
              <h3 class="h5">{{ editando ? 'Editar presentación' : 'Nueva presentación' }}</h3>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="presentacion-nombre">Tamaño o nombre</label>
                  <input id="presentacion-nombre" v-model="formulario.nombre" class="form-control" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="presentacion-personas">Cantidad de personas</label>
                  <input
                    id="presentacion-personas"
                    v-model="formulario.cantidadPersonas"
                    class="form-control"
                    type="number"
                    min="1"
                  />
                </div>
                <div class="col-12">
                  <label class="form-label" for="presentacion-descripcion">Descripción del tamaño</label>
                  <textarea
                    id="presentacion-descripcion"
                    v-model="formulario.descripcion"
                    class="form-control"
                    maxlength="255"
                    rows="2"
                  ></textarea>
                </div>
                <div class="col-md-4">
                  <label class="form-label" for="presentacion-precio">Precio</label>
                  <input
                    id="presentacion-precio"
                    v-model="formulario.precio"
                    class="form-control"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Vacío si se coordina"
                  />
                </div>
                <div class="col-md-4">
                  <label class="form-label" for="presentacion-puntos">Puntos</label>
                  <input
                    id="presentacion-puntos"
                    v-model="formulario.puntos"
                    class="form-control"
                    type="number"
                    min="0"
                    step="1"
                  />
                </div>
                <div class="col-md-4 d-flex align-items-end">
                  <div class="form-check">
                    <input
                      id="presentacion-activa"
                      v-model="formulario.activa"
                      class="form-check-input"
                      type="checkbox"
                    />
                    <label class="form-check-label" for="presentacion-activa">Activa</label>
                  </div>
                </div>
              </div>
              <button class="btn btn-primary mt-3" type="button" @click="guardar">
                Guardar presentación
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
