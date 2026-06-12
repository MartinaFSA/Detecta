<script setup>
import { ref } from 'vue'

const emit = defineEmits(['files-dropped'])
const isDragActive = ref(false)

function setActive() {
    isDragActive.value = true
}

function setInactive() {
    isDragActive.value = false
}

function handleDrop(event) {
    setInactive()
    const files = event.dataTransfer?.files
    if (files && files.length > 0) {
        emit('files-dropped', [...files])
    }
}
</script>

<template>
    <section id="analyze" class="card">
        <div class="dropzone center" :class="{ 'active': isDragActive }" @dragenter.prevent="setActive"
            @dragover.prevent="setActive" @dragleave.prevent="setInactive" @drop.prevent="handleDrop">
            <slot>
                <div>
                    <img src="../assets/icons/file.svg" alt="File icon" />
                    <h2>Arrastra tus resúmenes bancarios</h2>
                    <p>o haz clic para seleccionar archivos desde tu dispositivo.</p>
                </div>

                <small>Formatos permitidos: PDF, XLSX, CSV</small>

                <svg class="dropzone__svg" aria-hidden="true" focusable="false">
                    <defs>
                        <mask id="dz-mask" maskUnits="objectBoundingBox">
                            <rect class="dz-mask-rect" x="0" y="0" width="100%" height="100%" fill="#fff"></rect>
                        </mask>
                    </defs>
                    <rect class="dz-stroke" x="0" y="0" width="100%" height="100%" mask="url(#dz-mask)"></rect>
                </svg>
            </slot>
        </div>
    </section>
</template>