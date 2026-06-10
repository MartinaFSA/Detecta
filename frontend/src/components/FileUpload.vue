<script setup>
import { ref } from 'vue'
import DropZone from './DropZone.vue'
import FileIcon from '../assets/icons/file.svg'
import { scrollTo } from '../assets/utils.ts'

const files = ref(null)

const uploadedFiles = ref([])
const results = ref(null)
const loading = ref(false)
const errorMsg = ref(null)

const consolidatedResults = ref([])
const diagnosticoFugas = ref(null)


function onFilesDropped(files) {
  uploadedFiles.value.push(...files)
}

async function analyzeDocuments() {
  if (uploadedFiles.value.length === 0) return

  loading.value = true
  errorMsg.value = null
  results.value = null
  movimientosConsolidados.value = [];

  const movementsPool = [];

  // Process the files one by one
  try {
    console.log(`Enviando ${fileToProcess.name} al servidor...`)
    
    const formData = new FormData()
    formData.append('archivoResumen', fileToProcess)
    // Cambiar la URL por la de tu entorno si no usás el puerto 3000
    const response = await fetch('http://localhost:3000/api/analizar', {
      method: 'POST',
      body: formData // Fetch setea automáticamente el header Content-Type multipart/form-data
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Error al procesar el documento.')
    }

    const data = await response.json()
    
    if (data.success) {
      results.value = data
      console.log('Movimientos normalizados con éxito:', data)
    }

  } catch (error) {
    console.error('Fallo en la comunicación con el backend:', error)
    errorMsg.value = error.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section id="hero">
    <div>
      <h1>Detecta</h1>
      <p>Analiza tus gastos de forma inteligente.</p>
      <p>Consolida tus cobros de múltiples billeteras virtuales y tarjetas, detectando automáticamente comisiones ocultas o desvíos.</p>
    </div>
    <div class="rounded_image">
      <img src="/hero.png" alt="Ilustración decorativa">
    </div>
  </section>

  <DropZone @files-dropped="onFilesDropped"></DropZone>

  <section id="file-list" v-if="uploadedFiles.length > 0">
    <h2>Archivos subidos:</h2>
    <ul>
      <li v-for="(file, index) in uploadedFiles" :key="index">
        {{ file.name }} - {{ (file.size / 1024).toFixed(2) }} KB
      </li>
    </ul>
    <button type="button" @click="analyzeDocuments" :disabled="loading">
      {{ loading ? 'Analizando...' : 'Analizar documentos' }}
    </button>
  </section>

  <div v-if="errorMsg" style="color: red; margin: 20px 0;">
    ⚠️ Error: {{ errorMsg }}
  </div>

  <section v-if="results" style="margin-top: 30px; padding: 20px; background: #f4f4f5; border-radius: 8px;">
    <h3>🎉 ¡Procesamiento Exitoso!</h3>
    <p><strong>Método de parseo:</strong> {{ results.metodo }}</p>
    <p><strong>Total de movimientos encontrados:</strong> {{ results.totalMovimientos }}</p>
    
    <details>
      <summary>Ver JSON de transacciones normalizadas</summary>
      <pre>{{ JSON.stringify(results.datos, null, 2) }}</pre>
    </details>
  </section>
</template>
