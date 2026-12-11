<template>
  <div class="upload-section">
    <h3 class="section-title">Upload/ Scan Any Supporting Document(s)</h3>

    <div class="upload-container">
      <p v-if="question.uploadInstruction" class="instruction-text">
        {{ question.uploadInstruction }}
      </p>

      <div class="upload-options">
        <button class="upload-btn" :disabled="uploading" @click="triggerFileUpload">
          <span class="upload-icon"><OPIcon name="upload" class="w-[20px] h-[20px]" /></span>
          <span>{{ uploading ? 'Uploading...' : 'Upload from Files' }}</span>
        </button>
        <button class="upload-btn camera" :disabled="uploading" @click="showScanner = true">
          <span class="upload-icon"><OPIcon name="scan" class="w-[20px] h-[20px]" /></span>
          <span>Scan Using Camera</span>
        </button>
      </div>

      <input ref="fileInput" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf,application/pdf" @change="handleFileSelect" style="display: none" />

      <CameraScanModal :open="showScanner" @close="showScanner = false" @capture="onCameraCapture" />

      <p v-if="uploadError" class="upload-error">{{ uploadError }}</p>

      <div v-if="uploadedFiles.length > 0" class="uploaded-files">
        <h4 class="files-title">Uploaded Files ({{ uploadedFiles.length }})</h4>
        <div v-for="(file, index) in uploadedFiles" :key="index" class="file-item">
          <span class="file-icon">📄</span>
          <button v-if="file.url" type="button" class="file-meta file-meta-btn" @click="viewFile(file)">
            <span class="file-name">{{ file.name }}</span>
            <span class="file-ready">✓ Ready - tap to view</span>
          </button>
          <div v-else class="file-meta">
            <span class="file-name">{{ file.name }}</span>
          </div>
          <button class="remove-btn" @click="removeFile(index)">✕</button>
        </div>
      </div>
    </div>
    <FileViewer v-model:open="viewerOpen" :url="viewerFile?.url" :name="viewerFile?.name" :mime-type="viewerFile?.type" />
  </div>
</template>

<script setup>
import OPIcon from '~/components/ui/OPIcon.vue'
import CameraScanModal from '~/components/ui/CameraScanModal.vue'
// Explicit import - see pages/vault/[passportId]/index.vue's matching comment.
import FileViewer from '~/components/ui/FileViewer.vue'

const props = defineProps({
  question: { type: Object, required: true },
  answer: { type: Array, default: () => [] },
})

const emit = defineEmits(['update'])

const config = useRuntimeConfig()
const fileInput = ref(null)
const uploading = ref(false)
const uploadError = ref('')
const showScanner = ref(false)

const uploadedFiles = computed(() => props.answer || [])

const triggerFileUpload = () => {
  fileInput.value?.click()
}

// Mirrors the backend's DOCUMENT_MIME_TYPES allow-list (src/common/storage.ts)
// and its 20MB passport-docs bucket limit — checked client-side so a wrong
// pick fails instantly with a clear reason, instead of silently round-
// tripping to the server first.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
const MAX_FILE_MB = 20

const handleFileSelect = async (event) => {
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (!files.length) return

  uploading.value = true
  uploadError.value = ''

  const questionId = props.question?.id
  const token = typeof window !== 'undefined' ? getToken() : null
  const results = []
  const errors = []

  for (const file of files) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      errors.push(`${file.name}: unsupported file type. Accepted formats: PDF, JPG, PNG, WEBP, HEIC, HEIF.`)
      continue
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      errors.push(`${file.name}: too large (max ${MAX_FILE_MB}MB).`)
      continue
    }
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await $fetch(`${config.public.apiBase}/questions/${questionId}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      results.push({ name: res.name || file.name, url: res.url, size: file.size, type: file.type })
    } catch (err) {
      // Previously this silently pushed a fake "uploaded" entry with no
      // url on any failure (wrong type, too large, network error) — the
      // file looked accepted in the list but had nothing behind it. Now
      // the failure is surfaced and the file is NOT added.
      errors.push(`${file.name}: ${err?.data?.message || 'upload failed, please try again.'}`)
    }
  }

  uploading.value = false
  if (errors.length) uploadError.value = errors.join(' ')
  if (results.length) emit('update', [...uploadedFiles.value, ...results])
}

const removeFile = (index) => {
  const updated = uploadedFiles.value.filter((_, i) => i !== index)
  emit('update', updated)
}

const viewerOpen = ref(false)
const viewerFile = ref(null)
const viewFile = (file) => {
  viewerFile.value = file
  viewerOpen.value = true
}

// Camera scan → funnel through the same upload flow. The captured File
// arrives as a real File object with type image/jpeg, so the backend
// treats it identically to a filesystem pick.
const onCameraCapture = async (file) => {
  await handleFileSelect({ target: { files: [file], value: '' } })
}
</script>

<style scoped>
.upload-section { display: flex; flex-direction: column; gap: 16px; }
.section-title { font-size: 1rem; font-weight: 700; color: #00726c; margin: 0; }
.upload-container { background: white; border: 2px solid #e0e0e0; border-radius: 12px; padding: 16px; }
.instruction-text { font-size: 0.875rem; color: #1a1a1a; margin: 0 0 16px; font-weight: 500; line-height: 1.5; }
.upload-options { display: flex; flex-direction: row; align-items: center; gap: 16px; }
.upload-btn {
  width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px;
  padding: 24px 16px; border: 2px solid #e0e0e0; border-radius: 12px; background: white;
  cursor: pointer; transition: all 0.2s; font-size: 0.8125rem; font-weight: 600; color: #1a1a1a;
}
.upload-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.upload-btn:active:not(:disabled) { transform: scale(0.98); border-color: #00a19a; background: #f0fffe; }
.upload-icon { font-size: 2rem; }
.upload-error { font-size: 0.8125rem; color: #e53e3e; margin: 8px 0 0; }
.uploaded-files { display: flex; flex-direction: column; gap: 8px; padding: 16px; background: #f9f9f9; border-radius: 12px; margin-top: 16px; }
.files-title { font-size: 0.875rem; font-weight: 700; margin: 0 0 12px; color: #1a1a1a; }
.file-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: white; border-radius: 8px; }
.file-icon { font-size: 1rem; flex-shrink: 0; }
.file-meta { flex: 1; min-width: 0; }
.file-meta-btn { background: none; border: none; padding: 0; text-align: left; display: block; cursor: pointer; }
.file-name { font-size: 0.8125rem; color: #666; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file-ready { font-size: 0.6875rem; color: #00726c; font-weight: 600; }
.remove-btn { background: none; border: none; color: #999; font-size: 1rem; cursor: pointer; padding: 4px 8px; flex-shrink: 0; }
</style>
