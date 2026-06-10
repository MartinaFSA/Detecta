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
const finalDiagnostic = ref(null)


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
    ⚠️ Error: {{ errorMsg }}
  </div>

  <section v-if="finalDiagnostic" class="max-w-4xl mx-auto mt-10 p-6 bg-white border border-gray-200 rounded-xl shadow-sm">
    <h2 class="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
      📊 Diagnóstico Financiero de Fugas Silenciosas
    </h2>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div class="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
        <p class="text-sm text-emerald-700 font-medium uppercase">Ingresos Operativos</p>
        <p class="text-2xl font-bold text-emerald-900">${{ finalDiagnostic.generalSummary.totalIncome.toLocaleString('es-AR') }}</p>
      </div>

      <div class="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p class="text-sm text-red-700 font-medium uppercase">Fugas Ocultas Detectadas</p>
        <p class="text-2xl font-bold text-red-900">${{ finalDiagnostic.generalSummary.totalHiddenLeaks.toLocaleString('es-AR') }}</p>
      </div>

      <div class="p-4 border rounded-lg" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'">
        <p class="text-sm font-medium uppercase" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'text-blue-700' : 'text-amber-700'">Neto Real del Período</p>
        <p class="text-2xl font-bold" :class="finalDiagnostic.generalSummary.realNetBalance >= 0 ? 'text-blue-900' : 'text-amber-900'">${{ finalDiagnostic.generalSummary.realNetBalance.toLocaleString('es-AR') }}</p>
      </div>
    </div>

    <h3 class="text-lg font-semibold text-gray-700 mb-4">🚨 Alertas Analíticas de Pérdida</h3>
    <div class="space-y-4">
      <div 
        v-for="(alerta, index) in finalDiagnostic.leakAlerts" 
        :key="index"
        class="p-4 rounded-lg border flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        :class="{
          'bg-rose-50 border-rose-200 text-rose-900': alerta.severity === 'CRITICAL',
          'bg-amber-50 border-amber-200 text-amber-900': alerta.severity === 'WARNING',
          'bg-slate-50 border-slate-200 text-slate-900': alerta.severity === 'INFO'
        }"
      >
        <div class="max-w-2xl">
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2 py-0.5 text-xs font-bold uppercase rounded" :class="{
              'bg-rose-200 text-rose-800': alerta.severity === 'CRITICAL',
              'bg-amber-200 text-amber-800': alerta.severity === 'WARNING',
              'bg-slate-200 text-slate-800': alerta.severity === 'INFO'
            }">{{ alerta.severity }}</span>
            <strong class="text-sm font-semibold">{{ alerta.associatedEntity }} - {{ alerta.title }}</strong>
          </div>
          <p class="text-sm opacity-90">{{ alerta.contextMessage }}</p>
        </div>
        <div class="text-right whitespace-nowrap font-bold text-lg">
          - ${{ alerta.amountLost.toLocaleString('es-AR') }}
        </div>
      </div>
    </div>
  </section>
</template>