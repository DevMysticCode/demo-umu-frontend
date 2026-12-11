// Production config requires real env values for keys/IDs that used to
// have hardcoded literals here (DF4 audit Finding §5 hygiene). In dev
// we keep the literals as a no-setup-required fallback; in production
// we never substitute, and we warn loudly at build time if a required
// var is missing so a deploy doesn't silently ship with empty config.

// CAPACITOR_BUILD=true forces SPA mode (no SSR, no Nitro server) so the
// build output can be bundled into the iOS/Android shells. Without this
// the default is SSR/universal — good for web, won't bundle for native.
// `npm run build:capacitor` sets this; manual builds need not touch it.
const IS_CAPACITOR_BUILD = process.env.CAPACITOR_BUILD === 'true'
const IS_PROD = process.env.NODE_ENV === 'production'
// Mirrors apiBase's own fallback below so the CSP's connect-src always
// matches whatever host the app is actually calling.
const BACKEND_ORIGIN = process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3002'

function devOnly(envValue: string | undefined, devFallback: string, name: string): string {
  if (envValue && envValue.trim()) return envValue
  // Capacitor bundled builds (TestFlight / Play Internal Testing) run
  // through `nuxt generate` which forces NODE_ENV=production — but
  // they're not user-facing prod, they're QA. Falling back to '' here
  // (the old behaviour) silently broke the Stripe card form in
  // TestFlight because every other code path treats stripeKey='' as
  // "Stripe not configured". Keep the dev fallback in Capacitor mode
  // so the test key keeps working; warn loudly only for real web
  // production builds where a leaked test key is the actual risk.
  if (IS_PROD && !IS_CAPACITOR_BUILD) {
    // eslint-disable-next-line no-console
    console.warn(`[nuxt.config] ${name} is unset in production — feature using it will be disabled.`)
    return ''
  }
  return devFallback
}

export default defineNuxtConfig({
  // SSR off for Capacitor: the native shells run the bundle from disk,
  // there's no Node server inside the WebView. Keep SSR on for the web
  // build so Vercel can pre-render.
  ssr: !IS_CAPACITOR_BUILD,
  devtools: { enabled: false },
  modules: ['@nuxt/ui', '@pinia/nuxt', 'nuxt-security'],
  // Nuxt Icon's server-bundled Iconify collections (used by @nuxt/ui's
  // <Icon> component) generate a Nitro cached-event-handler that calls
  // `createRequire(import.meta.url)` against a Rollup-injected shim.
  // In the `nuxt generate` prerender worker that shim resolves to a
  // bare `file:///_entry.js` with no real path, which crashes Node's
  // createRequire ("must be a file URL object...") — this only
  // reproduces during static generation, not `nuxt dev`/`build`.
  // serverBundle:false drops that handler entirely; <Icon> falls back
  // to fetching from the public Iconify API at runtime instead, which
  // is fine for a Capacitor app that already needs network access.
  icon: {
    serverBundle: false,
  },
  // `nuxt generate` (only used by the mobile:sync:*/mobile:build:bundled:*
  // scripts — the web/Vercel deploy uses `nuxt build`/SSR, never this) hard
  // crawls every discoverable route and hard-exits if any of them fail to
  // prerender. A couple of pages (marketplace/earnings, buyer-profile/view)
  // need a live user session to render and 404/500 when crawled anonymously
  // at build time — irrelevant for the native shell, which either runs in
  // remote mode (loads the live site, ignores this local output entirely)
  // or bundled mode (real navigation happens client-side post-hydration
  // with a real session, this static fallback HTML is never what's shown).
  // Without this the whole native build pipeline is blocked by pages that
  // were never meant to prerender standalone.
  nitro: {
    prerender: {
      failOnError: false,
    },
  },
  // Baseline security headers (security review 2026-10-19) — ported from
  // umu-website-integration's already resource-audited CSP (13/14 Oct
  // 2026), adjusted for this app's actual third-party usage (no Google/
  // Apple OAuth here — removed entirely, email/password + OTP only).
  // Only takes effect on the SSR/web build (`ssr: !IS_CAPACITOR_BUILD`
  // above): nuxt-security sets headers via Nitro middleware, which only
  // runs when there's a real server emitting the response. The native
  // shell in "remote" mode loads this same SSR deploy and gets the
  // headers; "bundled" mode serves static files from disk inside the
  // WebView with no HTTP layer to attach headers to — CSP coverage for
  // that build mode would need a <meta http-equiv> tag instead, not
  // attempted here (Needs confirmation whether bundled mode is still
  // used — capacitor.config.ts's REMOTE mode is the current build).
  // script-src DROPPED 'unsafe-inline' (security review finding #7,
  // 2026-11-15) on the mistaken premise that this app writes no inline
  // <script> anywhere, so nothing needed it. That's wrong regardless of
  // anything in this file: Nuxt's SSR output always inlines a hydration
  // payload script (`window.__NUXT__ = {...}`) in every response, and
  // with no 'unsafe-inline' AND no nonce entry to replace it, the browser
  // silently blocked that script on every page load — Vue never
  // hydrated, so no click handler anywhere in the app ever ran (found
  // 2026-11-18 chasing a cookie-banner "Accept all does nothing" report;
  // it affected every interactive element, not just that banner).
  // nuxt-security's own default config pairs dropping 'unsafe-inline'
  // with exactly this 'nonce-{{nonce}}' token - it auto-generates a
  // per-request nonce, attaches it to Nuxt's own inline scripts, and
  // substitutes it into this header to match (see
  // node_modules/nuxt-security/dist/runtime/nitro/plugins/40-cspSsrNonce.js).
  // Restoring that one entry (not 'unsafe-inline') keeps the Nov 15
  // hardening intact while letting the app actually run.
  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        // unpkg DROPPED (security/launch review finding #12, 2026-11-14):
        // Leaflet is self-hosted via npm/Vite now — see SearchDrawer.vue /
        // property/[id].vue / property-full/[id].vue's loadLeaflet.
        'script-src': ["'self'", "'nonce-{{nonce}}'", 'https://js.stripe.com'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://api.mapbox.com'],
        'style-src-attr': ["'unsafe-inline'"],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        // images.pexels.com/loremflickr.com: placeholder photos (buyer-
        // passport sample image, marketplace category thumbnails) — a gap
        // in the reference CSP this was ported from too, found via a full
        // grep of actual $fetch/img usage rather than assumed (2026-10-19).
        // BACKEND_ORIGIN: signed /files/... URLs (vault documents, passport
        // uploads) are served from the backend, not 'self' - missing here
        // meant every <img> pointed at one was silently CSP-blocked in the
        // bundled Capacitor build (nuxt-security injects this list as a
        // <meta http-equiv> tag during `nuxt generate`, ssg.meta:true by
        // default), even though connect-src/frame-src already allow it.
        // Reproduced on both iOS and Android TestFlight/Play builds
        // (2026-12-11): every vault file viewer attempt failed with
        // "Couldn't load this file" despite the signed URL itself being
        // valid.
        'img-src': [
          "'self'",
          'data:',
          'blob:',
          BACKEND_ORIGIN,
          'https://api.mapbox.com',
          'https://api.os.uk',
          'https://*.tile.openstreetmap.org',
          'https://images.pexels.com',
          'https://loremflickr.com',
        ],
        // api.postcodes.io: the postcode/place-suggestion autocomplete
        // used across search and onboarding — same missing-from-the-
        // reference-CSP gap as img-src above.
        //
        // events.mapbox.com DELIBERATELY left off (security/launch review
        // finding #10, 2026-11-14): Mapbox's own anonymous-usage telemetry
        // endpoint, not needed for tiles/styles (api.mapbox.com only).
        // Blocking it fails those background POSTs closed — fire-and-
        // forget by design, map still renders fine.
        'connect-src': [
          "'self'",
          BACKEND_ORIGIN,
          'https://api.stripe.com',
          'https://api.mapbox.com',
          'https://api.os.uk',
          'https://*.tile.openstreetmap.org',
          'https://api.postcodes.io',
        ],
        'frame-src': ["'self'", 'https://js.stripe.com', 'https://www.openstreetmap.org', BACKEND_ORIGIN],
        'worker-src': ["'self'", 'blob:'],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
      },
      crossOriginEmbedderPolicy: false,
      xFrameOptions: 'DENY',
      referrerPolicy: 'strict-origin-when-cross-origin',
      permissionsPolicy: {
        geolocation: ['self'],
        camera: ['self'],
        microphone: [],
      },
    },
  },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: 'UmovingU - Your Property Toolkit',
      meta: [
        { charset: 'utf-8' },
        {
          // Pinch-zoom is required for WCAG 1.4.4 (Resize Text / 200%
          // reflow) - it was previously locked (user-scalable=no,
          // maximum-scale=1) to dodge the iOS WebView stuck-zoom bug,
          // where focusing an input with font-size < 16px triggers an
          // auto-zoom that sometimes fails to un-zoom afterwards. Every
          // real <input>/<textarea> in the app is now audited to render
          // at >=16px, which removes the auto-zoom trigger, so zoom can
          // be re-enabled safely. maximum-scale=5 matches common mobile
          // guidance (enough headroom for low-vision users, not so much
          // that a stray pinch strands the layout).
          name: 'viewport',
          content:
            'width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes, viewport-fit=cover',
        },
        {
          name: 'description',
          content:
            'Your complete property toolkit—track progress, store documents, and connect with trusted trades in one place.',
        },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        {
          name: 'apple-mobile-web-app-status-bar-style',
          content: 'black-translucent',
        },
        { name: 'mobile-web-app-capable', content: 'yes' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
        },
      ],
    },
  },
  runtimeConfig: {
    // Absolute backend URL for server routes (the certificate). apiBase
    // below is already absolute in this app (never a dev-proxy relative
    // path), so this just mirrors it under the name the ported server
    // routes expect.
    backendBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3002',
    public: {
      // apiBase: the only literal kept unconditionally — pointing at
      // localhost in prod is a clear "this build was misconfigured"
      // signal rather than a silent empty value.
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3002',
      // Google + Apple OAuth removed — UMU uses email/password + OTP.
      // If social login is reintroduced, restore the devOnly() blocks
      // for googleClientId / appleClientId / appleRedirectUri and the
      // backend /auth/google + /auth/apple endpoints.
      stripeKey: devOnly(
        process.env.NUXT_PUBLIC_STRIPE_KEY,
        // Stripe TEST publishable key — safe to commit. Test mode
        // can only create test PaymentIntents, no real money moves.
        // Production sets NUXT_PUBLIC_STRIPE_KEY to a pk_live_* value.
        'pk_test_51RvzhKLR3oJsnvMf4gRG09EZsz4uX4VYt89aqLXTTAdFnphlHHVyfzHlkLyR6I5U0TSi8Su5H3gTaT0Yasza7t6K00h9dldDgB',
        'NUXT_PUBLIC_STRIPE_KEY',
      ),
      mapboxToken: process.env.NUXT_PUBLIC_MAPBOX_TOKEN || '',
      googleApiKey: process.env.NUXT_PUBLIC_GOOGLE_API_KEY || '',
      osApiKey: process.env.NUXT_PUBLIC_OS_API_KEY || '',
    },
  },
  components: true,
  // Strip console.* from production bundles. The dev server keeps them so
  // engineers can still see logs locally; only the prod build (and SSR
  // server build) is stripped. `debugger` is dropped too.
  vite: {
    esbuild: {
      drop:
        process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    },
  },
})
