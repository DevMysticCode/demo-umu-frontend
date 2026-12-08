<template>
  <Teleport to="body">
    <Transition name="tour-fade">
      <div
        v-if="visible && currentStep"
        class="tour-root"
        @click.self="skip"
      >
        <!-- Transparent click-capture (full viewport) -->
        <div class="tour-overlay" :style="overlayStyle" />
        <!-- Spotlight rect: dims OUTSIDE via inverted box-shadow, leaving the
             target perfectly visible. Pulsing the ring keeps the card still. -->
        <div class="tour-spotlight tour-spotlight-pulse" :style="spotlightStyle" />

        <!-- Tip card -->
        <div class="tour-tip" :style="tipStyle" :class="{ above: tipAbove }">
          <div class="tour-arrow" :class="{ above: tipAbove }" />
          <div class="tour-content">
            <div class="tour-step-num">
              <span class="step-text">{{ displayedPosition }} of {{ renderableCount }}</span>
              <span class="step-dots">
                <span
                  v-for="i in renderableCount"
                  :key="i"
                  class="step-dot"
                  :class="{ active: i === displayedPosition }"
                />
              </span>
            </div>
            <div class="tour-title">{{ currentStep.title }}</div>
            <div class="tour-body">{{ currentStep.body }}</div>
            <div class="tour-actions">
              <button class="tour-skip" @click="skip">Skip</button>
              <button v-if="index > 0" class="tour-back" @click="back">
                ← Back
              </button>
              <button class="tour-next" @click="next">
                {{ index === steps.length - 1 ? 'Got it ✓' : 'Next →' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

const props = defineProps({
  /** Array of `{ selector, title, body, padding? }`. */
  steps: { type: Array, required: true },
  /** localStorage key - when set, the tour auto-runs once per browser. */
  storageKey: { type: String, default: '' },
  /** Force the tour to start on mount, ignoring storageKey. */
  autoStart: { type: Boolean, default: true },
  /** Auto-start waits for this to be true - lets a caller hold the tour
   * back until something else (e.g. a just-landed celebration popup) has
   * had its turn. */
  ready: { type: Boolean, default: true },
})

const emit = defineEmits(['done', 'skipped'])

const visible = ref(false)
const index = ref(0)
const targetRect = ref({ x: 0, y: 0, w: 0, h: 0 })

// Set of raw-step indexes whose selector is currently in the DOM. Populated
// once on start() and refreshed on next()/back() so the counter + dot count
// always reflect what the user will actually see. Without this the display
// jumps (e.g. "3 of 15" then "10 of 15") because the auto-skip inside
// nextRenderableIndex burns through indexes 4-9 in a single tick.
const renderableIdxs = ref([])

const currentStep = computed(() => props.steps[index.value] ?? null)

// 1-indexed position within the renderable set, and total renderable count.
// Falls back to raw step count so the display doesn't collapse to 0/0 before
// the tour has started.
const renderableCount = computed(() =>
  renderableIdxs.value.length || props.steps.length,
)
const displayedPosition = computed(() => {
  const pos = renderableIdxs.value.indexOf(index.value)
  return pos >= 0 ? pos + 1 : index.value + 1
})

// Click-capture only — fully transparent so the spotlight underneath
// dims everything *except* the target via its inverted box-shadow. A
// full-screen background here would re-dim the target and defeat the
// point of having a spotlight.
const overlayStyle = computed(() => ({
  position: 'fixed',
  inset: 0,
  background: 'transparent',
  zIndex: 9998,
}))

const spotlightStyle = computed(() => {
  const r = targetRect.value
  const pad = currentStep.value?.padding ?? 8
  return {
    position: 'fixed',
    top: `${r.y - pad}px`,
    left: `${r.x - pad}px`,
    width: `${r.w + pad * 2}px`,
    height: `${r.h + pad * 2}px`,
    background: 'transparent',
    borderRadius: '14px',
    // The 9999px shadow paints the dim over everything outside the target.
    // The 3px + 22px rings give the active card a clear, glowing focus state.
    boxShadow:
      '0 0 0 9999px rgba(15, 23, 42, 0.62), 0 0 0 3px rgba(245, 158, 11, 0.95), 0 0 22px 4px rgba(245, 158, 11, 0.5)',
    zIndex: 9999,
    pointerEvents: 'none',
    transition:
      'top 0.45s cubic-bezier(.2,.8,.2,1), left 0.45s cubic-bezier(.2,.8,.2,1), width 0.45s cubic-bezier(.2,.8,.2,1), height 0.45s cubic-bezier(.2,.8,.2,1)',
  }
})

const tipAbove = ref(false)

const tipStyle = computed(() => {
  const r = targetRect.value
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400
  const tipHeight = 200
  const tipWidth = Math.min(340, vw - 32)
  const spaceBelow = vh - (r.y + r.h)
  const showAbove = spaceBelow < tipHeight + 24 && r.y > tipHeight + 24
  tipAbove.value = showAbove
  const top = showAbove
    ? `${Math.max(20, r.y - tipHeight - 24)}px`
    : `${r.y + r.h + 24}px`
  // Centre horizontally over the target, clamped to the viewport.
  const idealLeft = r.x + r.w / 2 - tipWidth / 2
  const left = Math.max(16, Math.min(idealLeft, vw - tipWidth - 16))
  return {
    position: 'fixed',
    top,
    left: `${left}px`,
    width: `${tipWidth}px`,
    zIndex: 10000,
    transition:
      'top 0.45s cubic-bezier(.2,.8,.2,1), left 0.45s cubic-bezier(.2,.8,.2,1)',
  }
})

let resizeRaf = null
// Pure measurement — never side-effects scroll. Used by resize/scroll
// listeners so the spotlight tracks the target without snapping the page.
function measure() {
  const sel = currentStep.value?.selector
  if (!sel) return
  const el = document.querySelector(sel)
  if (!el) return
  const rect = el.getBoundingClientRect()
  targetRect.value = {
    x: rect.left,
    y: rect.top,
    w: rect.width,
    h: rect.height,
  }
}

// Returns true if the step at `i` exists in the current DOM (or has no
// selector — selectorless steps are centered/standalone tips). Skipping
// missing targets lets a single tour definition cover role/view-variant
// pages without showing a stuck spotlight when something isn't rendered.
function stepHasTarget(i) {
  const s = props.steps[i]
  if (!s) return false
  if (!s.selector) return true
  return !!document.querySelector(s.selector)
}

// Walk `index` forward/back through steps that don't have a visible
// target on the current page. Returns null if no step is reachable.
function nextRenderableIndex(start, direction) {
  let i = start
  const step = direction
  while (i >= 0 && i < props.steps.length) {
    if (stepHasTarget(i)) return i
    i += step
  }
  return null
}

// Step-change measurement — also pulls the target into view if needed.
// Only called from start/next/back so the user can scroll freely without
// the tour snapping them back.
function focusStep() {
  const sel = currentStep.value?.selector
  if (!sel) {
    measure()
    return
  }
  const el = document.querySelector(sel)
  if (!el) {
    // No target on this page — auto-advance to the next renderable step.
    const j = nextRenderableIndex(index.value + 1, 1)
    if (j !== null) {
      index.value = j
      nextTick(focusStep)
    } else {
      finish()
    }
    return
  }
  const rect = el.getBoundingClientRect()
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    // Measure NOW, before the scroll — otherwise targetRect keeps
    // whatever stale value it already held (the default {0,0,0,0} on the
    // very first step, or the previous step's rect on later ones) for the
    // full 320ms until the first deferred re-measure below fires, and the
    // spotlight visibly locks onto the wrong element/area for that
    // window (client feedback: the ring briefly highlighted the hero
    // illustration instead of the progress meta row it was meant for).
    measure()
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    // Re-measure after the smooth scroll settles, then once more to catch
    // any layout the scroll triggered.
    setTimeout(measure, 320)
    setTimeout(measure, 600)
  } else {
    measure()
  }
}

function computeRenderableIdxs() {
  const out = []
  for (let i = 0; i < props.steps.length; i++) {
    if (stepHasTarget(i)) out.push(i)
  }
  renderableIdxs.value = out
}

function start() {
  // Snapshot which steps actually have a target in the DOM right now so
  // the counter reads "N of <real-total>" instead of "N of <raw-total>".
  computeRenderableIdxs()
  // Jump to the first step whose target is on the current page.
  const j = nextRenderableIndex(0, 1)
  if (j === null) return
  index.value = j
  visible.value = true
  nextTick(focusStep)
}

function next() {
  // Recompute in case new cards mounted (e.g. lazy-loaded feeds arriving
  // during the tour). Keeps "N of M" honest even for a slow-load page.
  computeRenderableIdxs()
  const j = nextRenderableIndex(index.value + 1, 1)
  if (j === null) {
    finish()
    return
  }
  index.value = j
  nextTick(focusStep)
}

function back() {
  computeRenderableIdxs()
  const j = nextRenderableIndex(index.value - 1, -1)
  if (j === null) return
  index.value = j
  nextTick(focusStep)
}

function skip() {
  visible.value = false
  markSeen()
  emit('skipped')
}

function finish() {
  visible.value = false
  markSeen()
  emit('done')
}

function markSeen() {
  if (!props.storageKey) return
  try {
    localStorage.setItem(props.storageKey, String(Date.now()))
  } catch {
    /* ignore */
  }
}

function hasSeen() {
  if (!props.storageKey) return false
  try {
    return !!localStorage.getItem(props.storageKey)
  } catch {
    return false
  }
}

function onResize() {
  if (resizeRaf) cancelAnimationFrame(resizeRaf)
  resizeRaf = requestAnimationFrame(measure)
}
function onKey(e) {
  if (e.key === 'Escape' && visible.value) skip()
}

watch(
  () => index.value,
  () => nextTick(focusStep),
)

let autoStartTimer
onMounted(() => {
  window.addEventListener('resize', onResize)
  window.addEventListener('scroll', onResize, true)
  window.addEventListener('keydown', onKey)
  if (props.autoStart && !hasSeen()) {
    const stop = watch(
      () => props.ready,
      (ready) => {
        clearTimeout(autoStartTimer)
        if (!ready) return
        // Give target nodes a moment to render.
        autoStartTimer = setTimeout(() => {
          stop()
          if (!visible.value && !hasSeen()) start()
        }, 350)
      },
      { immediate: true },
    )
  }
})
onBeforeUnmount(() => {
  clearTimeout(autoStartTimer)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('scroll', onResize, true)
  window.removeEventListener('keydown', onKey)
})

defineExpose({ start, finish, skip })
</script>

<style scoped>
.tour-root {
  position: fixed;
  inset: 0;
  z-index: 9997;
}

.tour-tip {
  background: #fff;
  border-radius: 16px;
  padding: 16px 18px 14px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.35);
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.tour-arrow {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%) rotate(45deg);
  width: 14px;
  height: 14px;
  background: #fff;
  border-radius: 3px;
}
.tour-arrow.above {
  top: auto;
  bottom: -8px;
}

.tour-content {
  flex: 1;
  min-width: 0;
}
.tour-step-num {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.step-text {
  font-size: 0.6563rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #94a3b8;
}
.step-dots {
  display: inline-flex;
  gap: 4px;
}
.step-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #e2e8f0;
}
.step-dot.active {
  background: #00a19a;
  width: 14px;
  border-radius: 999px;
}
.tour-title {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #231d45;
  letter-spacing: -0.01em;
  margin-bottom: 4px;
}
.tour-body {
  font-size: 0.7813rem;
  color: #4a5568;
  line-height: 1.5;
  margin-bottom: 12px;
}
.tour-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tour-skip {
  background: transparent;
  border: none;
  font-size: 0.75rem;
  font-weight: 700;
  color: #94a3b8;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 8px;
}
.tour-skip:hover {
  background: #f1f5f9;
  color: #4a5568;
}
.tour-back {
  background: transparent;
  border: none;
  font-size: 0.75rem;
  font-weight: 700;
  color: #4a5568;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 8px;
}
.tour-back:hover {
  background: #f1f5f9;
}
.tour-next {
  background: #00a19a;
  color: #fff;
  border: none;
  border-radius: 10px;
  padding: 8px 14px;
  font-size: 0.7813rem;
  font-weight: 800;
  cursor: pointer;
  margin-left: auto;
  box-shadow: 0 4px 12px rgba(0, 161, 154, 0.28);
  transition: transform 0.12s, box-shadow 0.15s;
}
.tour-next:hover {
  transform: translateY(-1px);
}

.tour-fade-enter-active,
.tour-fade-leave-active {
  transition: opacity 0.2s ease;
}
.tour-fade-enter-from,
.tour-fade-leave-to {
  opacity: 0;
}

/* Subtle ring pulse on the spotlight - adds a "look here" cue without
   modifying the dim, so the target image stays rock-still. */
.tour-spotlight-pulse {
  animation: tour-spotlightPulse 1.9s ease-in-out infinite;
}
@keyframes tour-spotlightPulse {
  0%, 100% {
    filter: drop-shadow(0 0 0 rgba(245, 158, 11, 0));
  }
  50% {
    filter: drop-shadow(0 0 14px rgba(245, 158, 11, 0.55));
  }
}
@media (prefers-reduced-motion: reduce) {
  .tour-spotlight-pulse {
    animation: none;
  }
}
</style>