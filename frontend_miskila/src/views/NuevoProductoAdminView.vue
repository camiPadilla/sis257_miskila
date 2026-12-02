<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import api from '../plugins/axios'
import { categoriasProducto } from '../helpers/categorias'
import { normalizarDescripcionPresentacion, normalizarNombreTamano } from '../helpers/presentaciones'
import type { Presentacion, Producto } from '../models/producto'

interface TamanoTortaFormulario {
  idPresentacion?: number
  nombre: string
  cantidadPersonas: string | number
  descripcion: string
  precio: string | number | null
  puntos: string | number
  activa: boolean
}

const route = useRoute()
const router = useRouter()
const error = ref('')
const guardando = ref(false)
const cargandoProducto = ref(false)
const esEdicion = computed(() => route.params.id !== undefined)
const tamanosTorta = ['Pequeño', 'Mediano', 'Grande']
const producto = ref({ nombre: '', categoria: '', descripcion: '', imagen: '', pausado: false })
const presentacionesTorta = ref<TamanoTortaFormulario[]>([crearTamanoTorta()])
const presentacionesExistentes = ref<Presentacion[]>([])
const precio = ref<string | number>('')
const puntos = ref<string | number>('')
const presentacionUnidadActiva = ref(true)
const esTortaPersonalizada = ref(false)

function crearTamanoTorta(): TamanoTortaFormulario {
  return { nombre: '', cantidadPersonas: '', descripcion: '', precio: '', puntos: '', activa: true }
}

watch(
  () => producto.value.categoria,
  (categoria) => {
    if (!esEdicion.value && categoria !== 'tortas') {
      presentacionesTorta.value = [crearTamanoTorta()]
      esTortaPersonalizada.value = false
    }
  },
)

async function cargarProducto(id: number) {
  cargandoProducto.value = true
  error.value = ''
  try {
    const [productoRespuesta, presentacionesRespuesta] = await Promise.all([
      api.get<Producto>(`/productos/${id}`),
      api.get<Presentacion[]>(`/productos/${id}/presentaciones`),
    ])
    if (Number(route.params.id) !== id) return

    const datosProducto = productoRespuesta.data
    const presentaciones = presentacionesRespuesta.data
    presentacionesExistentes.value = presentaciones
    producto.value = {
      nombre: datosProducto.nombre,
      categoria: datosProducto.categoria,
      descripcion: datosProducto.descripcion ?? '',
      imagen: datosProducto.imagen ?? '',
      pausado: datosProducto.pausado,
    }

    if (datosProducto.categoria === 'tortas') {
      presentacionesTorta.value = presentaciones.length
        ? presentaciones.map((presentacion) => ({
            idPresentacion: presentacion.idPresentacion,
            nombre: normalizarNombreTamano(presentacion.nombre),
            cantidadPersonas: presentacion.cantidadPersonas ?? '',
            descripcion: normalizarDescripcionPresentacion(presentacion.descripcion) ?? '',
            precio: presentacion.precio ?? '',
            puntos: presentacion.puntos ?? '',
            activa: presentacion.activa,
          }))
        : [crearTamanoTorta()]
      esTortaPersonalizada.value = presentaciones.length > 0
        && presentaciones.every((presentacion) => presentacion.precio === null)
    } else {
      const presentacion = presentaciones[0]
      precio.value = presentacion?.precio === null || !presentacion ? '' : Number(presentacion.precio)
      puntos.value = presentacion?.puntos ?? ''
      presentacionUnidadActiva.value = presentacion?.activa ?? true
    }
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? 'No se pudo cargar el producto.'
      : 'No se pudo cargar el producto.'
  } finally {
    cargandoProducto.value = false
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id === undefined) return
    const productoId = Number(id)
    if (!Number.isSafeInteger(productoId) || productoId < 1) {
      error.value = 'El producto solicitado no es válido.'
      return
    }
    cargarProducto(productoId)
  },
  { immediate: true },
)

function tamanosDisponibles(indice: number) {
  return tamanosTorta.filter(
    (tamano) =>
      tamano === presentacionesTorta.value[indice].nombre ||
      !presentacionesTorta.value.some((presentacion, otroIndice) =>
        otroIndice !== indice && presentacion.nombre === tamano,
      ),
  )
}

function agregarTamano() {
  if (presentacionesTorta.value.length < tamanosTorta.length) {
    const nombreDisponible = tamanosTorta.find((tamano) =>
      !presentacionesTorta.value.some((presentacion) => presentacion.nombre === tamano),
    )
    presentacionesTorta.value.push({ ...crearTamanoTorta(), nombre: nombreDisponible ?? '' })
  }
}

function quitarTamano(indice: number) {
  if (presentacionesTorta.value.length > 1) presentacionesTorta.value.splice(indice, 1)
}

function textoNumerico(valor: string | number | null) {
  return valor === null ? '' : String(valor).trim()
}

function precioValido(valor: string | number | null) {
  const texto = textoNumerico(valor)
  return /^\d+(\.\d{1,2})?$/.test(texto) && Number(texto) <= 99999999.99
}

function puntosValidos(valor: string | number) {
  const texto = textoNumerico(valor)
  const puntosIngresados = Number(texto)
  return texto !== '' && Number.isSafeInteger(puntosIngresados) && puntosIngresados >= 0
}

function validarFormulario(): string | null {
  if (!producto.value.categoria || !producto.value.nombre.trim()) {
    return 'Completa el nombre del producto y selecciona una categoría.'
  }

  if (producto.value.categoria !== 'tortas') {
    if (!precioValido(precio.value)) return 'Ingresa un precio válido.'
    if (!puntosValidos(puntos.value)) return 'Ingresa una cantidad válida de puntos.'
    return null
  }

  for (const [indice, presentacion] of presentacionesTorta.value.entries()) {
    if (!presentacion.nombre) return `Selecciona un tamaño para la opción ${indice + 1}.`
    if (!presentacion.descripcion.trim()) {
      return `Escribe la descripción del tamaño ${presentacion.nombre}.`
    }
    if (!puntosValidos(presentacion.puntos)) {
      return `Ingresa puntos válidos para el tamaño ${presentacion.nombre}.`
    }
    if (!esTortaPersonalizada.value && !precioValido(presentacion.precio)) {
      return `Ingresa un precio válido para el tamaño ${presentacion.nombre}.`
    }
    const cantidadPersonas = textoNumerico(presentacion.cantidadPersonas)
    if (cantidadPersonas !== '') {
      const cantidadIngresada = Number(cantidadPersonas)
      if (!Number.isSafeInteger(cantidadIngresada) || cantidadIngresada < 1) {
        return `Ingresa una cantidad válida de personas para el tamaño ${presentacion.nombre}.`
      }
    }
  }

  return null
}

async function guardarProducto() {
  if (cargandoProducto.value || guardando.value) return
  const errorValidacion = validarFormulario()
  if (errorValidacion) {
    error.value = errorValidacion
    return
  }

  guardando.value = true
  error.value = ''
  try {
    const presentaciones = producto.value.categoria === 'tortas'
      ? presentacionesTorta.value.map((presentacion) => ({
          idPresentacion: presentacion.idPresentacion,
          nombre: presentacion.nombre,
          descripcion: presentacion.descripcion.trim(),
          cantidadPersonas: textoNumerico(presentacion.cantidadPersonas)
            ? Number(presentacion.cantidadPersonas)
            : undefined,
          precio: esTortaPersonalizada.value ? null : Number(presentacion.precio),
          puntos: Number(presentacion.puntos),
          activa: presentacion.activa,
        }))
      : [{
          idPresentacion: presentacionesExistentes.value[0]?.idPresentacion,
          nombre: presentacionesExistentes.value[0]?.nombre ?? 'Unidad',
          descripcion: presentacionesExistentes.value[0]?.descripcion ?? undefined,
          cantidadPersonas: presentacionesExistentes.value[0]?.cantidadPersonas ?? undefined,
          precio: Number(precio.value),
          puntos: Number(puntos.value),
          activa: presentacionUnidadActiva.value,
        }]

    const datosProducto = {
      ...producto.value,
      nombre: producto.value.nombre.trim(),
      descripcion: producto.value.categoria === 'tortas'
        ? undefined
        : producto.value.descripcion.trim() || (esEdicion.value ? null : undefined),
      imagen: producto.value.imagen.trim() || (esEdicion.value ? null : undefined),
      esTortaPersonalizada: esTortaPersonalizada.value,
      presentaciones,
    }

    if (esEdicion.value) {
      await api.patch(`/productos/${Number(route.params.id)}`, datosProducto)
    } else {
      await api.post('/productos', datosProducto)
    }
    await router.push({
      name: 'catalogo',
      query: { categoria: producto.value.categoria },
    })
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? `No se pudo ${esEdicion.value ? 'actualizar' : 'crear'} el producto.`
      : `No se pudo ${esEdicion.value ? 'actualizar' : 'crear'} el producto.`
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <section class="container py-5">
    <div class="mb-4">
      <p class="text-uppercase fw-semibold miskila-accent mb-1">Administración</p>
      <h1 class="h2 fw-bold mb-0">{{ esEdicion ? 'Editar producto' : 'Agregar producto' }}</h1>
    </div>

    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
    <div v-if="cargandoProducto" class="text-center py-5 text-secondary" role="status">Cargando producto…</div>
    <div v-if="!cargandoProducto && (!esEdicion || producto.categoria)" class="card border-0 shadow-sm">
      <div class="card-body p-4">
        <p class="text-secondary mb-4">
          {{ esEdicion
            ? 'Actualiza los datos del producto y sus presentaciones. Los cambios se reflejarán en el catálogo.'
            : 'Completa los datos del producto y define sus tamaños, descripciones, precios y puntos.' }}
        </p>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="producto-categoria">Categoría</label>
            <select id="producto-categoria" v-model="producto.categoria" class="form-select" :disabled="esEdicion">
              <option value="" disabled>Selecciona una categoría</option>
              <option v-for="categoria in categoriasProducto" :key="categoria.valor" :value="categoria.valor">
                {{ categoria.etiqueta }}
              </option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="producto-nombre">Nombre del producto</label>
            <input
              id="producto-nombre"
              v-model="producto.nombre"
              class="form-control"
              maxlength="100"
              :disabled="!producto.categoria"
              required
            />
          </div>
          <div v-if="producto.categoria !== 'tortas'" class="col-12">
            <label class="form-label" for="producto-descripcion">Descripción</label>
            <textarea
              id="producto-descripcion"
              v-model="producto.descripcion"
              class="form-control"
              maxlength="255"
              rows="3"
              :disabled="!producto.categoria"
            ></textarea>
          </div>
          <div class="col-12">
            <label class="form-label" for="producto-imagen">URL de imagen</label>
            <input
              id="producto-imagen"
              v-model="producto.imagen"
              class="form-control"
              type="url"
              maxlength="255"
              placeholder="https://..."
              :disabled="!producto.categoria"
            />
          </div>
          <div v-if="esEdicion" class="col-12">
            <div class="form-check">
              <input
                id="producto-pausado"
                v-model="producto.pausado"
                class="form-check-input"
                type="checkbox"
              />
              <label class="form-check-label" for="producto-pausado">
                Producto pausado (no disponible para los clientes)
              </label>
            </div>
          </div>

          <template v-if="producto.categoria === 'tortas'">
            <div class="col-12">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 class="h5 mb-1">Tamaños disponibles</h2>
                  <p class="text-secondary mb-0">La imagen del producto se comparte entre todos los tamaños.</p>
                </div>
                <button
                  v-if="presentacionesTorta.length < tamanosTorta.length"
                  class="btn btn-outline-primary"
                  type="button"
                  @click="agregarTamano"
                >
                  Agregar tamaño
                </button>
              </div>

              <div class="form-check mb-3">
                <input
                  id="torta-personalizada"
                  v-model="esTortaPersonalizada"
                  class="form-check-input"
                  type="checkbox"
                />
                <label class="form-check-label" for="torta-personalizada">
                  Torta personalizada (precio a coordinar)
                </label>
              </div>

              <div
                v-for="(presentacion, index) in presentacionesTorta"
                :key="index"
                class="border rounded-3 p-3 mb-3"
              >
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <h3 class="h6 mb-0">Tamaño {{ index + 1 }}</h3>
                  <button
                    v-if="presentacionesTorta.length > 1"
                    class="btn btn-sm btn-outline-secondary"
                    type="button"
                    :aria-label="`Quitar tamaño ${index + 1}`"
                    @click="quitarTamano(index)"
                  >
                    Quitar
                  </button>
                </div>
                <div class="row g-3">
                  <div class="col-md-4">
                    <label class="form-label" :for="`torta-tamano-${index}`">Tamaño</label>
                    <select
                      :id="`torta-tamano-${index}`"
                      v-model="presentacion.nombre"
                      class="form-select"
                      required
                    >
                      <option value="" disabled>Selecciona un tamaño</option>
                      <option
                        v-for="tamano in tamanosDisponibles(index)"
                        :key="tamano"
                        :value="tamano"
                      >
                        {{ tamano }}
                      </option>
                    </select>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label" :for="`torta-personas-${index}`">
                      Cantidad de personas (opcional)
                    </label>
                    <input
                      :id="`torta-personas-${index}`"
                      v-model="presentacion.cantidadPersonas"
                      class="form-control"
                      type="number"
                      min="1"
                      step="1"
                    />
                  </div>
                  <div class="col-md-4">
                    <label class="form-label" :for="`torta-precio-${index}`">Precio (Bs)</label>
                    <input
                      :id="`torta-precio-${index}`"
                      v-model="presentacion.precio"
                      class="form-control"
                      type="number"
                      min="0"
                      max="99999999.99"
                      step="0.01"
                      :placeholder="esTortaPersonalizada ? 'A coordinar' : '0.00'"
                      :disabled="esTortaPersonalizada"
                      :required="!esTortaPersonalizada"
                    />
                  </div>
                  <div class="col-12">
                    <label class="form-label" :for="`torta-descripcion-${index}`">
                      Descripción para {{ presentacion.nombre || 'este tamaño' }}
                    </label>
                    <textarea
                      :id="`torta-descripcion-${index}`"
                      v-model="presentacion.descripcion"
                      class="form-control"
                      maxlength="255"
                      rows="2"
                      required
                    ></textarea>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label" :for="`torta-puntos-${index}`">Puntos</label>
                    <input
                      :id="`torta-puntos-${index}`"
                      v-model="presentacion.puntos"
                      class="form-control"
                      type="number"
                      min="0"
                      step="1"
                      required
                    />
                  </div>
                  <div v-if="esEdicion" class="col-12">
                    <div class="form-check">
                      <input
                        :id="`torta-activa-${index}`"
                        v-model="presentacion.activa"
                        class="form-check-input"
                        type="checkbox"
                      />
                      <label class="form-check-label" :for="`torta-activa-${index}`">
                        Presentación disponible para los clientes
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <template v-else-if="producto.categoria">
            <div class="col-md-4">
              <label class="form-label" for="producto-precio">Precio (Bs)</label>
              <input
                id="producto-precio"
                v-model="precio"
                class="form-control"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                required
              />
            </div>
            <div class="col-md-4">
              <label class="form-label" for="producto-puntos">Puntos</label>
              <input
                id="producto-puntos"
                v-model="puntos"
                class="form-control"
                type="number"
                min="0"
                step="1"
                required
              />
            </div>
            <div v-if="esEdicion" class="col-12">
              <div class="form-check">
                <input
                  id="presentacion-unidad-activa"
                  v-model="presentacionUnidadActiva"
                  class="form-check-input"
                  type="checkbox"
                />
                <label class="form-check-label" for="presentacion-unidad-activa">
                  Presentación disponible para los clientes
                </label>
              </div>
            </div>
          </template>
        </div>
        <button
          class="btn btn-primary mt-4"
          type="button"
          :disabled="guardando || cargandoProducto"
          @click="guardarProducto"
        >
          {{ guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Guardar producto' }}
        </button>
      </div>
    </div>
  </section>
</template>
