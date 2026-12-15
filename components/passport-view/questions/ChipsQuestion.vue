<template>
  <div class="chips-question">
    <template v-if="!hideQuestionDisplay">
      <p v-if="titleText" class="question-title">
        {{ titleText }}
        <span v-if="showQuestionCursor" class="typing-cursor">|</span>
      </p>
      <p v-if="descriptionText" class="question-description">
        {{ descriptionText }}
        <span v-if="showDescriptionCursor" class="typing-cursor">|</span>
      </p>
    </template>

    <div class="chips-wrap">
      <button
        v-for="opt in question.options"
        :key="opt.value"
        :class="['chip', { selected: isSelected(opt.value), locked: locked }]"
        :disabled="locked"
        @click="toggle(opt.value)"
        type="button"
      >
        {{ opt.label }}
      </button>
    </div>

    <!-- Prefill/lock disclaimer — shown for any locked CHIPS answer
         (auto-fill provenance from Land Registry / OS Places / EPC /
         self-declare / an owner's own correction). The "Correct it" entry
         point only appears when the parent explicitly allows it
         (currently: the Ownership Profile tenure question only). -->
    <div v-if="locked" class="chips-lock-note">
      <span class="chips-lock-ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 018 0v4" />
        </svg>
      </span>
      <span class="chips-lock-text">{{ disclaimerText }}</span>
      <button
        v-if="allowCorrection"
        type="button"
        class="chips-lock-correct"
        @click="emit('correct')"
      >
        This isn't right? Correct it
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  question: { type: Object, required: true },
  answer: { type: Array, default: () => [] },
  displayedQuestion: { type: String, default: '' },
  showQuestionCursor: { type: Boolean, default: false },
  displayedDescription: { type: String, default: '' },
  showDescriptionCursor: { type: Boolean, default: false },
  hideQuestionDisplay: { type: Boolean, default: false },
  // Auto-fill provenance (tenure/property-type/etc.) — see
  // task.service.ts's transformedQuestions. locked disables the chips and
  // shows a disclaimer; allowCorrection additionally shows the "Correct
  // it" link (only wired up for the Ownership Profile tenure question
  // today — see TenureCorrectionModal usage in the tasks page).
  locked: { type: Boolean, default: false },
  prefillSource: { type: String, default: null },
  prefillSourceDate: { type: String, default: null },
  allowCorrection: { type: Boolean, default: false },
})
const emit = defineEmits(['update', 'correct'])

const PREFILL_SOURCE_LABELS = {
  LAND_REGISTRY_PPD: 'From HM Land Registry',
  OS_PLACES: 'From Ordnance Survey',
  EPC_REGISTER: 'From the EPC register',
  SELF_DECLARE: 'You told us this on claim',
  OWNER_CORRECTED: 'You corrected this',
}

const disclaimerText = computed(() => {
  const label = PREFILL_SOURCE_LABELS[props.prefillSource] || 'Pre-filled for you'
  if (!props.prefillSourceDate) return label
  try {
    const d = new Date(props.prefillSourceDate)
    const formatted = d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    return `${label} · resolved ${formatted}`
  } catch {
    return label
  }
})

const titleText = computed(
  () =>
    props.displayedQuestion ||
    props.question.title ||
    props.question.question ||
    '',
)

const descriptionText = computed(
  () => props.displayedDescription || props.question.description || '',
)

// A locked/prefilled tenure answer is seeded server-side as a plain
// answerText string (e.g. 'freehold'), not the array shape a normal
// chips toggle sends/saves — handle both so the prefilled chip actually
// renders as selected instead of silently showing nothing chosen.
const isSelected = (value) => {
  if (Array.isArray(props.answer)) return props.answer.includes(value)
  if (typeof props.answer === 'string') return props.answer === value
  return false
}

const toggle = (value) => {
  if (props.locked) return
  if (props.question.singleSelect) {
    const already = Array.isArray(props.answer) && props.answer.includes(value)
    emit('update', already ? [] : [value])
    return
  }
  const arr = Array.isArray(props.answer) ? [...props.answer] : []
  const idx = arr.indexOf(value)
  if (idx > -1) arr.splice(idx, 1)
  else arr.push(value)
  emit('update', arr)
}
</script>

<style scoped>
.chips-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid #00a19a1a;
  background: #00a19a1a;
  font-size: 0.8125rem;
  cursor: pointer;
  color: #00726c;
}

.chip.selected {
  background: #00a19a;
  color: white;
  border-color: #00a19a;
}
.chip.locked {
  cursor: default;
  opacity: 0.55;
}
.chip.locked.selected {
  opacity: 1;
}
.chip:disabled {
  cursor: default;
}

.chips-lock-note {
  margin-top: 10px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 10px 12px;
  background: #f1f9f4;
  border: 1px solid #cff4f2;
  border-radius: 10px;
}
.chips-lock-ic {
  width: 16px;
  height: 16px;
  color: #00726c;
  flex-shrink: 0;
  display: inline-flex;
}
.chips-lock-ic svg {
  width: 100%;
  height: 100%;
}
.chips-lock-text {
  font-size: 0.75rem;
  color: #475569;
  flex: 1;
  min-width: 160px;
}
.chips-lock-correct {
  background: none;
  border: none;
  padding: 0;
  color: #00726c;
  font-size: 0.75rem;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}
.question-title {
  font-size: 0.9375rem;
  font-weight: 500;
  color: #3c3c43;
  margin: 0 0 8px 0;
  letter-spacing: -0.23px;
  line-height: 1.5;
}

.question-description {
  font-size: 0.875rem;
  color: #3c3c4399;
  margin: 0 0 12px 0;
  line-height: 1.4;
}
</style>


