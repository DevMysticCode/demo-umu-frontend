<template>
  <Teleport to="body">
    <div v-if="open" class="fv-overlay" @click.self="close">
      <div class="fv-topbar">
        <span class="fv-name">{{ name || 'Document' }}</span>
        <div class="fv-actions">
          <button class="fv-btn" title="Zoom out" @click="zoomOut">−</button>
          <button class="fv-btn" title="Reset zoom" @click="resetZoom">{{ Math.round(zoom * 100) }}%</button>
          <button class="fv-btn" title="Zoom in" @click="zoomIn">+</button>
          <a class="fv-btn" title="Download" :href="url" :download="name || 'document'" target="_blank" rel="noopener">⭳</a>
          <button class="fv-btn fv-close" title="Close" @click="close">✕</button>
        </div>
      </div>

      <div
        ref="viewport"
        class="fv-viewport"
        @wheel.prevent="onWheel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <div v-if="loading" class="fv-status">Loading...</div>
        <div v-else-if="error" class="fv-status fv-error">{{ error }}</div>
        <div v-else-if="kind === 'other'" class="fv-status">
          This file type can't be previewed in-app.
          <a :href="url" target="_blank" rel="noopener" class="fv-fallback-link">Open in browser</a>
        </div>

        <!-- Images and PDFs stay mounted (hidden via v-show) even while the
             status div above is showing, instead of being gated behind
             v-if="loading" - that gating was a deadlock: the <img>'s own
             @load is what's supposed to clear `loading`, but the <img>
             never mounted in the first place while `loading` was still
             true, so it got stuck on "Loading..." forever for every image
             (client report, 2026-12-11). PDFs happened to avoid this
             because renderPdf() already clears `loading` imperatively in
             script, independent of the template. -->
        <img
          v-if="kind === 'image'"
          v-show="!loading && !error"
          :src="url"
          :alt="name"
          class="fv-image"
          :style="transformStyle"
          draggable="false"
          @load="loading = false"
          @error="onMediaError"
        />

        <!-- PDFs: one <canvas> per page, rendered by pdf.js. The whole
             stack shares the same zoom/pan transform as the image case. -->
        <div v-if="kind === 'pdf'" v-show="!loading && !error" class="fv-pdf-pages" :style="transformStyle">
          <canvas v-for="n in pageCount" :key="n" :ref="(el) => setCanvasRef(el, n)" class="fv-pdf-page" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
// In-app viewer for an uploaded image or PDF — replaces opening the file as
// an external browser link/tab (the user's own complaint: "in the vault and
// everywhere... it views as an external link"). Images get CSS
// transform-based pinch/scroll/drag zoom; PDFs render each page to a canvas
// via pdf.js (loaded lazily so it never bloats the main bundle) and share
// the same zoom/pan transform.
//
// Props: open (v-model-able bool), url (signed file URL), name (filename,
// for the title bar + download), mimeType (optional hint; falls back to
// sniffing the url's extension).
const props = defineProps({
  open: { type: Boolean, default: false },
  url: { type: String, default: '' },
  name: { type: String, default: '' },
  mimeType: { type: String, default: '' },
})
const emit = defineEmits(['update:open'])

const loading = ref(true)
const error = ref('')
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
const viewport = ref(null)
const pageCount = ref(0)
const canvasEls = new Map()

const kind = computed(() => {
  const hint = (props.mimeType || '').toLowerCase()
  const ext = (props.url.split('?')[0].split('.').pop() || '').toLowerCase()
  if (hint.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(ext)) return 'image'
  if (hint === 'application/pdf' || ext === 'pdf') return 'pdf'
  return 'other'
})

const transformStyle = computed(() => ({
  transform: `translate(${panX.value}px, ${panY.value}px) scale(${zoom.value})`,
}))

function close() {
  emit('update:open', false)
}

function zoomIn() { zoom.value = Math.min(zoom.value + 0.25, 5) }
function zoomOut() { zoom.value = Math.max(zoom.value - 0.25, 0.5) }
function resetZoom() { zoom.value = 1; panX.value = 0; panY.value = 0 }

function onWheel(e) {
  const delta = e.deltaY > 0 ? -0.1 : 0.1
  zoom.value = Math.min(5, Math.max(0.5, zoom.value + delta))
}

// Single-pointer drag-to-pan (works for mouse AND touch via Pointer Events —
// no separate touch handlers needed, and it's what the Capacitor webview
// also receives).
let dragging = false
let lastX = 0
let lastY = 0
function onPointerDown(e) {
  dragging = true
  lastX = e.clientX
  lastY = e.clientY
}
function onPointerMove(e) {
  if (!dragging) return
  panX.value += e.clientX - lastX
  panY.value += e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
}
function onPointerUp() {
  dragging = false
}

function onMediaError() {
  loading.value = false
  error.value = "Couldn't load this file. It may have expired — try reopening it."
}

function setCanvasRef(el, pageNum) {
  if (el) canvasEls.set(pageNum, el)
  else canvasEls.delete(pageNum)
}

let renderTask = null
async function renderPdf() {
  loading.value = true
  error.value = ''
  pageCount.value = 0
  canvasEls.clear()
  try {
    const pdfjsLib = await import('pdfjs-dist/build/pdf.mjs')
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url,
    ).toString()

    const doc = await pdfjsLib.getDocument(props.url).promise
    pageCount.value = doc.numPages
    await nextTick()

    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const viewport2 = page.getViewport({ scale: 1.5 })
      const canvas = canvasEls.get(n)
      if (!canvas) continue
      canvas.width = viewport2.width
      canvas.height = viewport2.height
      const ctx = canvas.getContext('2d')
      renderTask = page.render({ canvasContext: ctx, viewport: viewport2 })
      await renderTask.promise
    }
    loading.value = false
  } catch (err) {
    loading.value = false
    error.value = "Couldn't load this PDF. It may have expired — try reopening it."
    console.error('[FileViewer] pdf render failed:', err)
  }
}

watch(
  () => [props.open, props.url],
  ([isOpen, url]) => {
    if (!isOpen || !url) return
    resetZoom()
    if (kind.value === 'pdf') {
      renderPdf()
    } else if (kind.value === 'other') {
      // No file-load wait for an unsupported type - just show the
      // "open in browser" fallback immediately instead of a permanent
      // "Loading..." (same bug class as the image deadlock above).
      loading.value = false
      error.value = ''
    } else {
      loading.value = true
      error.value = ''
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.fv-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(10, 10, 12, 0.92);
  display: flex;
  flex-direction: column;
}
.fv-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  color: #fff;
}
.fv-name {
  font-size: 0.875rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fv-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.fv-btn {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.fv-btn:active { background: rgba(255, 255, 255, 0.24); }
.fv-close { background: rgba(255, 255, 255, 0.18); }
.fv-viewport {
  flex: 1;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: none;
  cursor: grab;
}
.fv-viewport:active { cursor: grabbing; }
.fv-image {
  max-width: 100%;
  max-height: 100%;
  user-select: none;
  transition: transform 0.05s linear;
}
.fv-pdf-pages {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  overflow: visible;
  transition: transform 0.05s linear;
}
.fv-pdf-page {
  max-width: 90vw;
  background: #fff;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
}
.fv-status {
  color: #fff;
  font-size: 0.9375rem;
  text-align: center;
  padding: 24px;
}
.fv-error { color: #ffb4b4; }
.fv-fallback-link {
  display: block;
  margin-top: 12px;
  color: #6fe3dc;
  font-weight: 600;
}
</style>
