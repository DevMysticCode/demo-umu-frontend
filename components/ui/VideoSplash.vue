<!--
  Full-screen video splash shown over the app on launch, native (Capacitor)
  builds only - client request, 2026-12-03. Plays the brand intro clip
  once, then fades out smoothly to reveal the landing page underneath,
  which has already mounted behind it the whole time.

  Sits alongside the existing native Capacitor splash (capacitor.config.ts
  / plugins/splash-screen.client.ts): that one only covers the brief gap
  between tap-to-launch and Vue's first paint and hides itself almost
  immediately on hydration. This component is Vue-rendered, so it's
  already on screen at that exact handoff moment - the two together read
  as one continuous splash rather than a native splash cutting to a
  separate video.
-->
<template>
  <div
    v-if="visible"
    class="video-splash"
    :class="{ 'video-splash--out': fadingOut }"
    aria-hidden="true"
  >
    <video
      ref="videoEl"
      class="video-splash-video"
      src="/splash/umovingu-intro.mp4"
      autoplay
      muted
      playsinline
      webkit-playsinline
      @ended="startFadeOut"
      @error="startFadeOut"
    />
  </div>
</template>

<script setup>
const visible = ref(false)
const fadingOut = ref(false)
const videoEl = ref(null)
const FADE_MS = 650
// Safety cap in case the video never fires `ended` (autoplay blocked by
// the platform, a corrupt/slow-loading file, etc.) - the splash must
// never be able to get stuck on screen forever.
const MAX_MS = 7000

let fallbackTimer = null

function startFadeOut() {
  if (fadingOut.value) return
  fadingOut.value = true
  clearTimeout(fallbackTimer)
  setTimeout(() => {
    visible.value = false
  }, FADE_MS)
}

onMounted(async () => {
  if (typeof window === 'undefined') return
  try {
    const { Capacitor } = await import('@capacitor/core')
    if (!Capacitor.isNativePlatform()) return
  } catch {
    return
  }
  visible.value = true
  fallbackTimer = setTimeout(startFadeOut, MAX_MS)
  // Autoplay with sound off should just work via the `autoplay` attribute,
  // but WKWebView/WebView autoplay policies vary by OS version - calling
  // play() explicitly is a harmless, standard fallback.
  await nextTick()
  videoEl.value?.play?.().catch(() => {
    /* if it can't play at all, @error or the MAX_MS cap dismisses it */
  })
})

onUnmounted(() => {
  clearTimeout(fallbackTimer)
})
</script>

<style scoped>
.video-splash {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 1;
  transition: opacity 650ms ease;
}
.video-splash--out {
  opacity: 0;
  pointer-events: none;
}
.video-splash-video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
