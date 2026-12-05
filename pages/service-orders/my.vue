<template>
  <div class="mo-root mobile-container min-h-screen">
    <div class="mo-topbar">
      <button class="mo-back" @click="router.back()" aria-label="Back">‹</button>
      <div class="mo-top-title">My orders</div>
      <div style="width:24px" />
    </div>

    <div class="mo-body">
      <p class="mo-sub">Track your searches, surveys and valuations.</p>
      <div v-if="loading" class="mo-empty">Loading…</div>
      <div v-else-if="orders.length === 0" class="mo-empty">No orders yet.</div>
      <div v-else class="mo-list">
        <div v-for="o in orders" :key="o.id" class="mo-card">
          <div class="mo-card-top">
            <span class="mo-ref">{{ o.reference }}</span>
            <span class="mo-status">{{ statusLabel(o.status) }}</span>
          </div>
          <div class="mo-items">
            <span v-for="(item, i) in o.items" :key="i">{{ item.name }}</span>
          </div>
          <div class="mo-meta">{{ o.propertyAddress }}, {{ o.postcode }}</div>
          <div class="mo-meta">{{ o.quoteOnly ? 'Quote required' : gbp(o.totalAmountPence) }} · {{ formatDate(o.createdAt) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useServiceOrders } from '~/composables/useServiceOrders'

const router = useRouter()
const { listMyOrders } = useServiceOrders()
const orders = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    orders.value = await listMyOrders()
  } finally {
    loading.value = false
  }
})

function gbp(pence) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(pence / 100)
}
function formatDate(d) {
  return new Date(d).toLocaleDateString('en-GB')
}
function statusLabel(status) {
  return (
    {
      pending_payment: 'Awaiting payment',
      quote_requested: 'Quotation requested',
      paid: 'Order received',
      submitted_to_supplier: 'Sent to supplier',
      fulfilled: 'Report received',
      cancelled: 'Cancelled',
    }[status] || status
  )
}
</script>

<style scoped>
.mo-root { background: #faf9f6; }
.mo-topbar { display: flex; align-items: center; gap: 12px; padding: 16px; background: #fff; }
.mo-back { font-size: 28px; background: none; border: none; color: #231d45; cursor: pointer; line-height: 1; }
.mo-top-title { flex: 1; font-weight: 800; color: #231d45; font-size: 16px; text-align: center; }
.mo-body { padding: 16px; }
.mo-sub { font-size: 13px; color: #6b7089; margin: 0 0 16px; }
.mo-empty { font-size: 14px; color: #6b7089; padding: 24px 0; text-align: center; }
.mo-list { display: flex; flex-direction: column; gap: 12px; }
.mo-card { background: #fff; border: 1px solid #f0f2f5; border-radius: 14px; padding: 14px; }
.mo-card-top { display: flex; justify-content: space-between; margin-bottom: 8px; }
.mo-ref { font-weight: 800; color: #231d45; font-size: 13px; }
.mo-status { font-weight: 700; color: #00726c; font-size: 12px; }
.mo-items { display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: #4a4b52; margin-bottom: 8px; }
.mo-meta { font-size: 12px; color: #6b7089; }
</style>
