<template>
  <Teleport to="body">
    <div v-if="modelValue" class="tcm-overlay" @click.self="close">
      <div
        ref="cardEl"
        class="tcm-card"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <div :id="titleId" class="tcm-title">Correct the ownership tenure</div>

        <!-- Step 1: pick a value -->
        <template v-if="phase === 'pick'">
          <p class="tcm-sub">
            Pick the tenure that actually applies to this property. We'll show
            you what changes before anything is saved.
          </p>
          <div class="tcm-options">
            <button
              v-for="t in TENURE_OPTIONS"
              :key="t"
              type="button"
              :class="['tcm-opt', { selected: selected === t }]"
              @click="selected = t"
            >
              {{ t }}
            </button>
          </div>
          <div v-if="error" class="tcm-err">{{ error }}</div>
          <button
            type="button"
            class="tcm-primary"
            :disabled="!selected || loading"
            @click="runPreview"
          >
            {{ loading ? 'Checking…' : 'Continue' }}
          </button>
          <button type="button" class="tcm-ghost" @click="close">Cancel</button>
        </template>

        <!-- Step 2: preview impact + confirm -->
        <template v-else-if="phase === 'preview'">
          <p class="tcm-sub">
            Changing this to <strong>{{ selected }}</strong>
            <template v-if="preview?.willAddSection">
              will add a new <strong>Leasehold</strong> section to your
              passport.
            </template>
            <template v-else-if="preview?.willRemoveSection">
              will remove the <strong>Leasehold</strong> section from your
              passport (its data is kept, just hidden — it reappears if you
              change tenure back).
            </template>
            <template v-else>
              won't change which sections appear in your passport.
            </template>
          </p>
          <div v-if="error" class="tcm-err">{{ error }}</div>
          <button
            type="button"
            class="tcm-primary"
            :disabled="loading"
            @click="runConfirm"
          >
            {{ loading ? 'Saving…' : 'Confirm change' }}
          </button>
          <button type="button" class="tcm-ghost" :disabled="loading" @click="phase = 'pick'">
            Back
          </button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, useId } from 'vue'
import { TENURE_OPTIONS } from '~/utils/tenureOptions'
import { usePassportApi } from '~/composables/usePassportApi'

// Correction flow for the Ownership Profile's locked tenure CHIPS
// question. Two-step (pick → preview/confirm) so the seller always sees
// whether a Leasehold section is about to appear or disappear before the
// change is applied — see ChipsQuestion.vue's "Correct it" link and the
// backend's POST :questionId/tenure-correction/preview|confirm.
const props = defineProps<{
  modelValue: boolean
  questionId: string
  currentValue?: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (
    e: 'confirmed',
    result: { success: boolean; sectionAdded: boolean; sectionRemoved: boolean },
  ): void
}>()

const titleId = `tcm-title-${useId()}`
const cardEl = ref<HTMLElement | null>(null)
let triggerEl: HTMLElement | null = null

const phase = ref<'pick' | 'preview'>('pick')
const selected = ref<string>('')
const preview = ref<{ willAddSection: boolean; willRemoveSection: boolean } | null>(null)
const loading = ref(false)
const error = ref('')

function friendlyError(e: any, fallback: string): string {
  return e?.data?.message || fallback
}

async function runPreview() {
  if (!selected.value) return
  loading.value = true
  error.value = ''
  try {
    const { previewTenureCorrection } = usePassportApi()
    preview.value = await previewTenureCorrection(props.questionId, selected.value)
    phase.value = 'preview'
  } catch (e: any) {
    error.value = friendlyError(e, 'Could not preview this change. Please try again.')
  } finally {
    loading.value = false
  }
}

async function runConfirm() {
  loading.value = true
  error.value = ''
  try {
    const { confirmTenureCorrection } = usePassportApi()
    const result = await confirmTenureCorrection(props.questionId, selected.value)
    emit('confirmed', result)
    close()
  } catch (e: any) {
    error.value = friendlyError(e, 'Could not save this change. Please try again.')
  } finally {
    loading.value = false
  }
}

function focusables() {
  if (!cardEl.value) return []
  return Array.from(
    cardEl.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    close()
    return
  }
  if (e.key !== 'Tab') return
  const items = focusables()
  if (!items.length) {
    e.preventDefault()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (typeof document === 'undefined') return
    if (isOpen) {
      // Reset to a clean first step every time it's reopened, pre-selecting
      // the current value (if we know it) as a starting point.
      phase.value = 'pick'
      preview.value = null
      error.value = ''
      selected.value = props.currentValue || ''
      triggerEl = document.activeElement as HTMLElement
      nextTick(() => {
        const items = focusables()
        ;(items[0] || cardEl.value)?.focus()
      })
    } else if (triggerEl && typeof triggerEl.focus === 'function') {
      triggerEl.focus()
      triggerEl = null
    }
  },
)

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.tcm-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: 20px;
}
.tcm-card {
  width: 100%;
  max-width: 26rem;
  background: #fff;
  border-radius: 18px;
  padding: 24px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
  max-height: 85vh;
  overflow-y: auto;
}
.tcm-card:focus-visible {
  outline: 2px solid #00726c;
  outline-offset: -2px;
}
.tcm-title {
  font-size: 1.0625rem;
  font-weight: 800;
  color: #231d45;
  margin-bottom: 8px;
}
.tcm-sub {
  font-size: 0.875rem;
  color: #475569;
  line-height: 1.55;
  margin-bottom: 16px;
}
.tcm-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.tcm-opt {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1.5px solid #e2e8f0;
  background: #fff;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #231d45;
  cursor: pointer;
}
.tcm-opt.selected {
  background: #00a19a;
  color: #fff;
  border-color: #00a19a;
}
.tcm-err {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.8125rem;
  margin-bottom: 12px;
}
.tcm-primary {
  width: 100%;
  border: none;
  padding: 14px;
  border-radius: 12px;
  background: #00a19a;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 800;
  cursor: pointer;
  font-family: inherit;
  margin-bottom: 8px;
}
.tcm-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.tcm-ghost {
  width: 100%;
  border: none;
  padding: 12px;
  border-radius: 12px;
  background: transparent;
  color: #64748b;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
}
</style>
