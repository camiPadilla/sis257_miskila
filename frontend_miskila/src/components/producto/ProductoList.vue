<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from '../../plugins/axios'
import type { Presentacion, Producto } from '../../models/producto'
import { useAuthStore, useCartStore } from '../../stores'
import CategoriaCarousel from '../CategoriaCarousel.vue'
import { categoriasProducto, etiquetaCategoria } from '../../helpers/categorias'
import { normalizarDescripcionPresentacion, normalizarNombreTamano } from '../../helpers/presentaciones'

const productos = ref<Producto[]>([])
const categoriaSeleccionada = ref('todas')
const cargando = ref(true)
const error = ref('')
const route = useRoute()
const auth = useAuthStore()
const cart = useCartStore()

const productosVisibles = computed(() => categoriaSeleccionada.value === 'todas'
  ? productos.value
  : productos.value.filter((producto) => producto.categoria.toLowerCase() === categoriaSeleccionada.value.toLowerCase()))

function seleccionarCategoria(categoria: string) {
  categoriaSeleccionada.value = categoria
  const destino = categoria === 'todas' ? '#catalogo' : '#productos-categoria'
  document.querySelector(destino)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function precioMinimo(producto: Producto) {
  const precios = producto.presentaciones?.filter((item) => item.precio !== null).map((item) => Number(item.precio)).filter((precio) => Number.isFinite(precio)) ?? []
  return precios.length ? Math.min(...precios) : null
}

function mostrarPrecio(precio: string | null) {
  return precio === null ? 'Precio a coordinar' : `${Number(precio).toFixed(2)} Bs`
}

async function cargarCatalogo() {
  cargando.value = true
  error.value = ''
  try {
    const { data } = await api.get<Producto[]>('/productos')
    productos.value = await Promise.all(data.map(async (producto) => {
      const respuesta = await api.get<Presentacion[]>(`/productos/${producto.idProducto}/presentaciones`)
      return { ...producto, presentaciones: respuesta.data.filter((item) => item.activa) }
    }))
  } catch {
    error.value = 'No se pudo cargar el catálogo. Intenta nuevamente.'
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  const categoriaSolicitada = route.query.categoria
  const categoriaNormalizada = typeof categoriaSolicitada === 'string'
    ? categoriaSolicitada.toLocaleLowerCase()
    : ''
  if (categoriasProducto.some((categoria) => categoria.valor === categoriaNormalizada)) {
    categoriaSeleccionada.value = categoriaNormalizada
  }
  cargarCatalogo()
})
</script>

<template>
  <section id="catalogo" class="catalog-section container py-5" aria-labelledby="catalogo-titulo">
    <div class="section-heading text-center mb-4">
      <span class="eyebrow">Pastelería Miskila</span>
      <h1 id="catalogo-titulo" class="text-uppercase">Nuestro Menu</h1>
      <p>Explora nuestras categorías, elige tu postre favorito y personalízalo a tu gusto. ¡Pide en línea fácil y rápido!</p>
    </div>
    <CategoriaCarousel
      class="menu-category-grid"
      :selected-category="categoriaSeleccionada"
      show-images
      layout="grid"
      @select="seleccionarCategoria"
    />
    <div id="productos-categoria" class="category-products-header">
      <span class="category-products-title">
        {{ categoriaSeleccionada === 'todas' ? 'Todos los productos' : etiquetaCategoria(categoriaSeleccionada) }}
      </span>
      <button
        v-if="categoriaSeleccionada !== 'todas'"
        class="btn btn-outline-primary rounded-pill px-3"
        type="button"
        @click="seleccionarCategoria('todas')"
      >
        Mostrar todos
      </button>
    </div>
    <div v-if="cargando" class="text-center py-5 text-secondary">Cargando catálogo…</div>
    <div v-else-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
    <div v-else-if="!productosVisibles.length" class="alert alert-info" role="status">No hay productos en esta categoría.</div>
    <div v-else class="row g-4 mt-2">
      <div v-for="producto in productosVisibles" :key="producto.idProducto" class="col-6 col-md-4">
        <article class="card h-100 border-0 producto-card">
          <div class="product-image-wrap">
            <img class="card-img-top producto-imagen" :src="producto.imagen || '/images/placeholder-producto.svg'" :alt="producto.nombre" />
            <span class="product-category">{{ etiquetaCategoria(producto.categoria) }}</span>
          </div>
          <div class="card-body d-flex flex-column">
            <h2 class="h5 fw-bold mb-2">{{ producto.nombre }}</h2>
            <p v-if="producto.descripcion" class="product-description flex-grow-1">{{ producto.descripcion }}</p>
            <p v-else-if="!producto.presentaciones?.some((presentacion) => presentacion.descripcion)" class="product-description flex-grow-1">Una preparación especial de Miskila.</p>
            <p v-if="producto.pausado" class="alert alert-warning py-2 small mb-3">Producto pausado temporalmente.</p>
            <p v-else-if="precioMinimo(producto) !== null" class="product-price mb-3">Desde {{ precioMinimo(producto)?.toFixed(2) }} Bs</p>
            <p v-else class="product-price mb-3">Precio a coordinar</p>
            <ul class="presentation-list list-group list-group-flush small rounded mb-3">
              <li v-for="presentacion in producto.presentaciones" :key="presentacion.idPresentacion" class="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
                <span>{{ normalizarNombreTamano(presentacion.nombre) }}<span v-if="presentacion.cantidadPersonas"> · {{ presentacion.cantidadPersonas }} personas</span><span v-if="presentacion.descripcion" class="d-block text-secondary">{{ normalizarDescripcionPresentacion(presentacion.descripcion) }}</span><span class="d-block text-secondary">{{ mostrarPrecio(presentacion.precio) }}</span></span>
                <button class="btn btn-sm btn-primary rounded-pill text-nowrap" type="button" :disabled="producto.pausado" @click="cart.add({ idPresentacion: presentacion.idPresentacion, nombreProducto: producto.nombre, nombrePresentacion: normalizarNombreTamano(presentacion.nombre), cantidadPersonas: presentacion.cantidadPersonas, precio: presentacion.precio === null ? null : Number(presentacion.precio) })">Agregar</button>
              </li>
            </ul>
            <router-link
              v-if="auth.user?.rol === 'administrador'"
              class="btn btn-sm btn-outline-primary rounded-pill align-self-start"
              :to="{ name: 'admin-producto-editar', params: { id: producto.idProducto } }"
              :aria-label="`Editar ${producto.nombre}`"
            >
              <span aria-hidden="true">✎</span> Editar
            </router-link>
            <p v-if="producto.pausado" class="small text-secondary mb-0">Este producto no está disponible por ahora.</p>
          </div>
        </article>
      </div>
    </div>
    <div class="catalog-contact mt-5">
      <div><span class="eyebrow">¿Tienes una idea especial?</span><h2>Hablemos de tu torta personalizada</h2></div>
      <a class="btn btn-outline-primary rounded-pill px-4" href="https://wa.link/m0juem" target="_blank" rel="noreferrer">Escribir por WhatsApp ↗</a>
    </div>
  </section>
</template>
