<script setup lang="ts">
import { ref } from 'vue'
import { categoriasProducto } from '../helpers/categorias'

withDefaults(defineProps<{
  selectedCategory: string
  showImages?: boolean
  layout?: 'carousel' | 'grid'
}>(), {
  showImages: false,
  layout: 'carousel',
})

const emit = defineEmits<{
  select: [category: string]
}>()

const categoriasContainer = ref<HTMLElement | null>(null)
const categorias = [
  { valor: 'todas', etiqueta: 'Todos', icono: '🍰', imagen: '/images/categorias/Todos.jpg' },
  ...categoriasProducto,
]

function moverCategorias(direccion: number) {
  const container = categoriasContainer.value
  if (!container) return

  container.scrollBy({
    left: direccion * Math.min(container.clientWidth * 0.8, 520),
    behavior: 'smooth',
  })
}
</script>

<template>
  <div class="category-carousel">
    <button
      v-if="layout === 'carousel'"
      class="category-carousel-control category-carousel-prev"
      type="button"
      aria-label="Ver categorías anteriores"
      @click="moverCategorias(-1)"
    >
      ‹
    </button>
    <div
      ref="categoriasContainer"
      class="category-cards"
      :class="{ 'category-cards-grid': layout === 'grid' }"
      aria-label="Categorías del catálogo"
    >
      <button
        v-for="categoria in categorias"
        :key="categoria.valor"
        class="category-card"
        :class="{
          active: selectedCategory === categoria.valor,
          'category-card-with-image': showImages && categoria.imagen,
        }"
        type="button"
        @click="emit('select', categoria.valor)"
      >
        <img
          v-if="showImages && categoria.imagen"
          class="category-card-image"
          :src="categoria.imagen"
          alt=""
          aria-hidden="true"
        />
        <span v-else class="category-card-icon" aria-hidden="true">{{ categoria.icono }}</span>
        <span class="category-card-title">{{ categoria.etiqueta }}</span>
        <span v-if="!showImages || !categoria.imagen" class="category-card-action">
          {{ categoria.valor === 'todas' ? 'Ver todo' : 'Ver productos' }}
        </span>
      </button>
    </div>
    <button
      v-if="layout === 'carousel'"
      class="category-carousel-control category-carousel-next"
      type="button"
      aria-label="Ver categorías siguientes"
      @click="moverCategorias(1)"
    >
      ›
    </button>
  </div>
</template>
