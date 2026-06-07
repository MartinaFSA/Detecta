<script setup>
import { ref } from 'vue'
import viteLogo from '../assets/vite.svg'
import heroImg from '../assets/hero.png'
import vueLogo from '../assets/vue.svg'

const count = ref(0)
</script>

<template>
  <section id="center">
    <div class="hero">
      <img :src="heroImg" class="base" width="170" height="179" alt="" />
      <img :src="vueLogo" class="framework" alt="Vue logo" />
      <img :src="viteLogo" class="vite" alt="Vite logo" />
    </div>
    <div>
      <h1>Detecta</h1>
      <p>Analiza tus gastos de forma inteligente.</p>
      <p>Consolida tus cobros de múltiples billeteras virtuales y tarjetas, detectando automáticamente comisiones ocultas o desvíos.</p>
    </div>
  </section>

  <section id="next-steps">
    <div id="docs">
      <svg class="icon" role="presentation" aria-hidden="true">
        <use href="/icons.svg#documentation-icon"></use>
      </svg>
      <h2>Arrastra tus resúmenes bancarios</h2>
      <p>La app analizará los documentos y te dará insights sobre tus gastos.</p>
      <small>Al usar la aplicación, aceptas nuestros términos de servicio y política de privacidad.</small>
    </div>
    <div id="social">
      <svg class="icon" role="presentation" aria-hidden="true">
        <use href="/icons.svg#social-icon"></use>
      </svg>
      <h2>Contactanos</h2>
      <ul>
        <li>
          <a href="https://github.com/" target="_blank">
            <svg class="button-icon" role="presentation" aria-hidden="true">
              <use href="/icons.svg#github-icon"></use>
            </svg>
            GitHub
          </a>
        </li>
        <li>
          <a href="https://x.com/vite_js" target="_blank">
            <svg class="button-icon" role="presentation" aria-hidden="true">
              <use href="/icons.svg#x-icon"></use>
            </svg>
            Instagram
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>
