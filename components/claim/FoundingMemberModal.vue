<template>
  <Teleport to="body">
    <div v-if="modelValue" class="fmm-overlay" @click.self="primaryAction">
      <div class="fmm-modal">
        <div class="fmm-handle" />
        <div class="fmm-icon"><img src="/homescore-icon/trophy.png" alt="" /></div>

        <div class="fmm-eyebrow">Founding Homeowner</div>
        <h2 class="fmm-title">
          {{ firstClaim ? 'Welcome' : 'Another one claimed' }}, Founding Member{{ numberLabel ? ` ${numberLabel}` : '' }}
        </h2>
        <p v-if="firstClaim" class="fmm-body">
          You're officially one of the first 1,000,000 people to claim a
          property with us. We've emailed a copy of your certificate to your
          registered email address. You can also view or download it any
          time from the Founding Homeowner certificate page in your Profile
          menu.
        </p>
        <template v-else>
          <p class="fmm-body fmm-body--tight">
            This property now has its own certificate, showing its address
            and Passport code under the same founder number. We've emailed
            you a copy to your registered email address.
          </p>
          <p class="fmm-hint">
            You now have more than one certificate. On the certificate page,
            use the <strong>"Certificate for"</strong> dropdown to switch to
            this property's certificate.
          </p>
        </template>

        <div class="fmm-actions">
          <button type="button" class="fmm-btn-primary" @click="primaryAction">
            {{ stayOnPage ? 'Got it, thanks' : 'View my Passport →' }}
          </button>
          <button type="button" class="fmm-btn-link" @click="viewCertificate">
            View certificate now
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: boolean
    numberLabel?: string | null
    passportPath: string
    // This claim's certificate, not the bare /certificate page: the endpoint
    // would otherwise resolve it for whichever property is newest by then.
    certificatePath?: string
    // False once they have claimed more than one property - they are already a
    // Founding Homeowner, so the welcome is worded differently.
    firstClaim?: boolean
    // True when the modal is shown on the Passport page itself (the
    // post-claim celebration, fired a moment after landing there) rather
    // than from the claim flow before navigating away - the primary
    // button then just closes the modal instead of re-navigating to the
    // page already underneath it.
    stayOnPage?: boolean
  }>(),
  { numberLabel: null, certificatePath: '', firstClaim: true, stayOnPage: false },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

function close() {
  emit('update:modelValue', false)
}

function viewPassport() {
  close()
  navigateTo(props.passportPath, { replace: true })
}

function primaryAction() {
  if (props.stayOnPage) close()
  else viewPassport()
}

function viewCertificate() {
  close()
  navigateTo(props.certificatePath || '/certificate', { replace: true })
}
</script>

<style scoped>
.fmm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(14, 40, 64, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  z-index: 80;
  animation: fmm-fade 0.2s ease;
}
@keyframes fmm-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

.fmm-modal {
  width: 100%;
  max-width: 26rem;
  background: linear-gradient(180deg, #ffffff 0%, #f2fbf9 100%);
  border-radius: 24px;
  padding: 8px 26px 26px;
  text-align: center;
  box-shadow: 0 30px 80px rgba(14, 40, 64, 0.34);
  animation: fmm-pop 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes fmm-pop {
  from { opacity: 0; transform: translateY(14px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.fmm-handle { display: none; }

/* Big screens - scale with the page behind it (--wide-zoom = width / 1800,
   nuxt.config.ts), so it keeps its laptop size relative to the window. */
@media (min-width: 1367px) {
  .fmm-modal { zoom: var(--wide-zoom, 1); }
}

@media (max-width: 640px) {
  .fmm-overlay { align-items: flex-end; padding: 0; }
  .fmm-modal {
    max-width: none;
    border-radius: 24px 24px 0 0;
    padding: 8px 20px calc(22px + env(safe-area-inset-bottom));
    animation: fmm-up 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .fmm-handle {
    display: block;
    width: 36px;
    height: 4px;
    background: #d9dae0;
    border-radius: 100px;
    margin: 10px auto 2px;
  }
}
@keyframes fmm-up {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.fmm-icon {
  width: 76px;
  height: 76px;
  margin: 14px auto 6px;
}
.fmm-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.fmm-eyebrow {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #00857f;
  margin-bottom: 6px;
}
.fmm-title {
  font-size: 1.35rem;
  font-weight: 800;
  color: #231d45;
  letter-spacing: -0.4px;
  line-height: 1.25;
  margin: 0 0 10px;
}
.fmm-body {
  font-size: 13.5px;
  font-weight: 500;
  color: #5b6d89;
  line-height: 1.55;
  margin: 0 0 22px;
}
.fmm-body--tight {
  margin-bottom: 10px;
}
.fmm-hint {
  font-size: 12.5px;
  font-weight: 600;
  color: #00857f;
  background: #eafaf8;
  border: 1px solid #cdeeea;
  border-radius: 10px;
  padding: 10px 12px;
  line-height: 1.5;
  margin: 0 0 22px;
}
.fmm-hint strong {
  font-weight: 800;
}

.fmm-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.fmm-btn-primary {
  width: 100%;
  padding: 14px 18px;
  background: linear-gradient(135deg, #00a19a 0%, #00b6ae 60%, #0f8f88 100%);
  color: #fff;
  border: none;
  border-radius: 14px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(0, 161, 154, 0.3);
}
.fmm-btn-link {
  width: 100%;
  padding: 6px;
  background: transparent;
  border: none;
  color: #00857f;
  font-family: inherit;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
</style>
