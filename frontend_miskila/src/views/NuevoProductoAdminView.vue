<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import api from '../plugins/axios'

interface TamanoTortaFormulario {
  nombre: string
  cantidadPersonas: string
  descripcion: string
  precio: string
  puntos: string
}

const router = useRouter()
const error = ref('')
const guardando = ref(false)
const categorias = ['TORTAS', 'QUEQUES', 'PAY Y TARTAS', 'CHEESECAKES', 'BROWNIES Y ALFAJORES', 'GALLETAS', 'MASITAS', 'DONAS Y BERLINES', 'PANES']
const tamanosTorta = ['Pequeño', 'Mediano', 'Grande']
const producto = ref({ nombre: '', categoria: '', descripcion: '', imagen: '' })
const presentacionesTorta = ref<TamanoTortaFormulario[]>([crearTamanoTorta()])
const precio = ref('')
const puntos = ref('')
const esTortaPersonalizada = ref(false)

function crearTamanoTorta(): TamanoTortaFormulario {
  return { nombre: '', cantidadPersonas: '', descripcion: '', precio: '', puntos: '' }
}

watch(
  () => producto.value.categoria,
  (categoria) => {
    if (categoria !== 'TORTAS') {
      presentacionesTorta.value = [crearTamanoTorta()]
      esTortaPersonalizada.value = false
    }
  },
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
    presentacionesTorta.value.push(crearTamanoTorta())
  }
}

function quitarTamano(indice: number) {
  if (presentacionesTorta.value.length > 1) presentacionesTorta.value.splice(indice, 1)
}

function precioValido(valor: string) {
  return /^\d+(\.\d{1,2})?$/.test(valor.trim()) && Number(valor) <= 99999999.99
}

function puntosValidos(valor: string) {
  const puntosIngresados = Number(valor)
  return valor.trim() !== '' && Number.isSafeInteger(puntosIngresados) && puntosIngresados >= 0
}

function validarFormulario(): string | null {
  if (!producto.value.categoria || !producto.value.nombre.trim()) {
    return 'Completa el nombre del producto y selecciona una categoría.'
  }

  if (producto.value.categoria !== 'TORTAS') {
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
    if (presentacion.cantidadPersonas.trim() !== '') {
      const cantidadIngresada = Number(presentacion.cantidadPersonas)
      if (!Number.isSafeInteger(cantidadIngresada) || cantidadIngresada < 1) {
        return `Ingresa una cantidad válida de personas para el tamaño ${presentacion.nombre}.`
      }
    }
  }

  return null
}

async function guardarProducto() {
  const errorValidacion = validarFormulario()
  if (errorValidacion) {
    error.value = errorValidacion
    return
  }

  guardando.value = true
  error.value = ''
  try {
    const presentaciones = producto.value.categoria === 'TORTAS'
      ? presentacionesTorta.value.map((presentacion) => ({
          nombre: presentacion.nombre,
          descripcion: presentacion.descripcion.trim(),
          cantidadPersonas: presentacion.cantidadPersonas.trim()
            ? Number(presentacion.cantidadPersonas)
            : undefined,
          precio: esTortaPersonalizada.value ? null : Number(presentacion.precio),
          puntos: Number(presentacion.puntos),
        }))
      : [{
          nombre: 'Unidad',
          precio: Number(precio.value),
          puntos: Number(puntos.value),
        }]

    await api.post('/productos', {
      ...producto.value,
      nombre: producto.value.nombre.trim(),
      descripcion: producto.value.categoria === 'TORTAS'
        ? undefined
        : producto.value.descripcion.trim() || undefined,
      imagen: producto.value.imagen.trim() || undefined,
      esTortaPersonalizada: esTortaPersonalizada.value,
      presentaciones,
    })
    await router.push('/admin/productos')
  } catch (exception) {
    error.value = axios.isAxiosError(exception)
      ? exception.response?.data?.message ?? 'No se pudo crear el producto.'
      : 'No se pudo crear el producto.'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <section class="container py-5">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <p class="text-uppercase fw-semibold miskila-accent mb-1">Administración</p>
        <h1 class="h2 fw-bold mb-0">Agregar producto</h1>
      </div>
      <button class="btn btn-outline-secondary" type="button" @click="router.push('/admin/productos')">
        Volver
      </button>
    </div>

    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
    <div class="card border-0 shadow-sm">
      <div class="card-body p-4">
        <p class="text-secondary mb-4">
          Completa los datos del producto y define sus tamaños, descripciones, precios y puntos.
        </p>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="producto-categoria">Categoría</label>
            <select id="producto-categoria" v-model="producto.categoria" class="form-select">
              <option value="" disabled>Selecciona una categoría</option>
              <option v-for="categoria in categorias" :key="categoria" :value="categoria">
                {{ categoria }}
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
          <div v-if="producto.categoria !== 'TORTAS'" class="col-12">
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

          <template v-if="producto.categoria === 'TORTAS'">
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
          </template>
        </div>
        <button
          class="btn btn-primary mt-4"
          type="button"
          :disabled="guardando || !producto.categoria || !producto.nombre.trim()"
          @click="guardarProducto"
        >
          {{ guardando ? 'Guardando...' : 'Guardar producto' }}
        </button>
      </div>
    </div>
  </section>
</template>
