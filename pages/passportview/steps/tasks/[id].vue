<template>
  <div v-if="!showSectionComplete" class="mobile-container task-page bg-umu-gradient">
    <AppHeader :showBack="true" :backTo="backToStepsUrl" />

    <div class="task-content">
      <!-- ── Hero (matches prototype: teal-pale gradient + ring meta) ─── -->
      <section class="qhero">
        <div class="qhero-illustration" aria-hidden="true">
          <OPIcon
            v-if="currentStep?.icon"
            :name="currentStep.icon"
            class="w-[120px] h-[120px]"
          />
        </div>
        <h1 class="qhero-title">{{ currentStep?.title || '' }}</h1>
        <p class="qhero-sub">{{ currentTask?.title || '' }}</p>
        <div class="qhero-meta" data-tour="q-progress">
          <div class="qring" :style="{ '--p': taskProgress }">
            <span>{{ taskAnsweredCount }}/{{ totalQuestions }}</span>
          </div>
          <div class="qmeta-text">
            <small>Task Progress</small>
            <strong>
              {{ remainingQuestions }}
              {{ remainingQuestions === 1 ? 'question' : 'questions' }}
              remaining
              <em>· ~{{ estimatedMinutesLeft }} min left</em>
            </strong>
          </div>
          <button
            class="q-tour-btn"
            type="button"
            aria-label="How this works"
            @click="questionTourRef?.start?.()"
          >
            ?
          </button>
        </div>
      </section>

      <div class="action-buttons" data-tour="q-help-video">
        <button class="qpill ghost" @click="openHelp">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          Help
        </button>
      </div>

      <div data-tour="q-points">
        <QuestionPointsCard
          ref="pointsCardEl"
          :balance="runningBalance"
          :question-points="currentQuestion?.points || 0"
          :question-number="currentQuestionIndex + 1"
          :total-questions="totalQuestions"
          :saved="justSaved"
          :saved-points="lastSavedPoints"
          :balance-before="balanceBeforeSave"
        />
      </div>

      <!-- Property photos upload — only for "What we love about our home?" task -->
      <div
        v-if="currentTask?.key === 'give_your_home_a_story'"
        class="property-photos-section"
      >
        <h3 class="property-photos-title">Property Photos</h3>
        <p class="property-photos-sub">
          Upload photos of your property (outside, rooms, garden), or a PDF such as a
          floor plan or brochure. Photos will appear in your listing and buyer passport.
        </p>
        <p class="property-photos-hint">{{ UPLOAD_HINT_IMAGES_AND_PDF }}</p>

        <div v-if="propertyImages.length > 0" class="property-photos-grid">
          <div
            v-for="(img, index) in propertyImages"
            :key="img"
            class="property-photo-item"
          >
            <a
              v-if="isPropertyFileTile(img)"
              :href="img"
              target="_blank"
              rel="noopener"
              class="property-file-tile"
              :title="`Open ${uploadFileName(img)}`"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="property-file-icon">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span class="property-file-kind">{{ isPdfUpload(img) ? 'PDF' : 'File' }}</span>
              <span class="property-file-name">{{ uploadFileName(img) }}</span>
              <span class="property-file-open">Open ↗</span>
            </a>
            <img
              v-else
              :src="img"
              :alt="`Photo ${index + 1}`"
              class="property-photo-thumb"
              @error="onPropertyPhotoError(img)"
            />
            <button
              class="property-photo-delete"
              @click="removePropertyImage(index)"
              title="Remove photo"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <line
                  x1="18"
                  y1="6"
                  x2="6"
                  y2="18"
                  stroke="white"
                  stroke-width="2.5"
                  stroke-linecap="round"
                />
                <line
                  x1="6"
                  y1="6"
                  x2="18"
                  y2="18"
                  stroke="white"
                  stroke-width="2.5"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <div class="property-photos-actions">
          <label class="add-photos-btn" :class="{ disabled: uploadingImages }" for="a11y-field-id-43">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
              />
            </svg>
            {{ uploadingImages ? 'Uploading...' : 'Add Photos or PDF' }}
            <input
              type="file"
              :accept="UPLOAD_ACCEPT_IMAGES_AND_PDF"
              multiple
              class="hidden-file-input"
              :disabled="uploadingImages"
              @change="handlePropertyImageUpload"
             id="a11y-field-id-43"/>
          </label>
        </div>
        <ul v-if="propertyUploadErrors.length" class="property-photos-errors" role="alert">
          <li v-for="(msg, i) in propertyUploadErrors" :key="i">{{ msg }}</li>
        </ul>
      </div>

      <!-- The section's Notes task isn't a real, counted question (see
           numberedQuestions) - it has its own full-screen drawer with its
           own open/close affordance, so the "Question N of M"
           header/progress chrome above it is redundant and, worse, used to
           show the wrong "Question 1" it was explicitly excluded from
           (client bug report, 2026-10-08). -->
      <template v-if="currentQuestionType !== 'note'">
      <div class="qheader" data-tour="q-nav">
        <div>
          <h2 class="qheader-h2">Question {{ questionNumber }}</h2>
          <div class="qheader-sub">
            {{ questionNumber }} of {{ numberedTotal }} in this
            section
          </div>
        </div>
        <div class="qnav">
          <button
            v-if="currentQuestionIndex !== 0"
            class="qnav-btn ghost-muted"
            :disabled="currentQuestionIndex === 0"
            @click="goToPreviousQuestion"
          >
            Previous
          </button>
          <button
            v-if="currentQuestionIndex < totalQuestions - 1"
            class="qnav-btn"
            @click="skipQuestion"
          >
            Skip
          </button>
        </div>
      </div>

      <!-- Segmented progress (one chip per question) -->
      <div v-if="totalQuestions > 0" class="qsegments" aria-hidden="true">
        <span
          v-for="i in numberedTotal"
          :key="i"
          class="qseg"
          :class="{
            done: i < questionNumber,
            current: i === questionNumber,
          }"
        />
      </div>
      </template>

      <!-- "What is this?" tip — kept on aqua per request.
           Suppressed for question types whose own component already
           renders an inner "What is this?" section, otherwise the
           same help text appears twice (tester feedback in Fixtures
           & Fittings: outer tip + card's own tip = duplicate).
           These types render their own inner tip today:
             multipart / repeatable_item / radio / checkbox / date /
             note / scale / boundary_responsibility / text_upload
           The remaining types (text / address / chips /
           multitextinput / multifieldform / collaborators) don't
           render inner help, so the outer tip is the only one and
           still fires. -->
      <div v-if="tipBody && !typeHasInnerTip" class="qtip">
        <div class="qtip-ic">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M9 18h6" />
            <path d="M10 22h4" />
            <path
              d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v1.3h6v-1.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"
            />
          </svg>
        </div>
        <div class="qtip-body">
          <strong>What is this?</strong>
          <p>{{ tipBody }}</p>
          <button
            v-if="serviceOrderItemId"
            type="button"
            class="qtip-order-btn"
            @click="navigateToServiceOrderForTask"
          >
            Ask UMovingU to arrange this instead
          </button>
        </div>
      </div>
      <div class="question-section">
        <div v-if="currentQuestion" class="question-content">
          <div
            v-if="showOptions"
            class="answer-section answer-section--visible"
          >
            <div
              v-if="
                currentQuestionType !== 'multipart' ||
                currentQuestion?.repeatable
              "
              class="question-card"
            >
              <component
                :key="currentQuestion?.id"
                :is="getQuestionComponent"
                :question="currentQuestion"
                :answer="currentQuestion.answer"
                :display="
                  currentQuestion.display || currentQuestion.type?.toLowerCase()
                "
                :passport-id="route.query.propertyId || ''"
                :property-facts="propertyFacts"
                :displayed-question="displayedQuestion"
                :show-question-cursor="showQuestionCursor"
                :displayed-description="displayedDescription"
                :show-description-cursor="showDescriptionCursor"
                :displayed-help="displayedHelp"
                :show-help-cursor="showHelpCursor"
                :show-order-cta="!!serviceOrderItemId"
                v-bind="questionExtraProps"
                @update="updateAnswer"
                @part-ready-to-advance="onPartReadyToAdvance"
                @order-cta="navigateToServiceOrderForTask"
                @correct="openTenureCorrection"
              />
            </div>
            <component
              v-else
              :key="currentQuestion?.id"
              :is="getQuestionComponent"
              :question="currentQuestion"
              :answer="currentQuestion.answer"
              :display="
                currentQuestion.display || currentQuestion.type?.toLowerCase()
              "
              :passport-id="route.query.propertyId || ''"
              :property-facts="propertyFacts"
              :displayed-question="displayedQuestion"
              :show-question-cursor="showQuestionCursor"
              :displayed-description="displayedDescription"
              :show-description-cursor="showDescriptionCursor"
              :displayed-help="displayedHelp"
              :show-help-cursor="showHelpCursor"
              :show-order-cta="!!serviceOrderItemId"
              v-bind="questionExtraProps"
              @update="updateAnswer"
              @part-ready-to-advance="onPartReadyToAdvance"
              @order-cta="navigateToServiceOrderForTask"
              @correct="openTenureCorrection"
            />

            <div v-if="hasAdditionalInfo" class="question-card">
              <TextUploadQuestion
                :question="{
                  description:
                    'Please provide additional supporting information',
                  uploadInstruction: currentQuestion.uploadInstruction,
                  instructionText: currentQuestion.instructionText,
                  placeholder: currentQuestion.placeholder,
                }"
                :answer="additionalInfoAnswer"
                :display="additionalInfoDisplay"
                @update="updateAdditionalInfo"
              />
            </div>

            <!-- Resolution pathway (client handoff, 2026-09-29): opened
                 inline below the question when the just-saved answer
                 matched a known trigger. Most questions aren't mapped to
                 pathway content yet, so this stays empty for now. -->
            <PathwayStepCard
              v-if="activePathway && activePathway.journey.status === 'IN_PROGRESS'"
              :key="`${activePathway.journey.id}:${activePathway.journey.currentStepId}`"
              :passport-id="String(route.query.propertyId || '')"
              :pathway="activePathway.pathway"
              :current-step-id="activePathway.journey.currentStepId"
              :step-answers-count="activePathway.journey.stepAnswers.length"
              :busy="pathwayActionBusy"
              @answer="onPathwayAnswer"
              @defer="onPathwayDefer"
            />
            <PathwayOutcomeCard
              v-else-if="activePathway"
              :pathway="activePathway.pathway"
              :status="activePathway.journey.status"
              :severity="activePathway.journey.severity"
              @continue="onPathwayContinue"
            />
            <QuestionGuidancePanel
              v-else-if="activeGuidance"
              :panel="activeGuidance.panel"
              :draft="activeGuidance.status === 'draft'"
              @continue="onGuidanceContinue"
            />
          </div>
        </div>
      </div>
      <button
        v-if="currentQuestion?.type?.toLowerCase() !== 'radio' && !activePathway && !activeGuidance"
        class="submit-btn"
        data-tour="q-save"
        @click="saveAnswer"
        :disabled="!isAnswerValid"
      >
        Save and go to next question
      </button>
    </div>

    <OnboardingTour
      ref="questionTourRef"
      :steps="questionTourSteps"
      storage-key="umu_tour_question_v1"
    />
  </div>

  <div v-if="showSectionComplete">
    <SectionCompleteCelebration
      v-model="showSectionComplete"
      :section-bonus-points="sectionBonusPoints"
      :total-points-before="totalPointsBefore"
      :total-points-after="totalPointsAfter"
      @continue="handleContinue"
    />
  </div>

  <HelpDrawer
    :show="showHelp"
    :content="activeHelpContent"
    mode="seller"
    @close="showHelp = false"
  />

  <TenureCorrectionModal
    v-model="showTenureCorrection"
    :question-id="currentQuestion?.id || ''"
    :current-value="tenureCorrectionCurrentValue"
    @confirmed="onTenureCorrectionConfirmed"
  />

  <ArrangeServiceModal
    :show="showArrangeServiceModal"
    :passport-id="String(route.query.propertyId || '')"
    :section="currentStep?.key || ''"
    :item-id="serviceOrderItemId || ''"
    :item-label="serviceOrderItemId ? SERVICE_ORDER_ITEM_LABELS[serviceOrderItemId] : ''"
    :property-address="propertyFacts?.addressLine1 || ''"
    :postcode="propertyFacts?.postcode || ''"
    @close="showArrangeServiceModal = false"
  />

</template>

<script setup>
import ArrangeServiceModal from '~/components/passport-view/ArrangeServiceModal.vue'
import { usePassportRuntime } from '~/composables/usePassportRuntime'
import { normalizeUploadUrl, normalizeUploadUrls } from '~/utils/normalizeUploadUrl'
import {
  UPLOAD_ACCEPT_IMAGES_AND_PDF,
  UPLOAD_HINT_IMAGES_AND_PDF,
  UPLOAD_MAX_MB,
  validateUploadFile,
  withInferredType,
  isPdfUpload,
  uploadFileName,
} from '~/utils/uploadRules'
import QuestionPointsCard from '~/components/passport-view/QuestionPointsCard.vue'
import SectionCompleteCelebration from '~/components/passport-view/SectionCompleteCelebration.vue'
import RadioQuestion from '~/components/passport-view/questions/RadioQuestion.vue'
import TextUploadQuestion from '~/components/passport-view/questions/TextUploadQuestion.vue'
import CheckboxQuestion from '~/components/passport-view/questions/CheckboxQuestion.vue'
import ChipsQuestion from '~/components/passport-view/questions/ChipsQuestion.vue'
import NoteQuestion from '~/components/passport-view/questions/NoteQuestion.vue'
import DateQuestion from '~/components/passport-view/questions/DateQuestion.vue'
import ScaleQuestion from '~/components/passport-view/questions/ScaleQuestion.vue'
import MultipartQuestion from '~/components/passport-view/questions/MultipartQuestion.vue'
import RepeatableItemQuestion from '~/components/passport-view/questions/RepeatableItemQuestion.vue'
import MultiTextInputQuestion from '@/components/passport-view/questions/MultiTextInputQuestion.vue'
import MultiFieldFormQuestion from '@/components/passport-view/questions/MultiFieldFormQuestion.vue'
import BoundaryResponsibilityQuestion from '~/components/passport-view/questions/BoundaryResponsibilityQuestion.vue'
import AppHeader from '@/components/core/AppHeader.vue'
import HeroSection from '@/components/HeroSection.vue'
import OPIcon from '~/components/ui/OPIcon.vue'
import OnboardingTour from '~/components/ui/OnboardingTour.vue'
import HelpDrawer from '~/components/passport-view/HelpDrawer.vue'
import PathwayStepCard from '~/components/passport-view/PathwayStepCard.vue'
import PathwayOutcomeCard from '~/components/passport-view/PathwayOutcomeCard.vue'
import QuestionGuidancePanel from '~/components/passport-view/QuestionGuidancePanel.vue'
import { usePathways } from '~/composables/usePathways'
import TenureCorrectionModal from '~/components/ui/TenureCorrectionModal.vue'

const route = useRoute()
const router = useRouter()

const { checkForCelebrations, waitForCelebrations } = usePassportAchievement()

const {
  currentStep,
  currentTask,
  currentQuestions,
  currentQuestionIndex,
  currentQuestion,
  setCurrentStep,
  setCurrentTask,
  loadPassport,
  loadQuestions,
  loadSectionQuestions,
  goToQuestion,
  saveAnswer: apiSaveAnswer,
  completeTask,
  moveToNextQuestion,
  moveToPreviousQuestion,
} = usePassportRuntime()

const showSectionComplete = ref(false)
const sectionBonusPoints = ref(0)
const totalPointsBefore = ref(0)
const totalPointsAfter = ref(0)
const isSaving = ref(false)

// Resolution pathway opened by the last-saved answer, if any (client
// handoff, 2026-09-29). null for the overwhelming majority of questions,
// which aren't mapped to pathway content yet — see usePathways.ts.
const { getGuidanceAndPathway, advanceJourney, deferJourney } = usePathways()
const activePathway = ref(null) // { pathway, journey } | null
// The inline "you answered X" panel (client handoff, 2 Oct 2026) - only
// shown when it's actually worth pausing for: a flagged concern (yellow),
// or routine copy that still has real actions/evidence to act on. A plain
// "noted, nothing to do" confirmation auto-advances exactly like before,
// per the handoff's own instruction not to interrupt the flow for those.
const activeGuidance = ref(null) // AnswerGuidance | null
let pendingFinishAfterSaveQuestionId = null

function isGuidanceWorthShowing(guidance) {
  const panel = guidance?.panel
  if (!panel) return false
  return panel.style === 'yellow' || !!panel.owner_actions?.length || !!panel.possible_outcomes?.length
}

// Owned here (not in PathwayStepCard) so it reliably clears once THIS
// specific request settles, success or failure — see PathwayStepCard's
// `busy` prop comment for the bug this replaced (a local ref that was set
// on click and never reset, permanently disabling every button, including
// "I'll do this later", after the first option was ever chosen).
const pathwayActionBusy = ref(false)

async function onPathwayAnswer(payload) {
  if (!activePathway.value) return
  const passportId = String(route.query.propertyId || '')
  pathwayActionBusy.value = true
  try {
    const journey = await advanceJourney(
      passportId,
      activePathway.value.journey.id,
      payload.stepId,
      payload.answerLabel,
      payload.evidenceFileUrls,
    )
    activePathway.value = { pathway: activePathway.value.pathway, journey }
  } catch (err) {
    console.error('Failed to advance pathway:', err)
  } finally {
    pathwayActionBusy.value = false
  }
}

async function onPathwayDefer() {
  if (!activePathway.value) return
  const passportId = String(route.query.propertyId || '')
  pathwayActionBusy.value = true
  try {
    await deferJourney(passportId, activePathway.value.journey.id)
  } catch (err) {
    console.error('Failed to defer pathway:', err)
  } finally {
    pathwayActionBusy.value = false
    await continueAfterPathway()
  }
}

async function onPathwayContinue() {
  await continueAfterPathway()
}

async function onGuidanceContinue() {
  activeGuidance.value = null
  await continueAfterPathway()
}

async function continueAfterPathway() {
  activePathway.value = null
  const questionId = pendingFinishAfterSaveQuestionId
  pendingFinishAfterSaveQuestionId = null
  if (questionId) await finishAfterSave(questionId)
}

// Restore an already-open (or already-resolved) pathway when navigating
// back to a question that has one, e.g. after a reload, Previous/Skip, or
// simply revisiting the section later — checkPathwayThenFinish() only ever
// runs right after a fresh save, so without this a journey that was opened
// earlier becomes invisible the moment you leave the question, even though
// it's still sitting IN_PROGRESS server-side (client report, 2026-12-05:
// boundary follow-up questions "those are lost now"). Ported from the
// website frontends' own fix for the same bug.
watch(
  currentQuestion,
  async (q) => {
    activePathway.value = null
    if (!q?.id || !q?.answer) return
    try {
      const { journey, pathway } = await getGuidanceAndPathway(q.id, '')
      // Skip/Previous can move on before this resolves; don't show one
      // question's pathway under another.
      if (currentQuestion.value?.id !== q.id) return
      if (journey && pathway) activePathway.value = { pathway, journey }
    } catch (err) {
      console.error('Pathway restore failed (non-blocking):', err)
    }
  },
  { immediate: true },
)

async function checkPathwayThenFinish(questionId, answerValueForGuidance) {
  try {
    const value =
      typeof answerValueForGuidance === 'string'
        ? answerValueForGuidance
        : JSON.stringify(answerValueForGuidance)
    const { guidance, journey, pathway } = await getGuidanceAndPathway(questionId, value)
    if (journey && pathway) {
      activePathway.value = { pathway, journey }
      pendingFinishAfterSaveQuestionId = questionId
      return
    }
    if (isGuidanceWorthShowing(guidance)) {
      activeGuidance.value = guidance
      pendingFinishAfterSaveQuestionId = questionId
      return
    }
  } catch (err) {
    console.error('Pathway guidance lookup failed (non-blocking):', err)
  }
  await finishAfterSave(questionId)
}

// Running points balance shown on the per-question points card, plus the
// transient "Answer Saved" state it flashes into after each save. Live
// from page load, updated optimistically on every answer.
const runningBalance = ref(0)
const justSaved = ref(false)
const lastSavedPoints = ref(0)
const balanceBeforeSave = ref(0)
const pointsCardEl = ref(null)
let justSavedTimeout = null

// One-time walkthrough of how a question screen works — auto-runs once
// per browser (storage-key), replays from the "?" in the hero.
const questionTourRef = ref(null)
const questionTourSteps = [
  {
    selector: '[data-tour="q-progress"]',
    title: 'Your progress',
    body: 'Each section is a set of short questions. This ring tracks how many you have answered and roughly how long is left.',
  },
  {
    selector: '[data-tour="q-help-video"]',
    title: 'Stuck on a question?',
    body: 'Help opens plain-English guidance for the question you are on.',
  },
  {
    selector: '[data-tour="q-points"]',
    title: 'Earn as you go',
    body: 'You collect Passport Points for every answer you save. They build up across the whole passport.',
  },
  {
    selector: '[data-tour="q-nav"]',
    title: 'Move around',
    body: 'Use Previous and Skip to jump between questions. Skipped questions stay open — you can always come back.',
  },
  {
    selector: '[data-tour="q-save"]',
    title: 'Save and continue',
    body: 'When your answer looks right, save it here and the next question loads automatically. Finish every question in a section to unlock the next one.',
  },
]

// The points card sits at the top of the page, but the question someone's
// answering can be well below the fold (long forms, multipart questions,
// etc.) — without this, saving while scrolled down just silently advances
// to the next question and the "Saved" animation plays entirely off-screen.
function scrollToPointsCard() {
  const el = pointsCardEl.value?.$el
  if (!el || typeof el.scrollIntoView !== 'function') return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function recordPointsEarned(pointsAwarded) {
  // 0 means the backend's idempotency guard fired (question already
  // answered before) — nothing new was earned, so don't flash "Saved".
  if (!pointsAwarded) return
  balanceBeforeSave.value = runningBalance.value
  runningBalance.value += pointsAwarded
  lastSavedPoints.value = pointsAwarded
  justSaved.value = true
  scrollToPointsCard()
  if (justSavedTimeout) clearTimeout(justSavedTimeout)
  // Long enough to read the SAVED! state and watch the balance count-up
  // (1600ms, see QuestionPointsCard's startCountUp) finish with a beat to
  // spare, rather than reverting to the next question mid-animation.
  justSavedTimeout = setTimeout(() => {
    justSaved.value = false
  }, 3200)
}

async function loadRunningBalance() {
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    const cfg = useRuntimeConfig()
    const res = await $fetch(`${cfg.public.apiBase}/rewards/balance`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    runningBalance.value = res?.balance ?? 0
  } catch {
    /* card just starts at 0 - non-critical */
  }
}

onBeforeUnmount(() => {
  if (justSavedTimeout) clearTimeout(justSavedTimeout)
})
const additionalInfoAnswer = ref(null)

const showHelp = ref(false)

// Use question-level content if available, fall back to step (section) level
const activeHelpContent = computed(
  () =>
    currentQuestion.value?.helpContent ??
    currentStep.value?.helpContent ??
    null,
)
const hasHelp = computed(() => !!activeHelpContent.value)

function openHelp() {
  showHelp.value = true
}

const stepId = route.query.stepId
const taskId = route.params.id

const backToStepsUrl = computed(() => {
  return `/passportview/steps/${stepId}?propertyId=${route.query.propertyId}`
})

const displayedQuestion = ref('')
const displayedDescription = ref('')
const displayedHelp = ref('')

const showQuestionCursor = ref(false)
const showDescriptionCursor = ref(false)
const showHelpCursor = ref(false)

const showOptions = ref(false)

// ── Property image upload (give_your_home_a_story task) ────────────────────
const { getPropertyImages, updatePropertyImages, uploadPropertyImage } =
  usePassportApi()
const propertyImages = ref([])
const uploadingImages = ref(false)
const propertyUploadErrors = ref([])
// URLs to render as a file tile instead of an <img>: PDFs (detected by
// isPdfUpload) plus any stored upload whose thumbnail failed to load - a
// tappable "Open" tile is more useful than a dead "Image unavailable"
// picture (client report, 2026-12-01: Property Photos now also accepts
// PDFs, e.g. a floor plan).
const propertyFileTiles = ref(new Set())

const runtimeConfig = useRuntimeConfig()
const apiBase = String(runtimeConfig.public.apiBase ?? '')

function isPropertyFileTile(url) {
  return isPdfUpload(url) || propertyFileTiles.value.has(url)
}
function markPropertyFileTile(url) {
  const next = new Set(propertyFileTiles.value)
  next.add(url)
  propertyFileTiles.value = next
}

async function loadPropertyImages() {
  const passportId = route.query.propertyId
  if (!passportId) return
  try {
    const res = await getPropertyImages(passportId)
    // Heal any legacy URLs pointing at localhost:3002 from an earlier
    // misconfigured backend deploy so old uploads still render.
    propertyImages.value = normalizeUploadUrls(res.images, apiBase)
  } catch {
    // ignore — not critical
  }
}

async function handlePropertyImageUpload(event) {
  const files = Array.from(event.target.files ?? [])
  if (!files.length) return
  const passportId = route.query.propertyId
  if (!passportId) return

  const errors = []
  const valid = []
  for (const file of files) {
    const problem = validateUploadFile(file)
    if (problem) errors.push(problem)
    else valid.push(withInferredType(file))
  }
  propertyUploadErrors.value = errors
  event.target.value = ''
  if (!valid.length) return

  uploadingImages.value = true
  try {
    // allSettled: one bad file shouldn't throw away the ones that worked.
    const results = await Promise.allSettled(
      valid.map((file) => uploadPropertyImage(passportId, file)),
    )
    const added = []
    results.forEach((r, i) => {
      const file = valid[i]
      if (r.status === 'fulfilled' && r.value?.url) {
        added.push(normalizeUploadUrl(r.value.url, apiBase))
      } else {
        console.error('Failed to upload property file:', r.reason)
        errors.push(uploadFailureMessage(file, r.reason))
      }
    })
    if (added.length) {
      const newImages = [...propertyImages.value, ...added]
      propertyImages.value = newImages
      try {
        await updatePropertyImages(passportId, newImages)
      } catch (err) {
        console.error('Failed to save property images:', err)
        errors.push("Your files uploaded but we couldn't save them to your property. Please try again.")
      }
    }
  } finally {
    propertyUploadErrors.value = errors
    uploadingImages.value = false
  }
}

function uploadFailureMessage(file, err) {
  const status = err?.statusCode ?? err?.status ?? err?.response?.status
  const raw = err?.data?.message ?? err?.data?.error
  const serverMsg = Array.isArray(raw) ? raw.join(', ') : raw
  if (status === 413) {
    return `"${file.name}" is too large to upload. The limit is ${UPLOAD_MAX_MB} MB per file.`
  }
  if (status === 401) {
    return `"${file.name}" couldn't be uploaded because your session expired. Please refresh the page and try again.`
  }
  if (status === 403) {
    return `"${file.name}" couldn't be uploaded: you don't have permission to add files to this property.`
  }
  if (status === 502 || status === 503 || status === 504) {
    return `"${file.name}" couldn't be uploaded because our server didn't respond. Please try again in a moment (error ${status}).`
  }
  if (status) {
    return `"${file.name}" couldn't be uploaded${serverMsg ? `: ${serverMsg}` : ''} (error ${status}).`
  }
  return `"${file.name}" couldn't be uploaded. Please check your connection and try again.`
}

async function removePropertyImage(index) {
  const passportId = route.query.propertyId
  if (!passportId) return
  const updated = propertyImages.value.filter((_, i) => i !== index)
  propertyImages.value = updated
  try {
    await updatePropertyImages(passportId, updated)
  } catch (err) {
    console.error('Failed to update property images:', err)
  }
}
// A thumbnail that won't render (a PDF stored without a .pdf extension, or
// a format the browser can't preview) becomes a file tile with an "Open"
// link instead of a dead "Image unavailable" picture.
function onPropertyPhotoError(url) {
  markPropertyFileTile(url)
}
// ──────────────────────────────────────────────────────────────────────────

// Animation removed - no longer needed
// let typingInterval = null

// onBeforeUnmount(() => {
//   if (typingInterval) {
//     clearInterval(typingInterval)
//     typingInterval = null
//   }
// })

onMounted(async () => {
  // Kick off up front (not gated behind the question-load await chain) so
  // the address question can pre-fill as soon as it mounts.
  loadPropertyFacts()

  if (!currentStep.value) {
    await loadPassport(route.query.propertyId)
  }

  setCurrentStep(stepId)
  setCurrentTask(taskId)
  // Load all questions from the entire section, starting at the clicked task
  await loadSectionQuestions(stepId, taskId)

  // Deep-linked from the publish-readiness checklist ("21 required
  // questions left") — jump straight to that exact question instead of
  // wherever loadSectionQuestions would otherwise land (first unanswered
  // in this task).
  if (route.query.questionId) {
    goToQuestion(String(route.query.questionId))
  }

  // Load property images for the home story task
  await loadPropertyImages()

  await loadRunningBalance()

  // Track this task as the user's last visited so the "Pick up where you
  // left off" CTA on the passport view routes them straight back here.
  recordLastVisited()
})

// Address / UPRN / title number we already hold for this passport's
// property (from OS Places / EPC / HM Land Registry enrichment). Passed
// down to the question components so the "address of the property"
// question can pre-fill instead of asking the owner to re-type it.
const propertyFacts = ref(null)
async function loadPropertyFacts() {
  const passportId = route.query.propertyId
  if (!passportId) return
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    propertyFacts.value = await $fetch(
      `${apiBase}/passport/${passportId}/property-facts`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
  } catch {
    // non-critical - the question just won't pre-fill
  }
}

async function recordLastVisited() {
  const passportId = route.query.propertyId
  if (!passportId || !taskId) return
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  const cfg = useRuntimeConfig()
  try {
    await $fetch(`${cfg.public.apiBase}/passport/${passportId}/last-visited`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: { taskId },
    })
  } catch {
    /* non-critical - silent */
  }
}

// Typing animation removed - display questions immediately
// const typeText = (targetRef, cursorRef, text, speed = 30) => {
//   return new Promise((resolve) => {
//     // clear any previous typing
//     if (typingInterval) {
//       clearInterval(typingInterval)
//       typingInterval = null
//     }
//
//     targetRef.value = ''
//     cursorRef.value = true
//
//     let index = 0
//
//     typingInterval = setInterval(() => {
//       if (index < text.length) {
//         targetRef.value += text.charAt(index)
//         index++
//       } else {
//         clearInterval(typingInterval)
//         typingInterval = null
//         cursorRef.value = false
//         resolve()
//       }
//     }, speed)
//   })
// }

// const runQuestionAnimation = async (q) => {
//   if (!q) return

//   // Set all text immediately
//   displayedQuestion.value = q.question
//   displayedDescription.value = q.description || ''
//   displayedHelp.value = q.help || ''

//   // Show options immediately
//   showOptions.value = true
// }

const runQuestionAnimation = (q) => {
  if (!q) return

  // Display all text immediately without animation
  displayedQuestion.value = q.question
  displayedDescription.value = q.description || ''
  displayedHelp.value = q.help || ''

  // Show options immediately
  showOptions.value = true
}

watch(
  () => currentQuestion.value,
  (q) => {
    if (!q) {
      additionalInfoAnswer.value = null
      return
    }

    console.log('Question changed:', q)
    console.log('Question type:', q.type)
    console.log('Additional info type:', q.additionalInfoType)

    // Multipart questions store their answer as an object keyed by partKey — skip additionalInfo extraction
    if (q.type === 'multipart') {
      additionalInfoAnswer.value = null
      runQuestionAnimation(q)
      return
    }

    // Hydrate additional info from saved combined answers before animation
    if (q.answer && typeof q.answer === 'object' && !Array.isArray(q.answer)) {
      if (q.answer.additionalInfo !== undefined) {
        additionalInfoAnswer.value = q.answer.additionalInfo
        q.answer = q.answer.mainAnswer
      } else if (q.answer.radioAnswer !== undefined) {
        additionalInfoAnswer.value = q.answer.uploadedFiles || null
        q.answer = q.answer.radioAnswer
      } else {
        additionalInfoAnswer.value = null
      }
    } else {
      additionalInfoAnswer.value = null
    }

    runQuestionAnimation(q)
  },
  { immediate: true },
)

// Fires POST /tasks/:taskId/complete the moment every question belonging
// to a task has been answered (checked against currentQuestions, which is
// mutated in place by apiSaveAnswer before this runs). Previously this
// endpoint was never called at all — completeTask was imported but unused
// — which meant the backend's section-completion bonus could never fire,
// since that logic lives entirely inside completeTask(). Returns the API
// response (sectionCompleted/sectionBonusPoints/balanceAfterBonus) or null
// if this save didn't finish a task.
async function maybeCompleteTask(questionId) {
  const q = currentQuestions.value.find((q) => q.id === questionId)
  const taskId = q?._taskId
  if (!taskId) return null
  const taskQuestions = currentQuestions.value.filter((q) => q._taskId === taskId)
  if (!taskQuestions.every((q) => q.completed)) return null
  try {
    const result = await completeTask(taskId)
    // The backend mints any newly-earned stamps fire-and-forget right after
    // marking the task complete (see StampEvaluatorService), so they may not
    // have landed yet when this response comes back.
    if (result?.sectionCompleted) {
      // Stamp takes priority over section-complete — block here until any
      // newly-earned stamp's celebration has played AND been acknowledged,
      // so it never ends up appearing after section-complete (previously a
      // race: whichever screen happened to be ready first — usually
      // section-complete, since it doesn't need to wait on the backend's
      // fire-and-forget evaluation — won).
      await waitForCelebrations()
    } else {
      // Non-section-completing save: don't block navigation to the next
      // question, but still check soon — without this a freshly-minted
      // stamp would sit invisible until the app next backgrounds/
      // foregrounds or reloads (checkForCelebrations' only other caller,
      // in app.vue).
      setTimeout(() => checkForCelebrations(), 800)
    }
    return result
  } catch (err) {
    console.error('Error completing task:', err)
    return null
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function showSectionCompleteWithRealPoints(taskResult) {
  sectionBonusPoints.value = taskResult?.sectionBonusPoints ?? 0
  const after = taskResult?.balanceAfterBonus ?? runningBalance.value
  totalPointsAfter.value = after
  totalPointsBefore.value = Math.max(0, after - sectionBonusPoints.value)
  runningBalance.value = after
  // Let the last question's "SAVED!" card animation actually play before
  // the full-screen section-complete takeover replaces this page —
  // otherwise the celebration for the LAST question would never be seen.
  await sleep(1400)
  showSectionComplete.value = true
}

// Shared "what happens after a save resolves" — used by every save path
// (plain submit, RADIO/NOTE/multipart auto-save) once it has its
// pointsAwarded. Keeps task/section completion bookkeeping consistent
// regardless of which path triggered the save.
async function finishAfterSave(questionId) {
  const taskResult = await maybeCompleteTask(questionId)
  if (taskResult?.sectionCompleted) {
    await showSectionCompleteWithRealPoints(taskResult)
    return
  }
  const allCompleted = currentQuestions.value.every((q) => q.completed)
  if (allCompleted) {
    // Defensive fallback — every question answered but the backend didn't
    // report sectionCompleted (e.g. completeTask failed); still let the
    // user continue rather than getting stuck on this page.
    router.push(`/passportview/steps/${stepId}?propertyId=${route.query.propertyId}`)
    return
  }
  const hasMoreQuestions = moveToNextQuestion()
  if (!hasMoreQuestions) {
    router.push(`/passportview/steps/${stepId}?propertyId=${route.query.propertyId}`)
  }
}

const totalQuestions = computed(() => currentQuestions.value.length || 0)

// The section's own Notes task isn't a real question for the seller to
// answer - it's instructional text shown once before the actual questions
// start - so it shouldn't occupy "Question 1" and push every real question
// one number later (client feedback, 2026-10-06).
const numberedQuestions = computed(() =>
  currentQuestions.value.filter((q) => q.type?.toLowerCase() !== 'note'),
)
const numberedTotal = computed(
  () => numberedQuestions.value.length || totalQuestions.value,
)
const questionNumber = computed(() => {
  const i = numberedQuestions.value.indexOf(currentQuestion.value)
  return i >= 0 ? i + 1 : currentQuestionIndex.value + 1
})

const taskProgress = computed(() => {
  if (!currentTask.value || totalQuestions.value === 0) return 0
  const completed = currentQuestions.value.filter((q) => q.completed).length
  return Math.round((completed / totalQuestions.value) * 100)
})

const taskAnsweredCount = computed(
  () =>
    currentQuestions.value.filter((q) => q.answer != null && q.answer !== '')
      .length,
)
const estimatedMinutesLeft = computed(() => {
  const r = remainingQuestions.value || 0
  return Math.max(1, Math.round(r * 1.2))
})

// Pick a short body string out of whatever shape `helpContent` arrives in.
function extractTipBody(content) {
  if (!content) return ''
  if (typeof content === 'string') return content
  return (
    content.body ||
    content.description ||
    content.text ||
    content.summary ||
    (Array.isArray(content.sections) ? content.sections[0]?.body : '') ||
    ''
  )
}

// Resolve the tip body with fallbacks so "What is this?" always shows when
// any contextual help is available — question helpContent → step helpContent
// → question hint / description / placeholder.
const tipBody = computed(() => {
  const q = currentQuestion.value
  const s = currentStep.value
  return (
    extractTipBody(q?.helpContent) ||
    extractTipBody(s?.helpContent) ||
    q?.hint ||
    q?.description ||
    q?.subtitle ||
    q?.placeholder ||
    ''
  )
})

// Maps a Searches/Surveys task key to its service-orders-catalogue.ts item
// id, so the "What is this?" tip can offer a direct "ask UMovingU to
// arrange this instead" shortcut pre-selecting the right catalogue item.
// searches_review has no 1:1 item (it's the section overview task), so it
// deliberately has no entry here.
const SERVICE_ORDER_ITEM_BY_TASK_KEY = {
  home_survey_level1: 'l1',
  home_survey_level2: 'l2',
  home_survey_level3: 'l3',
  specialist_survey: 'special',
  property_valuation: 'val',
  flood_search: 'flood',
  drainage_water_search: 'water',
  mining_risk_search: 'mining',
  local_authority_search: 'local',
  environmental_search: 'env',
}

const SERVICE_ORDER_ITEM_LABELS = {
  l1: 'Home Survey - Level 1',
  l2: 'Home Survey - Level 2',
  l3: 'Home Survey - Level 3',
  special: 'a specialist survey',
  val: 'an independent valuation',
  flood: 'a flood search',
  water: 'a drainage & water search',
  mining: 'a mining risk search',
  local: 'a local authority search',
  env: 'an environmental search',
}

const serviceOrderItemId = computed(() => {
  const s = currentStep.value
  const t = currentTask.value
  if (!s || !t) return null
  if (s.key !== 'searches' && s.key !== 'surveys') return null
  return SERVICE_ORDER_ITEM_BY_TASK_KEY[t.key] ?? null
})

// Was a router.push to a full-page service-order flow - replaced with an
// in-page modal (client request, 2026-12-07: simpler popup instead of a
// separate catalogue-picker page) that never navigates away.
const showArrangeServiceModal = ref(false)
function navigateToServiceOrderForTask() {
  if (!serviceOrderItemId.value) return
  showArrangeServiceModal.value = true
}

// Question types whose components render their own inner
// "What is this?" tip inside the answer card. See the template
// comment above `.qtip` for the full rationale — we hide the
// outer tip for these so the same copy doesn't render twice.
//
// IMPORTANT: these are the actual `q.type` values that arrive
// from the API (mirror `getQuestionComponent` above), NOT the
// component names. A previous version of this set used
// `repeatable_item`, `boundary_responsibility`, `text_upload`
// — none of which match the real payload — so the guard never
// fired for MULTIPART / BOUNDARY / TEXT / UPLOAD questions and
// testers still saw the duplicate on Fixtures & Fittings.
// The repeatable multipart uses type='multipart' with
// repeatable:true, so it's already covered by 'multipart'.
const TYPES_WITH_INNER_TIP = new Set([
  'multipart',
  'radio',
  'single_choice',
  'checkbox',
  'multiple_choice',
  'date',
  'note',
  'scale',
  'boundary',
  'text',
  'upload',
])
const typeHasInnerTip = computed(() =>
  TYPES_WITH_INNER_TIP.has(currentQuestionType.value),
)

const remainingQuestions = computed(() => {
  return currentQuestions.value.filter((q) => !q.completed).length
})

const normalizeQuestionType = (question) => {
  return (question?.type || '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
}

const currentQuestionType = computed(() =>
  normalizeQuestionType(currentQuestion.value),
)

const isAnswerValid = computed(() => {
  if (!currentQuestion.value) return false

  // A locked, pre-filled answer (currently: the Ownership Profile tenure
  // CHIPS question) is already answered server-side and read-only — don't
  // block "Save and go to next question" on it just because its stored
  // shape (a plain answerText string) doesn't match the array shape a
  // normal chips toggle produces.
  if (currentQuestion.value.locked) return true

  const answer = currentQuestion.value.answer
  const type = currentQuestionType.value
  const isRadioType = type === 'radio' || type === 'single_choice'
  const isCheckboxType = type === 'checkbox' || type === 'multiple_choice'

  if (type === 'text') {
    return answer && answer.trim().length > 0
  }

  if (isRadioType) {
    return answer !== '' && answer !== undefined && answer !== null
  }

  // Check if this is a boundary responsibility question
  if (type === 'boundary') {
    return answer && answer.left && answer.right && answer.rear && answer.front
  }

  if (isCheckboxType) {
    // When otherPlaceholder is set, CheckboxQuestion emits {values, otherText}
    if (
      answer &&
      typeof answer === 'object' &&
      !Array.isArray(answer) &&
      Array.isArray(answer.values)
    ) {
      return answer.values.length > 0
    }
    return Array.isArray(answer) && answer.length > 0
  }

  if (type === 'chips') {
    return Array.isArray(answer) && answer.length > 0
  }

  if (type === 'upload') {
    return Array.isArray(answer) && answer.length > 0
  }

  if (type === 'note') {
    const note = answer || {}
    const buyers = note.buyers || ''
    const sellers = note.sellers || ''
    return (
      (buyers && buyers.trim().length > 0) ||
      (sellers && sellers.trim().length > 0)
    )
  }

  if (type === 'date') {
    if (!answer) return false
    if (typeof answer === 'string') {
      return answer.trim().length > 0
    }
    if (typeof answer === 'object') {
      if (answer.date) return ('' + answer.date).trim().length > 0
      if (answer.value) return ('' + (answer.value || '')).trim().length > 0
      return Object.values(answer).some(
        (val) =>
          val !== undefined && val !== null && ('' + val).trim().length > 0,
      )
    }
    return false
  }

  if (type === 'scale') {
    return answer !== undefined && answer !== null && answer !== ''
  }

  if (type === 'multitextinput') {
    return Array.isArray(answer) && answer.length > 0
  }

  if (type === 'multifieldform') {
    // For repeatable: answer is array of objects
    if (currentQuestion.value.repeatable && Array.isArray(answer)) {
      return (
        answer.length > 0 &&
        answer.every((form) => {
          return Object.values(form).some((val) => val && val.trim().length > 0)
        })
      )
    }
    // For non-repeatable: answer is single object
    if (
      !currentQuestion.value.repeatable &&
      typeof answer === 'object' &&
      !Array.isArray(answer)
    ) {
      return Object.values(answer).some((val) => val && val.trim().length > 0)
    }
    return false
  }

  if (type === 'multipart') {
    // Repeatable multipart (custom item list): answer is an array — always valid (0 items is OK)
    if (currentQuestion.value?.repeatable) {
      return Array.isArray(answer) || answer === null || answer === undefined
    }
    if (!answer || typeof answer !== 'object' || Array.isArray(answer))
      return false
    const parts = currentQuestion.value.parts
    if (!parts || !Array.isArray(parts)) return false

    // Helper function to check if a part is visible (not hidden by conditional logic)
    const isPartVisible = (part) => {
      if (!part.conditionalOn) return true
      const dependentPartAnswer = answer[part.conditionalOn]
      if (dependentPartAnswer === undefined || dependentPartAnswer === null)
        return false
      if (!part.showOnValues || !Array.isArray(part.showOnValues)) return false
      return part.showOnValues.includes(dependentPartAnswer)
    }

    return parts.every((part) => {
      // Skip validation for hidden parts
      if (!isPartVisible(part)) return true

      // For visible parts, validate based on whether they are required
      const partAnswer = answer[part.partKey]

      // If part is not required and has no answer, that's OK
      if (
        !part.required &&
        (partAnswer === undefined || partAnswer === null || partAnswer === '')
      ) {
        return true
      }

      // If part is required or has an answer, validate it
      if (partAnswer === undefined || partAnswer === null || partAnswer === '')
        return false

      const partType = part.type?.toLowerCase?.()

      // Counter is always valid (0 is a valid numeric answer)
      if (partType === 'counter') return true

      if (partType === 'checkbox')
        return Array.isArray(partAnswer) && partAnswer.length > 0
      if (partType === 'upload') {
        // display:'both' parts (text OR upload, per the "Or" divider in
        // TextUploadQuestion.vue) emit { text, files } instead of a plain
        // array — checking Array.isArray(partAnswer) alone always failed
        // for those, permanently disabling the save button even with a
        // real answer.
        if (
          partAnswer &&
          typeof partAnswer === 'object' &&
          !Array.isArray(partAnswer)
        ) {
          const hasText =
            typeof partAnswer.text === 'string' &&
            partAnswer.text.trim().length > 0
          const hasFiles =
            Array.isArray(partAnswer.files) && partAnswer.files.length > 0
          return hasText || hasFiles
        }
        return Array.isArray(partAnswer) && partAnswer.length > 0
      }
      if (partType === 'multitextinput')
        return Array.isArray(partAnswer) && partAnswer.length > 0
      if (partType === 'multifieldform') {
        // For repeatable: partAnswer is array of objects
        if (part.repeatable && Array.isArray(partAnswer)) {
          return (
            partAnswer.length > 0 &&
            partAnswer.every((form) => {
              return Object.values(form).some(
                (val) => val && ('' + val).trim().length > 0,
              )
            })
          )
        }
        // For non-repeatable: partAnswer is single object
        if (
          !part.repeatable &&
          typeof partAnswer === 'object' &&
          !Array.isArray(partAnswer)
        ) {
          return Object.values(partAnswer).some(
            (val) => val && ('' + val).trim().length > 0,
          )
        }
        return false
      }
      if (partType === 'date') {
        if (typeof partAnswer === 'object' && partAnswer !== null) {
          return (
            (partAnswer.date && ('' + partAnswer.date).trim().length > 0) ||
            ('' + (partAnswer.value || '')).trim().length > 0 ||
            Object.values(partAnswer).some(
              (val) =>
                val !== undefined &&
                val !== null &&
                ('' + val).trim().length > 0,
            )
          )
        }
        return ('' + partAnswer).trim().length > 0
      }
      if (partType === 'text') {
        return typeof partAnswer === 'string'
          ? partAnswer.trim().length > 0
          : !!partAnswer
      }
      if (partType === 'radio') {
        return (
          partAnswer !== '' && partAnswer !== undefined && partAnswer !== null
        )
      }

      return !!partAnswer
    })
  }

  return true
})

// Ownership Profile's locked tenure CHIPS question — the only question
// today that ships locked:true with a correction entry point (see
// task.service.ts's transformedQuestions comment). Identified the same way
// the backend addresses it (sectionKey/taskKey), not by title text, so it
// keeps matching if the question copy ever changes.
const isTenureQuestion = computed(() => {
  if (!currentQuestion.value?.locked) return false
  if (currentQuestionType.value !== 'chips') return false
  return (
    currentStep.value?.key === 'ownershipProfile' &&
    currentTask.value?.key === 'give_your_home_a_story'
  )
})

// Extra props only CHIPS questions understand (locked/prefill disclaimer +
// correction entry point) — kept out of every other question component's
// attrs so they don't leak onto unrelated DOM.
const questionExtraProps = computed(() => {
  if (currentQuestionType.value !== 'chips') return {}
  return {
    locked: !!currentQuestion.value?.locked,
    prefillSource: currentQuestion.value?.prefillSource ?? null,
    prefillSourceDate: currentQuestion.value?.prefillSourceDate ?? null,
    allowCorrection: isTenureQuestion.value,
  }
})

// Reverse-maps the stored chips value (e.g. 'share_of_freehold') back to
// its Title-Case label (e.g. 'Share of Freehold') using the question's own
// options list, so the correction modal can pre-select the current tenure
// rather than opening blank.
const tenureCorrectionCurrentValue = computed(() => {
  const ans = currentQuestion.value?.answer
  if (typeof ans !== 'string' || !ans) return null
  const opt = (currentQuestion.value?.options || []).find((o) => o.value === ans)
  return opt?.label || null
})

const showTenureCorrection = ref(false)
function openTenureCorrection() {
  showTenureCorrection.value = true
}
async function onTenureCorrectionConfirmed() {
  // Rare, heavier action (it can add/remove a whole section) — refetch
  // rather than patch local state, per the backend contract's guidance.
  const passportId = String(route.query.propertyId || '')
  if (passportId) await loadPassport(passportId)
  if (stepId) setCurrentStep(stepId)
  if (stepId) await loadSectionQuestions(stepId, currentTask.value?.id || taskId)
}

const getQuestionComponent = computed(() => {
  const type = currentQuestionType.value

  // Repeatable multipart → custom item list UI
  if (type === 'multipart' && currentQuestion.value?.repeatable) {
    return RepeatableItemQuestion
  }

  const components = {
    radio: RadioQuestion,
    single_choice: RadioQuestion,
    text: TextUploadQuestion,
    checkbox: CheckboxQuestion,
    multiple_choice: CheckboxQuestion,
    chips: ChipsQuestion,
    upload: TextUploadQuestion,
    note: NoteQuestion,
    date: DateQuestion,
    scale: ScaleQuestion,
    multipart: MultipartQuestion,
    boundary: BoundaryResponsibilityQuestion,
    multitextinput: MultiTextInputQuestion,
    multifieldform: MultiFieldFormQuestion,
  }
  return components[type] || TextUploadQuestion
})

const hasAdditionalInfo = computed(() => {
  if (!currentQuestion.value?.additionalInfoType) return false

  // Only show additional info section after the user has answered the main question
  const answer = currentQuestion.value.answer
  console.log('Checking additional info visibility. Answer:', answer)
  return answer !== null && answer !== undefined && answer !== ''
})

// const additionalInfoDisplay = computed(() => {
//   const type = currentQuestion.value?.additionalInfoType
//   if (type === 'upload') return 'upload'
//   if (type === 'writeInstruction') return 'text'
//   if (type === 'uploadAndWriteInstruction') return 'both'
//   return null
// })

const additionalInfoDisplay = computed(() => {
  const type = currentQuestion.value?.additionalInfoType
  if (type) {
    const lowerType = type.toLowerCase()
    if (lowerType.includes('upload') && lowerType.includes('write'))
      return 'both'
    if (lowerType.includes('upload')) return 'upload'
    if (lowerType.includes('write')) return 'text'
  }
  return null
})

const updateAnswer = async (answer) => {
  if (!currentQuestion.value) return
  currentQuestion.value.answer = answer

  // Check if this is a NOTE question being completed
  if (currentQuestion.value.type?.toLowerCase() === 'note' && answer === true) {
    console.log('✅ NOTE question completed! Auto-saving + navigating to tasks page…')

    const currentId = currentQuestion.value.id

    // Previously this navigated to the steps page BEFORE the save
    // resolved (a perceived-speed optimisation) whenever a pre-save
    // snapshot guessed "not the last question yet". That guess used
    // question-count, but section completion is actually driven by TASK
    // status, not question order — a NOTE landing on a task that
    // happens to be the one completing the section could still get
    // "not last question" from the snapshot, navigate away early, and
    // the resulting maybeCompleteTask() call (running in the
    // background, its result discarded) would complete the section
    // with nobody ever seeing the celebration. Now waits for the real
    // outcome before deciding where to go — slightly less snappy, but
    // the celebration never gets silently dropped.
    isSaving.value = true
    try {
      const { pointsAwarded } = await apiSaveAnswer(currentId, answer)
      recordPointsEarned(pointsAwarded)
      const taskResult = await maybeCompleteTask(currentId)
      if (taskResult?.sectionCompleted) {
        await showSectionCompleteWithRealPoints(taskResult)
      } else {
        router.push(`/passportview/steps/${stepId}?propertyId=${route.query.propertyId}`)
      }
    } catch (error) {
      console.error('Error completing NOTE question:', error)
    } finally {
      isSaving.value = false
    }
    return
  }

  // Auto-save plain RADIO questions immediately on selection
  if (currentQuestion.value.type?.toLowerCase() === 'radio') {
    console.log('✅ RADIO question selected! Auto-saving...')
    isSaving.value = true
    try {
      const { pointsAwarded } = await apiSaveAnswer(currentQuestion.value.id, answer)
      recordPointsEarned(pointsAwarded)
      await checkPathwayThenFinish(currentQuestion.value.id, answer)
    } catch (error) {
      console.error('Error auto-saving RADIO answer:', error)
    } finally {
      isSaving.value = false
    }
    return
  }

  // Legacy, explicitly-configured multipart auto-save - kept for trigger
  // parts that AREN'T a plain RADIO (e.g. "any upload completes the
  // question"). A RADIO trigger is handled generically below instead, via
  // the part-ready-to-advance event: that covers every option on the
  // radio (not just one hardcoded value), so e.g. a Yes/No/Not-known
  // question auto-saves on both "No" and "Not known" without needing a
  // second configured value.
  if (
    currentQuestion.value.type?.toLowerCase() === 'multipart' &&
    currentQuestion.value.autoSaveOn
  ) {
    const { partKey, value } = currentQuestion.value.autoSaveOn
    const triggerPart = currentQuestion.value.parts?.find(
      (p) => p.partKey === partKey,
    )
    if (triggerPart?.type?.toLowerCase?.() !== 'radio') {
      const rawTrigger = answer[partKey]
      // DATE parts emit { value, date } — extract scalar for comparison
      const triggerPartAnswer =
        rawTrigger !== null &&
        typeof rawTrigger === 'object' &&
        'value' in rawTrigger
          ? rawTrigger.value
          : rawTrigger

      // value: '*' means "any answer to this part auto-saves" - for a
      // single-part MULTIPART question with nothing else left to fill in,
      // waiting for a separate Save click just looks like nothing happened
      // when the other option already auto-saves.
      if (value === '*' || triggerPartAnswer === value) {
        isSaving.value = true
        try {
          const { pointsAwarded } = await apiSaveAnswer(currentQuestion.value.id, answer)
          recordPointsEarned(pointsAwarded)
          await checkPathwayThenFinish(currentQuestion.value.id, triggerPartAnswer)
        } catch (error) {
          console.error('Error auto-saving answer:', error)
        } finally {
          isSaving.value = false
        }
      }
    }
  }
}

// Generic multipart auto-save: fired by MultipartQuestion when a RADIO
// part was just answered and that specific choice doesn't reveal any new
// conditional part (nothing else to fill in as a direct result of this
// choice). If the question is now fully valid as a whole, save and move
// on immediately rather than leaving the user to find/click Save.
const onPartReadyToAdvance = () => {
  if (currentQuestion.value?.type?.toLowerCase() !== 'multipart') return
  if (!isAnswerValid.value || isSaving.value) return
  saveAnswer()
}

const updateAdditionalInfo = (data) => {
  additionalInfoAnswer.value = data
}

const saveAnswer = async () => {
  if (!isAnswerValid.value || !currentQuestion.value) return

  isSaving.value = true
  try {
    let answerValue = currentQuestion.value.answer

    // If this question has additional info, combine both into a single object
    if (
      currentQuestion.value.additionalInfoType &&
      additionalInfoAnswer.value
    ) {
      answerValue = {
        mainAnswer: currentQuestion.value.answer,
        additionalInfo: additionalInfoAnswer.value,
      }
    }

    // Save answer to backend
    const { pointsAwarded } = await apiSaveAnswer(currentQuestion.value.id, answerValue)
    recordPointsEarned(pointsAwarded)
    await checkPathwayThenFinish(currentQuestion.value.id, currentQuestion.value.answer)
  } catch (error) {
    console.error('Error saving answer:', error)
  } finally {
    isSaving.value = false
  }
}

const skipQuestion = () => {
  moveToNextQuestion()
}

const goToPreviousQuestion = () => {
  moveToPreviousQuestion()
}

const handleContinue = () => {
  router.push(`/passportview/${route.query.propertyId}`)
}
</script>

<style scoped>
.task-page {
  min-height: 100vh;
  padding-bottom: 40px;
}

/* ── Hero (matches prototype/disputes.html teal-pale gradient) ─── */
.qhero {
  margin: 8px 0 16px;
  border-radius: 24px;
  background: linear-gradient(160deg, #e6fbf6 0%, #def7f1 60%, #b8f2e6 100%);
  padding: 22px 22px;
  position: relative;
  overflow: hidden;
}
.qhero::before {
  content: '';
  position: absolute;
  inset: -40% -20% auto auto;
  width: 220px;
  height: 220px;
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.7),
    transparent 65%
  );
  pointer-events: none;
}
.qhero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(15, 118, 110, 0.15);
  color: #0f766e;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 6px 10px;
  border-radius: 999px;
  position: relative;
  z-index: 1;
}
.qhero-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #14b8a6;
}
.qhero-illustration {
  display: flex;
  justify-content: center;
  margin: 4px 0 8px;
  position: relative;
  z-index: 1;
}
.qhero-title {
  font-size: 1.625rem;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: #0a0f2c;
  margin: 4px 0 4px;
  position: relative;
  z-index: 1;
}
.qhero-sub {
  color: #115e59;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.4;
  margin: 0 0 16px;
  position: relative;
  z-index: 1;
}
.qhero-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 8px;
  position: relative;
  z-index: 1;
}
.q-tour-btn {
  margin-left: auto;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid rgba(15, 118, 110, 0.2);
  background: rgba(255, 255, 255, 0.85);
  color: #0f766e;
  font-size: 0.875rem;
  font-weight: 800;
  font-family: inherit;
  cursor: pointer;
  display: grid;
  place-items: center;
}
.qring {
  --p: 0;
  --size: 56px;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: conic-gradient(
    #008a84 calc(var(--p) * 1%),
    rgba(15, 118, 110, 0.15) 0
  );
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.qring::after {
  content: '';
  width: 44px;
  height: 44px;
  background: #fff;
  border-radius: 50%;
  grid-area: 1 / 1;
}
.qring span {
  grid-area: 1 / 1;
  z-index: 1;
  font-size: 0.75rem;
  font-weight: 700;
  color: #0a0f2c;
  line-height: 1;
}
.qmeta-text small {
  display: block;
  text-transform: uppercase;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #115e59;
  margin-bottom: 4px;
}
.qmeta-text strong {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.2;
  color: #0a0f2c;
}
.qmeta-text strong em {
  font-style: normal;
  color: #64748b;
  font-weight: 500;
}

/* ── Help / Play pills (even split) ───────────────────────────── */
.qpill {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 14px;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  font-family: inherit;
  transition: transform 0.12s ease;
}
.qpill:active {
  transform: scale(0.98);
}
.qpill.ghost {
  background: #fff;
  border-color: #e5e7eb;
  color: #0f766e;
}
.qpill.primary {
  background: #008a84;
  color: #fff;
  box-shadow: 0 8px 20px -8px rgba(13, 148, 136, 0.6);
}

/* ── Question header + segmented progress ─────────────────────── */
.qheader {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin: 0 0 12px;
}
.qheader-h2 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.1;
  color: #0a0f2c;
  letter-spacing: -0.02em;
}
.qheader-sub {
  margin-top: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
}
.qnav {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
  margin-top: 2px;
}
.qnav-btn {
  background: #fff;
  border: 1px solid #e5e7eb;
  color: #0f766e;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
  font-size: 0.75rem;
  font-weight: 600;
  font-family: inherit;
  transition: transform 0.12s ease;
}
.qnav-btn:active {
  transform: scale(0.97);
}
.qnav-btn.ghost-muted {
  color: #64748b;
}

.qsegments {
  display: flex;
  gap: 4px;
  margin: 0 0 18px;
}
.qseg {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: #e2e8f0;
  position: relative;
  overflow: hidden;
}
.qseg.done {
  background: #14b8a6;
}
.qseg.current {
  background: #99f6e4;
}
.qseg.current::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #14b8a6 0%, #14b8a6 50%, transparent 50%);
}

/* ── "What is this?" tip - kept on aqua per request ─────────── */
.qtip {
  background: #e6f9f7;
  border: 1px solid #e2f1ea;
  border-radius: 14px;
  padding: 12px 14px;
  margin-bottom: 16px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
}
.qtip-ic {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  flex-shrink: 0;
  background: #e2f1ea;
  color: #00756f;
  display: grid;
  place-items: center;
}
.qtip-body {
  flex: 1;
  min-width: 0;
}
.qtip-body strong {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.2;
  color: #00756f;
  margin-bottom: 4px;
}
.qtip-body p {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.5;
  color: #115e59;
}
.qtip-order-btn {
  margin-top: 8px;
  padding: 7px 12px;
  background: #fff;
  border: 1px solid #00a19a;
  border-radius: 8px;
  color: #00726c;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: transparent;
}

.back-btn {
  background: none;
  border: none;
  font-size: 1rem;
  color: #00726c;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  padding: 8px;
  cursor: pointer;
}

.back-arrow {
  font-size: 1.25rem;
}

.menu-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #5a54d6;
  border: none;
  font-size: 1.25rem;
  color: white;
  cursor: pointer;
}

.task-content {
  padding: 0 20px;
}

.task-illustration {
  display: flex;
  justify-content: center;
  margin: 24px 0;
}

.task-icon-large {
  font-size: 6.25rem;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.1));
}

.task-title {
  font-size: 1.75rem;
  font-weight: 700;
  text-align: center;
  margin: 0 0 8px;
  color: #1a1a1a;
}

.task-subtitle {
  font-size: 0.875rem;
  color: #666;
  text-align: center;
  margin-bottom: 24px;
}

.progress-section {
  margin-bottom: 24px;
}

.progress-bar {
  height: 16px;
  background: #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #00a19a 0%, #00d4c3 100%);
  transition: width 0.3s ease;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-label {
  font-size: 0.6875rem;
  color: #3c3c4399;
  font-weight: 400;
  letter-spacing: 0.06px;
  line-height: 13px;
}

.progress-remaining {
  font-size: 0.6875rem;
  color: #00726c;
  font-weight: 590;
}

.action-buttons {
  display: flex;
  gap: 4px;
  margin-bottom: 24px;
  justify-content: end;
}

.help-btn,
.video-btn {
  flex: 1;
  padding: 8px;
  border: 2px solid #e0e0e0;
  background: white;
  border-radius: 50px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  color: #00726c;
  max-width: fit-content;
}

.video-btn {
  background: #00a19a;
  color: white;
  border-color: #00a19a;
}

.help-btn {
  padding-left: 20px;
  padding-right: 20px;
}

.play-icon {
  font-size: 0.75rem;
}

.question-section {
  margin-top: 4px;
  background: transparent;
  border: none;
  padding: 0;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.question-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.prev-btn {
  background: white;
  border: 0.33px solid #3c3c432e;
  border-radius: 40px;
  color: #00726c;
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  padding: 4px 8px;
}

.prev-btn:disabled {
  color: #999;
  cursor: not-allowed;
}

.question-number {
  font-size: 1.125rem;
  font-weight: 590;
  margin: 0;
  color: #000000;
}

.total {
  font-size: 0.8125rem;
  color: #999;
  font-weight: 500;
}

.skip-btn {
  background: white;
  border: 0.33px solid #3c3c432e;
  border-radius: 40px;
  color: #00726c;
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  padding: 4px 8px;
}

.question-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.question-text {
  color: #000000;
  margin: 0;
  font-weight: 400;
  font-size: 0.9375rem;
  line-height: 20px;
  letter-spacing: -0.23px;
}

.question-description {
  font-weight: 400;
  font-size: 0.9375rem;
  line-height: 20px;
  letter-spacing: -0.23px;
  color: #3c3c4399;
}

.help-section {
  display: flex;
  gap: 2px;
  padding: 12px;
  background: #00a19a1a;
  border-radius: 12px;
  border: 2px solid #e6f9f7;
}

.help-icon {
  font-size: 0.75rem;
  flex-shrink: 0;
}

.help-content {
  flex: 1;
}

.help-title {
  display: flex;
  align-items: center;
  margin: 0px 0 8px -5px;
  color: #00726c;
  font-weight: 590;
  font-size: 0.8125rem;
  line-height: 18px;
  letter-spacing: -0.08px;
}

.help-text {
  color: #3c3c4399;
  margin: 0;
  font-weight: 400;
  font-size: 0.8125rem;
  line-height: 18px;
  letter-spacing: -0.08px;
}

.answer-section {
  margin: 8px 0;
}

.upload-after-radio {
  margin-top: 16px;
}

.question-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 12px 16px;
  border: 0.33px solid #3c3c432e;
}

.question-card + .question-card {
  margin-top: 16px;
}

.submit-btn {
  width: 100%;
  padding: 14px 20px;
  background: #00a19a;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1.0625rem;
  line-height: 22px;
  letter-spacing: -0.43px;
  font-weight: 400;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 24px;
}

.submit-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.submit-btn:disabled {
  color: #00726c;
  background: #00a19a1a;
  cursor: not-allowed;
}

.typing-cursor {
  margin-left: 2px;
  color: #00726c;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%,
  50% {
    opacity: 1;
  }
  51%,
  100% {
    opacity: 0;
  }
}

.answer-section {
  opacity: 0;
  transform: translateY(12px);
  transition: all 0.4s ease;
}

.answer-section--visible {
  opacity: 1;
  transform: translateY(0);
}

/* ── Property Photos Upload ───────────────────────────────────────────────── */
.property-photos-section {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
}

.property-photos-title {
  font-size: 1rem;
  font-weight: 700;
  color: #1a2e2b;
  margin: 0 0 6px;
}

.property-photos-sub {
  font-size: 0.8125rem;
  color: #6b7c78;
  margin: 0 0 16px;
  line-height: 1.5;
}

.property-photos-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 14px;
}

.property-photo-item {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
}

.property-photo-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.property-photo-delete {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}

.property-photos-actions {
  display: flex;
  justify-content: flex-start;
}

.add-photos-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: #00a19a;
  color: #fff;
  border-radius: 10px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.add-photos-btn.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.hidden-file-input {
  display: none;
}
.property-photos-hint {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7c78;
  margin: -8px 0 14px;
}
.property-photos-errors {
  list-style: none;
  margin: 12px 0 0;
  padding: 10px 12px;
  background: #fdf1f1;
  border: 1px solid #f3c9c9;
  border-radius: 10px;
  font-size: 0.78125rem;
  line-height: 1.5;
  color: #b42318;
}
.property-photos-errors li + li {
  margin-top: 4px;
}
.property-file-tile {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 10px;
  background: #fff;
  border: 1px solid #ececf2;
  border-radius: 10px;
  color: #1a2e2b;
  text-decoration: none;
  text-align: center;
}
.property-file-tile:hover {
  border-color: #00a19a;
}
.property-file-icon {
  width: 34%;
  max-width: 48px;
  color: #00a19a;
}
.property-file-kind {
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #00a19a;
}
.property-file-name {
  max-width: 100%;
  font-size: 0.75rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.property-file-open {
  font-size: 0.75rem;
  font-weight: 700;
  color: #00a19a;
}
/* ─────────────────────────────────────────────────────────────────────────── */
</style>
