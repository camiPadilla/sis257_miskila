<script setup lang="ts">
import { useRouter } from 'vue-router'
import CategoriaCarousel from '../components/CategoriaCarousel.vue'

const router = useRouter()

function abrirCategoria(category: string) {
  void router.push({
    name: 'catalogo',
    query: category === 'todas' ? {} : { categoria: category },
  })
}
</script>

<template>
  <div class="landing-page">
    <section class="landing-hero">
      <div class="landing-hero-overlay"></div>
      <div class="container landing-hero-content">
        <img class="landing-logo-image" src="/images/logo-miskila-sin-fondo.png" alt="Miskila Pastelería" />
      </div>
    </section>

    <section class="home-category-section container" aria-labelledby="home-products-heading">
      <h2 id="home-products-heading" class="landing-script home-products-heading">Nuestros productos</h2>
      <CategoriaCarousel selected-category="todas" show-images @select="abrirCategoria" />
    </section>

    <section class="landing-about">
      <div class="container row align-items-center g-4 mx-auto">
        <div class="col-md-5"><div class="about-wordmark">Miskila<small>Pastelería</small></div></div>
        <div class="col-md-7"><span class="landing-script">Sobre nosotros</span><p>Miskila nace del amor por los postres artesanales y la ilusión de compartirlos contigo. Cada producto es preparado con dedicación, ingredientes seleccionados y el toque especial de nuestra pastelería.</p></div>
      </div>
    </section>
  </div>
</template>
