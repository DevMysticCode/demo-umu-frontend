<template>
  <Teleport to="body">
    <div v-if="show" class="asm-overlay" @click.self="handleClose">
      <div class="asm-modal" role="dialog" aria-modal="true">
        <button class="asm-close" type="button" @click="handleClose" aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>

        <template v-if="sent">
          <div class="asm-success">
            <div class="asm-icon asm-icon--success">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <circle class="asm-tick-circle" cx="12" cy="12" r="10.5" stroke="#00a19a" stroke-width="1.4" />
                <path class="asm-tick-path" d="M5 13l4 4L19 7" stroke="#00a19a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
            <h2 class="asm-title asm-title--center">Your request has been sent</h2>
            <p class="asm-body asm-body--center">
              Someone from the UMovingU team will contact you soon to help arrange this.
            </p>
            <button class="asm-btn asm-btn--primary" type="button" @click="handleClose">Done</button>
          </div>
        </template>

        <template v-else>
          <h2 class="asm-title">Ask UMovingU to arrange this</h2>
          <p class="asm-body">
            We'll email our team with your property details{{ itemLabel ? ` for ${itemLabel}` : '' }} and
            they'll be in touch to arrange it with you. No payment is taken now.
          </p>

          <label class="asm-label" for="asm-note">Add a note (optional)</label>
          <textarea
            id="asm-note"
            v-model="note"
            class="asm-textarea"
            rows="3"
            placeholder="E.g. a time you're usually home, or anything specific you'd like us to know"
          />

          <p v-if="error" class="asm-error">{{ error }}</p>

          <button class="asm-btn asm-btn--primary" type="button" :disabled="sending" @click="sendRequest">
            {{ sending ? 'Sending…' : 'Send request' }}
          </button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  show: { type: Boolean, default: false },
  passportId: { type: String, default: '' },
  section: { type: String, default: '' }, // 'searches' | 'surveys'
  itemId: { type: String, default: '' },
  itemLabel: { type: String, default: '' },
  propertyAddress: { type: String, default: '' },
  postcode: { type: String, default: '' },
})

const emit = defineEmits(['close'])

const note = ref('')
const sending = ref(false)
const sent = ref(false)
const error = ref('')

watch(
  () => props.show,
  (val) => {
    if (val) {
      note.value = ''
      sent.value = false
      error.value = ''
    }
  },
)

function handleClose() {
  emit('close')
}

async function sendRequest() {
  error.value = ''
  sending.value = true
  try {
    const config = useRuntimeConfig()
    const token = typeof window !== 'undefined' ? getToken() : null
    const profile = await $fetch(`${config.public.apiBase}/profile/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const contactName =
      [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim() || 'Property owner'
    const contactEmail = profile?.email
    const noteText = note.value.trim()

    await $fetch(`${config.public.apiBase}/service-orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        passportId: props.passportId,
        section: props.section,
        itemIds: [props.itemId],
        propertyAddress: props.propertyAddress || 'Address on file',
        postcode: props.postcode || '',
        purpose: props.itemLabel ? `Please arrange: ${props.itemLabel}` : 'Please arrange this for me',
        accessPreferences: noteText || undefined,
        specialIssueDescription: props.itemId === 'special' ? (noteText || 'No further details provided.') : undefined,
        contactName,
        contactEmail,
        contactPhone: profile?.phone || undefined,
        consent: true,
      },
    })
    sent.value = true
  } catch (e) {
    error.value = e?.data?.message || 'Could not send your request. Please try again.'
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
.asm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.asm-modal {
  position: relative;
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 20px;
  padding: 28px 24px 24px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.22);
}

.asm-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #f5f5f5;
  border: none;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.asm-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
}

.asm-icon--success {
  background: rgba(0, 161, 154, 0.1);
  animation: asm-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.asm-tick-circle {
  fill: none;
  opacity: 0;
  animation: asm-ring-in 0.4s ease-out 0.05s both;
}

.asm-tick-path {
  fill: none;
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  animation: asm-tick-draw 0.35s ease-out 0.25s both;
}

.asm-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.asm-success .asm-btn {
  margin-top: 4px;
}

@keyframes asm-pop {
  from { transform: scale(0.4); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes asm-ring-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes asm-tick-draw {
  to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .asm-icon--success,
  .asm-tick-circle,
  .asm-tick-path {
    animation: none;
    opacity: 1;
    stroke-dashoffset: 0;
  }
}

.asm-title {
  font-size: 18px;
  font-weight: 800;
  color: #231d45;
  margin: 0 0 8px;
}

.asm-title--center {
  text-align: center;
}

.asm-body {
  font-size: 14px;
  color: #5a5570;
  line-height: 1.6;
  margin: 0 0 16px;
}

.asm-body--center {
  text-align: center;
}

.asm-label {
  display: block;
  font-size: 12.5px;
  font-weight: 700;
  color: #5a5570;
  margin-bottom: 6px;
}

.asm-textarea {
  width: 100%;
  padding: 12px;
  border: 1.5px solid #ececf2;
  border-radius: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
  box-sizing: border-box;
  color: #2a2540;
  margin-bottom: 16px;
}

.asm-textarea:focus {
  outline: none;
  border-color: #00a19a;
}

.asm-error {
  font-size: 13px;
  font-weight: 600;
  color: #b4231a;
  margin: -8px 0 14px;
}

.asm-btn {
  width: 100%;
  padding: 13px;
  border-radius: 12px;
  border: none;
  font-size: 14.5px;
  font-weight: 700;
  cursor: pointer;
}

.asm-btn--primary {
  background: #00a19a;
  color: #fff;
}

.asm-btn--primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
</style>
