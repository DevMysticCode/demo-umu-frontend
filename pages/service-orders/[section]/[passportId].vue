<template>
  <div class="so-root mobile-container min-h-screen">
    <div class="so-topbar">
      <button class="so-back" @click="onBack" aria-label="Back">‹</button>
      <div class="so-top-text">
        <div class="so-top-title">{{ stepTitles[step] }}</div>
        <div class="so-top-sub">Step {{ step }} of 4</div>
      </div>
      <div class="so-spacer" />
    </div>
    <div class="so-prog-strip"><span :style="{ width: `${(step / 4) * 100}%` }" /></div>

    <div class="so-screen">
      <!-- ── Step 1: select items ───────────────────────────────── -->
      <template v-if="step === 1">
        <h1 class="so-h2">{{ isSurveys ? 'Choose a survey or valuation' : 'Choose your searches' }}</h1>
        <p v-if="loadingCatalogue" class="so-body">Loading…</p>
        <div v-else class="so-item-list">
          <label v-for="item in catalogue" :key="item.id" class="so-item-row" :class="{ selected: selectedIds.includes(item.id) }">
            <input
              :type="isSurveys ? 'radio' : 'checkbox'"
              :name="isSurveys ? 'survey-item' : undefined"
              :checked="selectedIds.includes(item.id)"
              @change="toggleItem(item.id)"
            />
            <span class="so-item-body">
              <span class="so-item-name">{{ item.name }}</span>
              <span class="so-item-desc">{{ item.description }}</span>
            </span>
            <span class="so-item-price">{{ item.pricePence === null ? 'Get a quote' : gbp(item.pricePence) }}</span>
          </label>
        </div>
        <p class="so-footnote">Illustrative prices including assumed VAT where applicable. No live supplier quotes yet — a member of our team places this with our search/survey partner once you order.</p>
        <button class="so-primary-btn" :disabled="selectedIds.length === 0" @click="step = 2">Continue</button>
      </template>

      <!-- ── Step 2: property + contact details ────────────────── -->
      <template v-else-if="step === 2">
        <h1 class="so-h2">Confirm property details</h1>
        <div class="so-field-wrap">
          <div class="so-field-label">Property address</div>
          <input v-model="form.propertyAddress" class="so-input" placeholder="Address line 1" />
        </div>
        <div class="so-field-wrap">
          <div class="so-field-label">Postcode</div>
          <input v-model="form.postcode" class="so-input" placeholder="e.g. CV1 2EH" />
        </div>
        <div class="so-field-wrap">
          <div class="so-field-label">Why do you need this report?</div>
          <select v-model="form.purpose" class="so-input">
            <option disabled value="">Select one</option>
            <option>Understand my home</option>
            <option>Preparing to sell</option>
            <option>Buying a property</option>
            <option>Investigate a specific issue</option>
            <option>Other</option>
          </select>
        </div>
        <div v-if="isSurveys" class="so-field-wrap">
          <div class="so-field-label">Access or appointment preferences (optional)</div>
          <textarea v-model="form.accessPreferences" class="so-input so-textarea" placeholder="e.g. weekday mornings only, key safe code, etc." />
        </div>
        <div v-if="selectedIds.includes('special')" class="so-field-wrap">
          <div class="so-field-label">Describe the issue</div>
          <textarea v-model="form.specialIssueDescription" class="so-input so-textarea" placeholder="e.g. damp or structural movement" />
        </div>
        <div class="so-field-wrap">
          <div class="so-field-label">Full name</div>
          <input v-model="form.contactName" class="so-input" />
        </div>
        <div class="so-field-wrap">
          <div class="so-field-label">Email address</div>
          <input v-model="form.contactEmail" type="email" class="so-input" />
        </div>
        <div class="so-field-wrap">
          <div class="so-field-label">Phone number (optional)</div>
          <input v-model="form.contactPhone" class="so-input" />
        </div>
        <label class="so-consent-row">
          <input v-model="form.consent" type="checkbox" />
          <span>I agree to share these details with the selected service provider when placing this order.</span>
        </label>
        <p v-if="step2Error" class="so-error">{{ step2Error }}</p>
        <button class="so-primary-btn" @click="goToReview">Continue</button>
      </template>

      <!-- ── Step 3: review ─────────────────────────────────────── -->
      <template v-else-if="step === 3">
        <h1 class="so-h2">Review your order</h1>
        <div class="so-review-list">
          <div v-for="item in selectedItems" :key="item.id" class="so-review-row">
            <span>{{ item.name }}</span>
            <span>{{ item.pricePence === null ? 'Quote required' : gbp(item.pricePence) }}</span>
          </div>
        </div>
        <div class="so-review-total">
          <span>{{ quoteOnly ? 'Known item subtotal' : 'Total' }}</span>
          <span>{{ gbp(totalPence) }}</span>
        </div>
        <p class="so-review-meta">{{ form.propertyAddress }}, {{ form.postcode }}</p>
        <p class="so-review-meta">{{ form.contactName }} · {{ form.contactEmail }}</p>
        <div class="so-notice">
          A member of our team will place this order with our search/survey partner and keep you updated by email — there's no automated supplier connection yet, so this isn't instant.
        </div>
        <button class="so-primary-btn" @click="step = 4">Continue</button>
      </template>

      <!-- ── Step 4: checkout ───────────────────────────────────── -->
      <template v-else-if="step === 4 && !orderResult">
        <h1 class="so-h2">{{ quoteOnly ? 'Request a quotation' : 'Secure checkout' }}</h1>
        <p class="so-body">
          {{ quoteOnly ? "We'll confirm a price before any payment is taken." : 'Real payment - your card will be charged now.' }}
        </p>
        <div class="so-review-total">
          <span>{{ quoteOnly ? 'Known item subtotal' : 'Amount payable' }}</span>
          <span>{{ gbp(totalPence) }}</span>
        </div>
        <div v-if="!quoteOnly" id="so-stripe-card-element" class="so-stripe-box" />
        <p v-if="payError" class="so-error">{{ payError }}</p>
        <button class="so-primary-btn" :disabled="submitting || (!quoteOnly && !cardReady)" @click="submitOrder">
          {{ submitting ? 'Please wait…' : quoteOnly ? 'Request quotation' : `Pay ${gbp(totalPence)}` }}
        </button>
      </template>

      <!-- ── Confirmation ────────────────────────────────────────── -->
      <template v-else-if="orderResult">
        <h1 class="so-h2">{{ quoteOnly ? 'Quotation requested' : 'Order placed' }}</h1>
        <p class="so-body">Your reference is <strong>{{ orderResult.reference }}</strong>. We'll email you updates as we hear back from the supplier.</p>
        <button class="so-primary-btn" @click="router.push('/service-orders/my')">View my orders</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { useServiceOrders } from '~/composables/useServiceOrders'

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const { getCatalogue, createOrder } = useServiceOrders()

const section = String(route.params.section) === 'surveys' ? 'surveys' : 'searches'
const passportId = String(route.params.passportId)
const isSurveys = section === 'surveys'

const step = ref(1)
const stepTitles = { 1: isSurveys ? 'Choose a survey' : 'Choose your searches', 2: 'Property details', 3: 'Review order', 4: 'Checkout' }

const loadingCatalogue = ref(true)
const catalogue = ref([])
const selectedIds = ref([])

const form = ref({
  propertyAddress: '',
  postcode: '',
  purpose: '',
  accessPreferences: '',
  specialIssueDescription: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  consent: false,
})

onMounted(async () => {
  try {
    const { searches, surveys } = await getCatalogue()
    catalogue.value = isSurveys ? surveys : searches
  } finally {
    loadingCatalogue.value = false
  }
})

function toggleItem(id) {
  if (isSurveys) {
    selectedIds.value = [id]
    return
  }
  if (id === 'pack') {
    selectedIds.value = selectedIds.value.includes('pack') ? [] : ['pack']
    return
  }
  selectedIds.value = selectedIds.value.includes('pack') ? [id] : selectedIds.value.includes(id)
    ? selectedIds.value.filter((x) => x !== id)
    : [...selectedIds.value, id]
}

const selectedItems = computed(() => catalogue.value.filter((i) => selectedIds.value.includes(i.id)))
const totalPence = computed(() => selectedItems.value.reduce((sum, i) => sum + (i.pricePence ?? 0), 0))
const quoteOnly = computed(() => selectedItems.value.length > 0 && selectedItems.value.every((i) => i.pricePence === null))

function gbp(pence) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(pence / 100)
}

const step2Error = ref('')
function goToReview() {
  step2Error.value = ''
  if (!form.value.propertyAddress.trim() || !form.value.postcode.trim() || !form.value.purpose) {
    step2Error.value = 'Please complete the property details.'
    return
  }
  if (!form.value.contactName.trim() || !/^\S+@\S+\.\S+$/.test(form.value.contactEmail)) {
    step2Error.value = 'Please provide your name and a valid email.'
    return
  }
  if (selectedIds.value.includes('special') && !form.value.specialIssueDescription.trim()) {
    step2Error.value = 'Please describe the issue for the Specialist survey.'
    return
  }
  if (!form.value.consent) {
    step2Error.value = 'Please agree to share these details with the service provider.'
    return
  }
  step.value = 3
}

const submitting = ref(false)
const payError = ref('')
const cardReady = ref(false)
const orderResult = ref(null)
let stripeInstance = null
let cardElement = null

watch(step, async (s) => {
  if (s === 4 && !quoteOnly.value) await nextTick(mountStripe)
})

async function mountStripe() {
  if (stripeInstance) return
  const { loadStripe } = await import('@stripe/stripe-js')
  stripeInstance = await loadStripe(config.public.stripeKey)
  if (!stripeInstance) return
  const elements = stripeInstance.elements()
  cardElement = elements.create('card', {
    hidePostalCode: true,
    style: { base: { fontSize: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif', color: '#1a1a1a', '::placeholder': { color: '#aab7c4' } }, invalid: { color: '#e53e3e' } },
  })
  const mountEl = document.getElementById('so-stripe-card-element')
  if (mountEl) {
    cardElement.mount(mountEl)
    cardElement.on('change', (e) => {
      payError.value = e.error?.message ?? ''
      cardReady.value = e.complete
    })
  }
}

async function submitOrder() {
  submitting.value = true
  payError.value = ''
  try {
    const result = await createOrder({
      passportId,
      section,
      itemIds: selectedIds.value,
      propertyAddress: form.value.propertyAddress,
      postcode: form.value.postcode,
      purpose: form.value.purpose,
      accessPreferences: isSurveys ? form.value.accessPreferences || undefined : undefined,
      specialIssueDescription: form.value.specialIssueDescription || undefined,
      contactName: form.value.contactName,
      contactEmail: form.value.contactEmail,
      contactPhone: form.value.contactPhone || undefined,
      consent: form.value.consent,
    })

    if (result.quoteOnly || !result.clientSecret) {
      orderResult.value = result
      return
    }

    if (!stripeInstance || !cardElement) {
      payError.value = 'Card form not ready. Please try again.'
      return
    }
    const { error, paymentIntent } = await stripeInstance.confirmCardPayment(result.clientSecret, {
      payment_method: { card: cardElement },
    })
    if (error) {
      payError.value = error.message ?? 'Payment failed. Please try again.'
      return
    }
    if (paymentIntent?.status !== 'succeeded') {
      payError.value = 'Payment not completed. Please try again.'
      return
    }
    orderResult.value = result
  } catch (err) {
    payError.value = err?.data?.message || 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}

function onBack() {
  if (step.value > 1 && !orderResult.value) {
    step.value -= 1
  } else {
    router.back()
  }
}
</script>

<style scoped>
.so-root { background: #faf9f6; }
.so-topbar { display: flex; align-items: center; gap: 12px; padding: 16px; background: #fff; }
.so-back { font-size: 28px; background: none; border: none; color: #231d45; cursor: pointer; line-height: 1; }
.so-top-text { flex: 1; }
.so-top-title { font-weight: 800; color: #231d45; font-size: 16px; }
.so-top-sub { font-size: 12px; color: #6b7089; }
.so-spacer { width: 24px; }
.so-prog-strip { height: 3px; background: #e6e4de; }
.so-prog-strip span { display: block; height: 100%; background: #00a19a; transition: width 0.2s; }
.so-screen { padding: 20px 16px 40px; }
.so-h2 { font-size: 20px; font-weight: 800; color: #231d45; margin: 0 0 12px; }
.so-body { font-size: 14px; color: #4a4b52; margin: 0 0 16px; }
.so-footnote { font-size: 12px; color: #6b7089; margin: 10px 0 16px; }
.so-item-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 8px; }
.so-item-row { display: flex; align-items: center; gap: 12px; padding: 14px; background: #fff; border: 1.5px solid #e6e4de; border-radius: 12px; cursor: pointer; }
.so-item-row.selected { border-color: #00a19a; background: #f0fffe; }
.so-item-body { flex: 1; display: flex; flex-direction: column; }
.so-item-name { font-weight: 700; color: #231d45; font-size: 14px; }
.so-item-desc { font-size: 12px; color: #6b7089; }
.so-item-price { font-weight: 700; color: #00726c; font-size: 13px; white-space: nowrap; }
.so-field-wrap { margin-bottom: 14px; }
.so-field-label { font-size: 13px; font-weight: 700; color: #231d45; margin-bottom: 6px; }
.so-input { width: 100%; padding: 12px 14px; border: 1.5px solid #e6e4de; border-radius: 10px; font-size: 14px; background: #fff; }
.so-textarea { min-height: 72px; resize: vertical; }
.so-consent-row { display: flex; align-items: flex-start; gap: 10px; font-size: 13px; color: #4a4b52; margin: 8px 0 16px; }
.so-review-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.so-review-row { display: flex; justify-content: space-between; font-size: 14px; color: #231d45; padding: 10px 0; border-bottom: 1px solid #f0efe9; }
.so-review-total { display: flex; justify-content: space-between; font-weight: 800; font-size: 16px; color: #231d45; padding: 12px 0; margin-bottom: 12px; }
.so-review-meta { font-size: 13px; color: #6b7089; margin: 0 0 4px; }
.so-notice { font-size: 12px; color: #4a4b52; background: #f5f4f1; border-radius: 10px; padding: 12px; margin: 12px 0; }
.so-stripe-box { padding: 14px; border: 1.5px solid #e6e4de; border-radius: 10px; background: #fff; margin: 12px 0; }
.so-error { color: #e53e3e; font-size: 13px; margin: 0 0 12px; }
.so-primary-btn { width: 100%; padding: 15px; background: #00a19a; color: #fff; border: none; border-radius: 12px; font-weight: 700; font-size: 15px; cursor: pointer; margin-top: 8px; }
.so-primary-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
