<script setup>
import { ref } from 'vue'
import DropZone from './DropZone.vue'
import FileIcon from '../assets/icons/file.svg'
import { scrollTo } from '../assets/js/utils.ts'

const files = ref(null)

const uploadedFiles = ref([])
const results = ref(null)
const loading = ref(false)
const errorMsg = ref(null)

const consolidatedResults = ref([])
const finalDiagnostic = ref()


function onFilesDropped(files) {
  uploadedFiles.value.push(...files)
}


async function analyzeDocuments() {
  if (uploadedFiles.value.length === 0) return

  loading.value = true
  errorMsg.value = null
  results.value = null
  consolidatedResults.value = []

  const movementsPool = []

  try {    
    // Process files sequentially
    for (const fileToProcess of uploadedFiles.value) {
      console.log(`Uploading ${fileToProcess.name} to server...`)
      const formData = new FormData()
      formData.append('accountSummary', fileToProcess)

      const response = await fetch('http://localhost:3000/api/analyze', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(`Error on ${fileToProcess.name}: ${errorData.error || 'Processing failure'}`)
      }

      const data = await response.json()
      
      if (data.success && data.movements) {
        results.value = data
        movementsPool.push(...data.movements)
      }
    }

    if (movementsPool.length === 0) {
      throw new Error('No movements extracted from the uploaded files.')
    }

    // Consolidate and sort chronologically
    consolidatedResults.value = movementsPool.sort((a, b) => {
      const [dayA, monthA, yearA] = a.date.split(' ')[0].split('/')
      const [dayB, monthB, yearB] = b.date.split(' ')[0].split('/')
      
      const dateA = new Date(yearA, monthA - 1, dayA)
      const dateB = new Date(yearB, monthB - 1, dayB)
      
      return dateA - dateB
    })

    console.log('Chronologically unified movements timeline:', consolidatedResults.value)

    // Pass data to the core analytical engine
    await analyzeMovements(consolidatedResults.value)

  } catch (error) {
    console.error('Pipeline process failure:', error)
    errorMsg.value = error.message
  } finally {
    loading.value = false
  }
}

async function analyzeMovements(movements) {
  console.log('Requesting analytical diagnostics engine...')
  
  const response = await fetch('http://localhost:3000/api/diagnostic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ movements })
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Error on the financial leaks detection engine.')
  }

  const finalResult = await response.json()
  if (finalResult.success) {
    finalDiagnostic.value = finalResult.diagnostic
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
    Error: {{ errorMsg }}
  </div>

  <section v-if="finalDiagnostic">
    <h2>Resumen</h2>

    <div id="diagnostic_summary" class="row-wrap">
      <div class="card centered-column">
        <h3 class="muted">Ingresos Operativos</h3>
        <p class="bolded-result">${{ finalDiagnostic.generalSummary.totalIncome.toLocaleString('es-AR') }}</p>
      </div>

      <div class="card centered-column">
        <h3 class="muted">Fugas Detectadas</h3>
        <p class="bolded-result">${{ finalDiagnostic.generalSummary.totalHiddenLeaks.toLocaleString('es-AR') }}</p>
      </div>

      <div class="card centered-column" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'blue' : 'amber'">
        <h3 class="muted" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'blue' : 'amber'">Neto Real del Período</h3>
        <p class="bolded-result" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'blue' : 'amber'">${{ finalDiagnostic.generalSummary.realNetBalance.toLocaleString('es-AR') }}</p>
      </div>
    </div>
  </section>

  <section v-if="finalDiagnostic">
    <h2>Posibles pérdida</h2>
    <div class="card">
      <table class="table">
        <tr class="header">
          <th>Prioridad</th>
          <th>Tipo</th>
          <th>Descripción</th>
          <th>Monto</th>
        </tr>
        <tr 
          v-for="(alerta, index) in finalDiagnostic.leakAlerts" 
          :key="index"
          :class="{
            'red': alerta.severity === 'CRITICAL',
            'amber': alerta.severity === 'WARNING',
            'border': alerta.severity === 'INFO'
          }"
        >
          <td :class="{
            'red': alerta.severity === 'CRITICAL',
            'amber': alerta.severity === 'WARNING',
            'border': alerta.severity === 'INFO'
          }">{{ alerta.severity }}</td>
          <td>
            <strong>{{ alerta.associatedEntity }} - {{ alerta.title }}</strong>
          </td>
          <td>{{ alerta.contextMessage }}</td>
          <td>
            - ${{ alerta.amountLost.toLocaleString('es-AR') }}
          </td>
        </tr>
      </table>
    </div>
  </section>
</template>