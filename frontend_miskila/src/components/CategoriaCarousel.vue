<script setup lang="ts">
import { ref } from 'vue'

withDefaults(defineProps<{
  selectedCategory: string
  showImages?: boolean
}>(), {
  showImages: false,
})

const emit = defineEmits<{
  select: [category: string]
}>()

const categoriasContainer = ref<HTMLElement | null>(null)
const categorias = [
  { nombre: 'Todas', etiqueta: 'Todos', icono: '🍰', imagen: '/images/categorias/Todos.jpg' },
  { nombre: 'Tortas', etiqueta: 'Tortas', icono: '🎂', imagen: '/images/categorias/TortasCategoria.jpg' },
  { nombre: 'Masitas', etiqueta: 'Masitas', icono: '🧁', imagen: '/images/categorias/MasitasCategoria.jpg' },
  { nombre: 'Rollos', etiqueta: 'Rollos y queques', icono: '🥐', imagen: '/images/categorias/RolloQuequesCategoria.jpg' },
  { nombre: 'Empanadas', etiqueta: 'Empanadas', icono: '🥟', imagen: '/images/categorias/EmpanadasCategoria.jpg' },
  { nombre: 'Pays', etiqueta: 'Pays', icono: '🥧', imagen: '/images/categorias/PaysCategoria.jpg' },
  { nombre: 'Cupcakes', etiqueta: 'Cupcakes', icono: '🧁', imagen: '/images/categorias/CupcakesCategoria.jpg' },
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
    <button class="category-carousel-control category-carousel-prev" type="button" aria-label="Ver categorías anteriores" @click="moverCategorias(-1)">‹</button>
    <div ref="categoriasContainer" class="category-cards" aria-label="Categorías del catálogo">
      <button
        v-for="categoria in categorias"
        :key="categoria.nombre"
        class="category-card"
        :class="{
          active: selectedCategory === categoria.nombre,
          'category-card-with-image': showImages && categoria.imagen,
        }"
        type="button"
        @click="emit('select', categoria.nombre)"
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
          {{ categoria.nombre === 'Todas' ? 'Ver todo' : 'Ver productos' }}
        </span>
      </button>
    </div>
    <button class="category-carousel-control category-carousel-next" type="button" aria-label="Ver categorías siguientes" @click="moverCategorias(1)">›</button>
  </div>
</template>
