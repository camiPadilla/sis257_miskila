<script setup lang="ts">
import { useAuthStore, useCartStore } from '../stores'
import { useRoute } from 'vue-router'

const auth = useAuthStore()
const cart = useCartStore()
const route = useRoute()
</script>

<template>
  <header class="site-header" :class="{ 'site-header-landing': route.name === 'inicio' }">
    <div class="container">
      <nav class="navbar navbar-expand-lg py-3" aria-label="Navegación principal">
        <button class="navbar-toggler border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#miskila-navigation" aria-controls="miskila-navigation" aria-label="Abrir menú">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div id="miskila-navigation" class="collapse navbar-collapse">
          <div class="navbar-nav mx-auto gap-lg-4">
            <RouterLink class="nav-link header-nav-button" to="/">Inicio</RouterLink>
            <RouterLink class="nav-link header-nav-button" to="/catalogo">Catálogo</RouterLink>
            <RouterLink v-if="auth.user?.rol === 'cliente'" class="nav-link header-nav-button" to="/mis-pedidos">Mis pedidos</RouterLink>
            <RouterLink v-if="auth.isStaff" class="nav-link header-nav-button" to="/panel">Panel</RouterLink>
            <RouterLink v-if="auth.isStaff" class="nav-link header-nav-button" to="/admin/clientes">Clientes</RouterLink>
            <RouterLink v-if="auth.user?.rol === 'administrador'" class="nav-link header-nav-button" to="/admin/productos/nuevo">Agregar producto</RouterLink>
            <RouterLink v-if="auth.user?.rol === 'administrador'" class="nav-link header-nav-button" to="/admin/capacidad">Puntos del día</RouterLink>
          </div>
          <div class="header-actions d-flex align-items-center gap-2">
            <RouterLink
              class="cart-link"
              to="/carrito"
              :aria-label="`Tu Carrito: subtotal ${cart.subtotal.toFixed(2)} Bs, ${cart.totalItems} productos`"
            >
              <span class="cart-label">
                <span>Tu Carrito</span>
                <strong>Subtotal: {{ cart.subtotal.toFixed(2) }} Bs</strong>
              </span>
              <span class="cart-count">{{ cart.totalItems }}</span>
            </RouterLink>
            <RouterLink v-if="!auth.isAuthenticated" class="btn btn-primary rounded-pill px-4" to="/login">Iniciar sesión</RouterLink>
            <button v-else class="btn btn-outline-secondary rounded-pill px-3" type="button" @click="auth.logout">Salir</button>
          </div>
        </div>
      </nav>
    </div>
  </header>
</template>
