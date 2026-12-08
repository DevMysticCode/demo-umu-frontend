<template>
  <div class="mobile-container passport-page bg-umu-gradient">
    <div class="passport-header">
      <AppHeader
        title="Passport"
        :showBack="true"
        back-to="/dashboard"
        right="profile"
        :show-tour="true"
        :tour-disabled="sectionsLoading || steps.length === 0"
        @tour="openTour"
      />

      <SegmentedSwitch
        v-model="selectedRole"
        :options="roleOptions"
        @update:modelValue="onRoleSwitch"
      />
    </div>

    <div class="passport-content">
      <!-- ── Premium Passport hero — book on left, dashboard on right ── -->
      <div class="pp-hero">
        <div class="pp-hero-glow" />
        <div class="pp-hero-top">
          <div class="pp-hero-book">
            <PassportCard
              :line1="passportAddress.line1"
              :line2="passportAddress.line2"
              :type="passportType"
            />
          </div>
          <div class="pp-hero-info">
            <div class="pp-hero-eyebrow">Property Passport</div>
            <div class="pp-hero-addr-row">
              <div class="pp-hero-addr-text">
                <div class="pp-hero-addr-l1">{{ passportAddress.line1 }}</div>
                <div class="pp-hero-addr-l2">{{ passportAddress.line2 }}</div>
              </div>
              <button class="pp-hero-switch" @click="showPropertiesModal = true">
                <OPIcon name="caretDown" class="w-[16px] h-[16px]" />
              </button>
            </div>
            <div class="pp-hero-stats">
              <div class="pp-hero-stat">
                <div class="pp-hero-stat-val">{{ heroHsScore }}</div>
                <div class="pp-hero-stat-lbl">HS</div>
              </div>
              <div class="pp-hero-stat">
                <div class="pp-hero-stat-val">{{ heroDocsCount }}</div>
                <div class="pp-hero-stat-lbl">Docs</div>
              </div>
              <div class="pp-hero-stat">
                <div class="pp-hero-stat-val">{{ heroSectionsLabel }}</div>
                <div class="pp-hero-stat-lbl">Sections</div>
              </div>
              <!-- <div class="pp-hero-stat">
                <div class="pp-hero-stat-val pp-hero-stat-val--ready">
                  {{ heroReadyPct }}
                </div>
                <div class="pp-hero-stat-lbl">Ready</div>
              </div> -->
            </div>
          </div>
        </div>

        <!-- ── Progress, readiness and the action row all span the hero's
             full width (client feedback, 2026-10-06: these used to live
             inside the narrow info column beside the book cover, which
             left a tall empty gap under the book once it ran out and
             forced "Match to Buyers" onto its own second row even though
             there was room for all three buttons on one). ── -->
        <div class="pp-hero-dash">
          <div class="pp-hero-dash-row">
            <span class="pp-hero-dash-label">Passport progress</span>
            <span class="pp-hero-dash-pct">{{ overallProgress }}%</span>
          </div>
          <div class="pp-hero-dash-bar">
            <div
              class="pp-hero-dash-fill"
              :style="{ width: safeProgress + '%' }"
            >
              <OPIcon name="progressMan" class="pp-hero-dash-man" />
            </div>
          </div>
          <div class="pp-hero-dash-issued">
            <span class="pp-hero-dash-dot" />
            Passport issued
          </div>
        </div>

        <!-- ── Publish-readiness bar — separate from overall completion
             above: this tracks only the disclosures required before the
             passport can go public, so it can hit 100% well before the
             passport itself is fully filled in. ── -->
        <button
          v-if="readiness && !readiness.canPublish"
          type="button"
          class="pp-hero-dash pp-hero-dash--ready"
          @click="openReadinessChecklist"
        >
          <div class="pp-hero-dash-row">
            <span class="pp-hero-dash-label">Ready to publish</span>
            <span class="pp-hero-dash-pct">{{ readiness.readinessPct }}%</span>
          </div>
          <div class="pp-hero-dash-bar">
            <div
              class="pp-hero-dash-fill pp-hero-dash-fill--ready"
              :style="{ width: readiness.readinessPct + '%' }"
            />
          </div>
          <div class="pp-hero-dash-issued pp-hero-dash-issued--ready">
            {{ readiness.missingBlockers.length }}
            required {{ readiness.missingBlockers.length === 1 ? 'question' : 'questions' }}
            left before you can publish - tap to see them
            <OPIcon name="caretRight" class="w-[10px] h-[10px]" />
          </div>
        </button>

        <!-- ── Collaborators + Publish + Match to Buyers, one row (client
             History handoff, 2026-09-25; widened to a single row of three
             on 2026-10-06 now this block has the hero's full width to work
             with). Button relabelled from "Manage visibility" to
             Publish/Unpublish — client feedback: the old label didn't
             signal that this is how you actually publish the passport.
             Underlying mechanism (togglePublish/PublishPassportDrawer,
             openMatchDrawer) is unchanged; only the label and
             placement/framing moved. ── -->
        <div class="pp-action-row">
          <button
            class="pp-action-btn pp-action-outline"
            @click="openCollaboratorModal"
          >
            <OPIcon name="matchToBuyers" class="w-[15px] h-[15px]" />
            {{ collaborators.length }} {{ collaborators.length === 1 ? 'Collaborator' : 'Collaborators' }}
          </button>
          <button
            class="pp-action-btn pp-action-primary"
            :class="{ 'pp-action-loading': publishLoading }"
            :disabled="publishLoading"
            @click="onPublishClick"
          >
            <OPIcon name="published" class="w-[15px] h-[15px]" />
            {{ isPublished ? 'Unpublish' : 'Publish' }}
          </button>
          <button
            class="pp-action-btn pp-action-outline"
            @click="openMatchDrawer"
          >
            <OPIcon name="matchToBuyers" class="w-[15px] h-[15px]" />
            Match to Buyers
            <span v-if="matchedBuyers.length" class="pp-action-badge">{{
              matchedBuyers.length
            }}</span>
          </button>
        </div>
      </div>

      <!-- ── Sub-tabs ── -->
      <div class="pp-subtabs">
        <button
          :class="['pp-subtab', activeTab === 'sections' ? 'active' : '']"
          @click="setTab('sections')"
        >
          <OPIcon name="sections3d" class="w-[14px] h-[14px]" />
          Sections
        </button>
        <button
          :class="['pp-subtab', activeTab === 'street' ? 'active' : '']"
          @click="setTab('street')"
        >
          <OPIcon name="street3d" class="w-[14px] h-[14px]" />
          Street
        </button>
        <button
          :class="['pp-subtab', activeTab === 'vault' ? 'active' : '']"
          @click="setTab('vault')"
        >
          <OPIcon name="vault3d" class="w-[14px] h-[14px]" />
          Vault
          <span v-if="vaultStoredCount" class="pp-subtab-badge">{{ vaultStoredCount }}</span>
        </button>
        <button
          :class="['pp-subtab', activeTab === 'history' ? 'active' : '']"
          @click="setTab('history')"
        >
          <OPIcon name="timeline3d" class="w-[14px] h-[14px]" />
          History
          <span v-if="historyCount" class="pp-subtab-badge">{{ historyCount }}</span>
        </button>
      </div>

      <!-- Sections tab -->
      <div v-if="activeTab === 'sections'">
        <!-- List / Map sub-toggle -->
        <div class="view-toggle">
          <SegmentedSwitch v-model="viewMode" :options="viewOptions" />
        </div>

        <!-- Pick up where you left off — works for both list and map view -->
        <button
          v-if="resumeTarget"
          class="pp-resume-cta"
          @click="goToResume"
        >
          <span class="pp-resume-ic"><img src="/op-icons/misc/continueWhereYouLeft.png" alt="" loading="lazy" /></span>
          <span class="pp-resume-text">
            <span class="pp-resume-title">Pick up where you left off</span>
            <span class="pp-resume-sub">{{ resumeSubtitle }}</span>
          </span>
          <span class="pp-resume-chev">›</span>
        </button>

        <!-- Previously this area just rendered nothing while loading or if
             sections came back empty, with zero indication to the owner of
             what was happening or why (real user report, 2 Oct 2026 - the
             actual bug was the dashboard sending people to a passport with
             no sections at all, now fixed at the source in
             middleware/passport-type.ts, but this still covers any other
             way someone could land here mid-load or on a genuinely empty
             passport, e.g. a direct link or a slow connection). -->
        <div v-if="sectionsLoading" class="pp-sections-loading">
          <div class="pp-spinner" />
          <p>Loading your passport sections…</p>
        </div>
        <div v-else-if="steps.length === 0" class="pp-sections-empty">
          <div style="width: 40px; height: 40px; margin: 0 auto 10px"><img src="/op-icons/misc/fileCabinet.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain;display:block" /></div>
          <p class="pp-sections-empty-title">No sections yet</p>
          <p class="pp-sections-empty-sub">
            This can happen if your passport setup didn't finish. Try reloading this page -
            if sections still don't appear, contact support and we'll sort it out.
          </p>
          <button type="button" class="pp-sections-empty-retry" @click="loadPassport(route.params.id)">Try again</button>
        </div>
        <div v-else-if="viewMode === 'list'" class="steps-list">
          <div
            v-if="steps.some((s) => s.key === 'searches' || s.key === 'surveys')"
            class="pp-my-orders-link"
          >
            <button type="button" @click="router.push('/service-orders/my')">My searches &amp; surveys requests →</button>
          </div>
          <div
            v-for="step in steps"
            :key="step.id"
            class="step-card"
            :data-tour-section="step.id"
            @click="navigateToStep(step.id)"
           role="button" tabindex="0" @keydown.enter="navigateToStep(step.id)" @keydown.space.prevent="navigateToStep(step.id)">
            <div class="step-icon-container">
              <div class="step-icon-bg">
                <OPIcon :name="step.key" class="w-[80px] h-[80px]" />
              </div>
            </div>
            <div class="step-info">
              <h3 class="step-title">{{ toSmartTitleCase(step.title) }}</h3>
              <p class="step-points">
                {{ getStepPoints(step) }} points earned so far
              </p>
              <div class="step-counts">
                <span class="step-count-pill step-count-docs">
                  <img src="/op-icons/misc/paperClip.png" alt="" loading="lazy" />
                  {{ getStepDocs(step).done }}/{{ getStepDocs(step).total }}
                  docs
                </span>
                <span class="step-count-pill step-count-q">
                  <img src="/op-icons/misc/question.png" alt="" loading="lazy" />
                  {{ getStepQuestions(step).done }}/{{
                    getStepQuestions(step).total
                  }}
                  questions
                </span>
              </div>
              <div
                v-if="getStepExpiringDoc(step)"
                class="step-expiry"
                @click.stop="navigateToStep(step.id)"
               role="button" tabindex="0" @keydown.enter="navigateToStep(step.id)" @keydown.space.prevent="navigateToStep(step.id)">
                ⚠ {{ getStepExpiringDoc(step).label }}
              </div>
              <div class="step-progress">
                <div class="progress-bar small">
                  <div
                    class="progress-fill"
                    :style="{ width: step.progress + '%' }"
                  ></div>
                </div>
                <span class="progress-percentage">{{ step.progress }}%</span>
              </div>
            </div>
            <button class="step-arrow">
              <OPIcon name="caretRight" class="w-[13px] h-[13px]" />
            </button>
          </div>
        </div>

        <PassportMapView v-else />
      </div>

      <!-- Street tab -->
      <div v-if="activeTab === 'street'" class="pp-tab-content">
        <p class="pp-vm-header">
          See who else on your street has started a Property Passport.
        </p>

        <div v-if="streetProperties.length" class="pp-street-list">
          <div
            v-for="sp in streetProperties"
            :key="sp.id"
            class="pp-street-row"
            @click="navigateToProperty(sp.id)"
           role="button" tabindex="0" @keydown.enter="navigateToProperty(sp.id)" @keydown.space.prevent="navigateToProperty(sp.id)">
            <div class="pp-street-icon">
              <img src="/op-icons/homescore/house.png" alt="" loading="lazy" />
            </div>
            <div style="flex: 1; min-width: 0">
              <div class="pp-street-addr">{{ sp.addressLine1 }}</div>
              <div class="pp-street-meta">
                <span v-if="sp.propertyType">{{ sp.propertyType }}</span>
                <span
                  v-if="sp.epcRating"
                  class="pp-street-epc"
                  :style="{ background: epcColor(sp.epcRating) }"
                  >EPC {{ sp.epcRating }}</span
                >
              </div>
            </div>
            <span v-if="sp.isPublished" class="pp-street-badge published"
              >✓ Published</span
            >
            <span v-else-if="sp.hasPassport" class="pp-street-badge started"
              >In progress</span
            >
            <span v-else class="pp-street-badge none">Not started</span>
          </div>
        </div>
        <div v-else class="pp-empty">
          <div style="width: 40px; height: 40px; margin: 0 auto 8px"><img src="/op-icons/investment/housesCluster.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain;display:block" /></div>
          <p>No other properties found on this street yet.</p>
        </div>

        <div v-if="streetStats" class="pp-street-stats">
          <div class="pp-stats-title">
            {{ passportAddress.line2 }} - Street Overview
          </div>
          <div class="pp-stats-grid">
            <div class="pp-stat brand">
              <div class="pp-stat-val">{{ streetStats.published }}</div>
              <div class="pp-stat-lbl">Passports published</div>
            </div>
            <div class="pp-stat green">
              <div class="pp-stat-val">{{ streetStats.notStarted }}</div>
              <div class="pp-stat-lbl">Not yet started</div>
            </div>
            <div v-if="streetStats.avgEpc" class="pp-stat amber">
              <div class="pp-stat-val">{{ streetStats.avgEpc }}</div>
              <div class="pp-stat-lbl">Average EPC rating</div>
            </div>
            <div v-if="streetStats.avgPrice" class="pp-stat grey">
              <div class="pp-stat-val">
                £{{ Math.round(streetStats.avgPrice / 1000) }}k
              </div>
              <div class="pp-stat-lbl">Avg. estimated value</div>
            </div>
          </div>
          <div class="pp-street-tip">
            💡 <strong>You're ahead of your street.</strong> Sellers with a
            passport typically accept offers <strong>18 days faster</strong>.
          </div>
        </div>
        <div style="height: 80px" />
      </div>

      <!-- Buyers tab -->
      <!-- Vault tab — sections with per-section public/private toggle -->
      <div v-if="activeTab === 'vault'" class="pp-tab-content">
        <div class="pp-vault-tiles">
          <NuxtLink :to="`/vault/${route.params.id}`" class="pp-vault-tile">
            <span class="pp-vault-tile-icon"><img src="/op-icons/investment/house.png" alt="" loading="lazy" /></span>
            <span class="pp-vault-tile-label">Property documents</span>
            <span class="pp-vault-tile-sub">Documents related to this property</span>
          </NuxtLink>
          <NuxtLink :to="`/vault/${route.params.id}?scope=private`" class="pp-vault-tile">
            <span class="pp-vault-tile-icon"><img src="/op-icons/investment/padlock.png" alt="" loading="lazy" /></span>
            <span class="pp-vault-tile-label">My private documents</span>
            <span class="pp-vault-tile-sub">Personal documents, visible only to you</span>
          </NuxtLink>
          <NuxtLink :to="`/vault/${route.params.id}?scope=records`" class="pp-vault-tile">
            <span class="pp-vault-tile-icon"><img src="/op-icons/misc/fileCabinet.png" alt="" loading="lazy" /></span>
            <span class="pp-vault-tile-label">Home records</span>
            <span class="pp-vault-tile-sub">Files you've uploaded while answering questions</span>
          </NuxtLink>
        </div>
        <NuxtLink :to="`/vault/${route.params.id}?scope=shared`" class="pp-vault-shared-row">
          <span class="pp-vault-tile-icon"><img src="/op-icons/profile/collaborators.jpeg" alt="" loading="lazy" /></span>
          <span style="flex:1">Shared with me</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px;color:#c1c5d0"><polyline points="9 18 15 12 9 6" /></svg>
        </NuxtLink>

        <div class="vault-legend-t" style="margin:22px 0 10px">Section visibility</div>
        <div v-if="vaultLoading" class="pp-empty">
          <div style="width: 36px; height: 36px; margin: 0 auto 8px"><img src="/op-icons/misc/fileCabinet.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain;display:block" /></div>
          <p>Loading your vault…</p>
        </div>

        <template v-else-if="vaultSections.length === 0">
          <div class="pp-empty">
            <div style="width: 40px; height: 40px; margin: 0 auto 8px"><img src="/op-icons/misc/fileCabinet.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain;display:block" /></div>
            <p>Your vault is empty</p>
            <p style="font-size: 0.7188rem; margin-top: 6px; color: #94a3b8">
              As you complete sections, your documents are stored here -
              and you choose which are private and which publish with your
              passport.
            </p>
          </div>
        </template>

        <template v-else>
          <div class="vault-legend">
            <div class="vault-legend-t">Private or public?</div>
            <div class="vault-legend-row">
              <span class="vault-legend-ico private"><img src="/op-icons/investment/padlock.png" alt="" loading="lazy" /></span>
              <div>
                <b>Private</b> - only you. Kept out of the passport when you
                publish - for personal documents you're not required to
                disclose.
              </div>
            </div>
            <div class="vault-legend-row">
              <span class="vault-legend-ico public"><img src="/op-icons/misc/globe.png" alt="" loading="lazy" /></span>
              <div>
                <b>Public</b> - published with your passport. Visible to
                everyone once you publish (it doesn't go to anyone before
                then).
              </div>
            </div>
          </div>

          <div class="vault-count">
            {{ vaultStoredCount }} section{{ vaultStoredCount === 1 ? '' : 's' }} stored
          </div>

          <div
            v-for="s in completedVaultSections"
            :key="s.id"
            class="vault-row"
            :class="(s.visibility || 'PUBLIC').toLowerCase()"
          >
            <div class="vault-ico"><img :src="sectionIcon(s.key, s.imageKey)" alt="" loading="lazy" /></div>
            <div class="vault-info">
              <div class="vault-name">{{ s.title }}</div>
              <div class="vault-vis-meta">
                {{
                  s.visibility === 'PRIVATE'
                    ? 'Completed · Private - only you. Not included when you publish.'
                    : 'Completed · Public - published with your passport when you go live.'
                }}
              </div>
            </div>
            <div class="vis-seg">
              <span
                class="vis-opt private"
                :class="{ on: s.visibility === 'PRIVATE' }"
                @click="setVisibility(s, 'PRIVATE')"
              ><img src="/op-icons/investment/padlock.png" alt="" class="inline-ic" loading="lazy" /> Private</span>
              <span
                class="vis-opt public"
                :class="{ on: s.visibility !== 'PRIVATE' }"
                @click="setVisibility(s, 'PUBLIC')"
              ><img src="/op-icons/misc/globe.png" alt="" class="inline-ic" loading="lazy" /> Public</span>
            </div>
          </div>
        </template>
        <div style="height: 80px" />
      </div>

      <!-- History tab — replaces the old sale-stage Timeline (client handoff,
           2026-09-25). A dated record of what was added or changed, who made
           the change and what needs your attention — never described as
           immutable/block-stamped, and never implies a sale-transaction
           stage (a passport can exist and evolve for years before a sale). -->
      <div v-if="activeTab === 'history'" class="pp-tab-content">
        <div class="hist-intro">
          <h3>Passport history</h3>
          <p>A dated record of what was added or changed, who made the change and what needs your attention.</p>
        </div>

        <div class="hist-filters" role="group" aria-label="Filter history">
          <button
            v-for="f in historyFilters"
            :key="f.key"
            type="button"
            :class="['hist-filter', historyCategory === f.key ? 'on' : '']"
            @click="setHistoryCategory(f.key)"
          >
            {{ f.label }}
          </button>
        </div>

        <div v-if="allFlags.length" class="hist-panel hist-panel--attention">
          <h3>Needs your attention</h3>
          <div v-for="f in allFlags" :key="f.id" class="hist-todo">
            <span class="hist-todo-icon">!</span>
            <div>
              <b>{{ f.title }}</b>
              <small>{{ f.statusLabel }}</small>
            </div>
            <button v-if="f.kind === 'action'" class="hist-link" type="button" @click="openAction(f.source)">View →</button>
          </div>
        </div>

        <div v-if="historyLoading && historyEvents.length === 0" class="pp-empty">
          <p>Loading history…</p>
        </div>

        <div v-else-if="historyEvents.length === 0" class="pp-empty" style="margin: 0 18px">
          No {{ historyCategory === 'all' ? 'activity' : historyFilterLabel }} yet.
        </div>

        <template v-else>
          <div v-for="group in groupedHistory" :key="group.label">
            <div class="hist-day">{{ group.label }}</div>
            <article v-for="e in group.events" :key="e.id" class="hist-item">
              <div class="hist-dot" :class="eventDisplay(e).dotClass">{{ eventDisplay(e).icon }}</div>
              <div class="hist-entry">
                <div class="hist-entry-top">
                  <b>{{ eventDisplay(e).title }}</b>
                  <span class="hist-time">{{ formatHistoryTime(e.occurredAt) }}</span>
                </div>
                <div class="hist-by">{{ eventDisplay(e).actorLabel }}</div>
                <button class="hist-view" type="button" @click="openHistoryEvent(e)">
                  {{ eventDisplay(e).isAction ? 'View action →' : 'View change →' }}
                </button>
              </div>
            </article>
          </div>

          <button
            v-if="historyHasMore"
            type="button"
            class="hist-loadmore"
            :disabled="historyLoading"
            @click="fetchHistory(false)"
          >
            {{ historyLoading ? 'Loading…' : 'Load more' }}
          </button>
        </template>
        <div style="height: 80px" />
      </div>
    </div>

    <!-- History event/action detail drawer -->
    <BaseDrawer :model-value="historyDrawerOpen" :title="historyDrawerTitle" @update:model-value="closeHistoryDrawer">
      <div v-if="historyDrawerLoading" class="pp-empty"><p>Loading…</p></div>
      <template v-else-if="historyDrawerAction">
        <p>{{ historyDrawerAction.explanation }}</p>
        <div v-if="historyDrawerAction.suggestedSteps?.length" class="hist-steps">
          <small>YOUR NEXT STEPS</small>
          <label v-for="(step, i) in historyDrawerAction.suggestedSteps" :key="i">
            <input type="checkbox" disabled />
            {{ step }}
          </label>
        </div>
        <div class="hist-row"><span>Status</span><b>{{ historyDrawerAction.status }}</b></div>
        <div class="hist-row"><span>Who can see this</span><b>Private passport</b></div>
        <button
          v-if="historyDrawerAction.status === 'OPEN' || historyDrawerAction.status === 'REOPENED'"
          class="hist-primary"
          type="button"
          @click="markActionAddressed(historyDrawerAction.id)"
        >
          Mark as addressed
        </button>
        <p class="hist-fineprint">Addressed means you've taken a step — it does not certify legal compliance.</p>
      </template>
      <template v-else-if="historyDrawerEvent">
        <div class="hist-row"><span>Section</span><b>{{ formatSectionLabel(historyDrawerEvent.sectionId) }}</b></div>

        <template v-if="historyDrawerEvent.eventType === 'COLLABORATOR_SCOPE_CHANGED' || historyDrawerEvent.eventType === 'COLLABORATOR_INVITE_SENT'">
          <div v-if="historyDrawerEvent.beforeRef !== undefined" class="hist-record">
            <small>PREVIOUS</small>
            <div v-for="row in formatObjectRef(historyDrawerEvent.eventType, historyDrawerEvent.beforeRef)" :key="row.label" class="hist-scope-row">
              <span>{{ row.label }}</span><b>{{ row.value }}</b>
            </div>
          </div>
          <div class="hist-record">
            <small>NEW</small>
            <div v-for="row in formatObjectRef(historyDrawerEvent.eventType, historyDrawerEvent.afterRef)" :key="row.label" class="hist-scope-row">
              <span>{{ row.label }}</span><b>{{ row.value }}</b>
            </div>
          </div>
        </template>
        <template v-else>
          <div v-if="historyDrawerEvent.beforeRef !== undefined" class="hist-record">
            <small>PREVIOUS</small>
            <strong>{{ formatRef(historyDrawerEvent.beforeRef) }}</strong>
          </div>
          <div class="hist-record">
            <small>{{ historyDrawerEvent.afterRef ? 'NEW' : 'VALUE' }}</small>
            <strong>{{ formatRef(historyDrawerEvent.afterRef) }}</strong>
          </div>
        </template>

        <div class="hist-row"><span>Changed by</span><b>{{ eventDisplay(historyDrawerEvent).actorLabel }}</b></div>
        <div class="hist-row"><span>Source</span><b>{{ historyDrawerEvent.sourceType || 'System' }}</b></div>
        <div class="hist-row"><span>Who can see this</span><b>Private passport</b></div>
        <button
          v-if="historyDrawerEvent.linkedAction"
          class="hist-primary"
          type="button"
          @click="openAction(historyDrawerEvent.linkedAction)"
        >
          View linked action →
        </button>
      </template>
    </BaseDrawer>

    <!-- Add Collaborator Modal -->
    <AddCollaboratorModal
      v-model:show="showCollaboratorModal"
      :passport-id="route.params.id"
      :is-owner="isOwner"
      @added="handleCollaboratorAdded"
      @removed="handleCollaboratorRemoved"
    />

    <!-- Your Properties Modal -->
    <YourPropertiesModal
      :show="showPropertiesModal"
      :current-id="route.params.id"
      @close="showPropertiesModal = false"
      @select="switchPassport"
    />

    <!-- Guided tour — auto-runs once, replays from the "?" in AppHeader -->
    <OnboardingTour
      ref="passportTourRef"
      :steps="passportTourSteps"
      storage-key="umu_tour_passportview_v1"
      :ready="!founderPopupDue && !leavingPage"
    />

    <!-- Founding Homeowner congrats, shown a beat after landing here from a
         just-completed claim - see useFounderCelebration. -->
    <FoundingMemberModal
      v-if="founderCelebration"
      v-model="showFounderModal"
      :number-label="founderCelebration.numberLabel"
      :passport-path="`/passportview/${route.params.id}`"
      :certificate-path="founderCelebration.certificatePath"
      :first-claim="founderCelebration.firstClaim"
      stay-on-page
    />

    <!-- Match-to-Buyers drawer + buyer detail drawer -->
    <MatchedBuyersDrawer
      :open="matchDrawerOpen"
      :buyers="matchedBuyers"
      @close="matchDrawerOpen = false"
      @select="onBuyerSelect"
    />
    <BuyerDetailDrawer
      :buyer="selectedBuyer"
      @close="selectedBuyer = null"
      @action="onBuyerAction"
    />
    <BuyerActionDrawer
      :kind="buyerActionKind"
      :buyer="buyerActionTarget"
      :property-id="propertyId"
      :passport-id="route.params.id"
      @close="buyerActionKind = null"
      @done="onBuyerActionDone"
    />

    <!-- Publish confirmation drawer -->
    <PublishPassportDrawer
      :open="publishDrawerOpen"
      :submitting="publishLoading"
      :readiness="readiness"
      :public-sections="publicSections"
      @close="publishDrawerOpen = false"
      @publish="onPublishConfirm"
      @go-to-question="onGoToChecklistItem"
    />

    <!-- Bottom navigation bar — keeps the passportview consistent with the
         rest of the authed app surfaces. Extra padding above is added on
         the page wrapper so the last card isn't hidden behind the bar. -->
    <BottomNav />
  </div>
</template>

<script setup>
// import { usePassportSteps } from '~/composables/usePassportSteps'
import PassportMapView from '@/components/passport-view/PassportMapView.vue'
import AppHeader from '@/components/core/AppHeader.vue'
import PassportCard from '@/components/passport-view/PassportCard.vue'
import OPIcon from '~/components/ui/OPIcon.vue'
import SegmentedSwitch from '@/components/core/SegmentedSwitch.vue'
import BottomNav from '~/components/core/BottomNav.vue'
import AddCollaboratorModal from '@/components/modals/AddCollaboratorModal.vue'
import YourPropertiesModal from '@/components/modals/YourPropertiesModal.vue'
import MatchedBuyersDrawer from '~/components/passport/MatchedBuyersDrawer.vue'
import BuyerDetailDrawer from '~/components/passport/BuyerDetailDrawer.vue'
import BuyerActionDrawer from '~/components/passport/BuyerActionDrawer.vue'
import PublishPassportDrawer from '~/components/passport/PublishPassportDrawer.vue'
import BaseDrawer from '~/components/ui/BaseDrawer.vue'
import OnboardingTour from '~/components/ui/OnboardingTour.vue'
import FoundingMemberModal from '~/components/claim/FoundingMemberModal.vue'

// Guided tour — auto-runs once per browser, replays from the "?" button.
const passportTourRef = ref(null)
import { usePassportRuntime } from '~/composables/usePassportRuntime'
import { usePassportCollaborators } from '~/composables/usePassportCollaborators'
import { usePathways } from '~/composables/usePathways'
import { onMounted, ref, computed, watch } from 'vue'
import { toSmartTitleCase } from '~/utils/titleCase'
import { sectionTourBody } from '~/utils/passportSectionTourCopy'

definePageMeta({
  middleware: ['auth', 'passport-type'],
})

const { steps, loading: sectionsLoading, loadPassport, loadAccess, isOwner } = usePassportRuntime()

// Fixed chrome steps, always present. Each real passport section gets its
// own step too (see sectionTourSteps below) - generated from the loaded
// data (title/subtitle) rather than hardcoded, so it stays correct as
// sections are added/renamed and covers whichever ones this passport
// actually has. Sections load well after the rest of the page (a separate
// GET /passport/:id/sections round-trip that only starts after this page's
// own onMounted finishes an earlier passport-type probe, so
// usePassportRuntime's `loading` alone is still false for that entire gap
// too), so the "?" button in AppHeader is disabled via
// :tour-disabled="sectionsLoading || steps.length === 0" until sections
// have actually landed - starting the tour before then would either
// spotlight nothing for those
// steps or (per OnboardingTour's forward-only skip logic) silently drop
// them from that run entirely.
const passportTourSteps = computed(() => [
  {
    selector: '.pp-hero',
    title: 'Your Property Passport',
    body: 'This card shows your address, the live HomeScore, document count and overall progress at a glance.',
  },
  {
    selector: '.pp-resume-cta',
    title: 'Pick up where you left off',
    body: 'Tap here anytime to jump straight back to the next task waiting for you.',
  },
  {
    selector: '.pp-action-row',
    title: 'Collaborators, publish, match buyers',
    body: 'Add collaborators who can help fill this in, publish so anyone can view your verified record, or match to verified buyers directly.',
  },
  {
    selector: '.pp-subtabs',
    title: 'Sections, Street, Buyers',
    body: 'Three tabs: complete your sections, see how you compare to your street, and review matched buyers.',
  },
  ...sectionTourSteps.value,
  {
    selector: '.view-toggle',
    title: 'List or Map view',
    body: 'Tap the map view for an isometric tour through every section of your Passport.',
  },
])
const sectionTourSteps = computed(() =>
  steps.value.map((s) => ({
    selector: `[data-tour-section="${s.id}"]`,
    title: toSmartTitleCase(s.title),
    body: sectionTourBody(s),
  })),
)
const { getCollaborators } = usePassportCollaborators()
const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

// Collaborator state
const collaborators = ref([])
const showCollaboratorModal = ref(false)
const showPropertiesModal = ref(false)

const passportAddress = ref({ line1: '', line2: '' })
// Passport type drives the cover art shown in the hero (SELLER → umu-passport,
// LANDLORD → landlordPassport). Set once the passport loads.
const passportType = ref('SELLER')
const isPublished = ref(false)
const publishLoading = ref(false)
// Publish-readiness — null until first loaded. Separate from overall
// completion (overallProgress below): only tracks the disclosures required
// before a buyer can be charged for this passport.
const readiness = ref(null)
const propertyHomeScore = ref(null)

// Resume state — populated by GET /passport/:id/resume on mount and after
// every save / publish toggle so the "Pick up where you left off" CTA stays
// in sync with backend completion state.
const resumeTarget = ref(null)
const resumeTaskTitle = ref('')

// Tab state
const activeTab = ref('sections')
const viewMode = ref('list')
const viewOptions = [
  { label: 'List', value: 'list', icon: 'list' },
  { label: 'Map', value: 'map', icon: 'map' },
]
const propertyId = ref(null)

// Founding Homeowner congrats popup, for a claim that just completed and
// redirected here - see useFounderCelebration.
const { takePending: takePendingFounderCelebration, peekPending: peekPendingFounderCelebration } = useFounderCelebration()
const founderCelebration = ref(null)
const showFounderModal = ref(false)

// The tour and the Founding Homeowner popup must never be open together.
// True from landing here after a claim until the popup has been closed;
// the tour's auto-start waits for it. Set during setup, not in onMounted,
// so it's known before OnboardingTour mounts.
const founderPopupDue = ref(
  import.meta.client && peekPendingFounderCelebration(String(route.params.id)),
)
let founderPopupTimer

function showFounderPopup() {
  if (founderPopupDue.value) showFounderModal.value = true
}

// The "?" button. The tour takes over from an open popup; a popup that
// hasn't appeared yet waits for the tour to end.
function openTour() {
  clearTimeout(founderPopupTimer)
  showFounderModal.value = false
  passportTourRef.value?.start?.()
}

watch(showFounderModal, (open) => {
  if (!open) founderPopupDue.value = false
})

// "View certificate now" closes the popup while navigating away; without this
// the tour would start on the page being left.
const leavingPage = ref(false)
onBeforeRouteLeave(() => {
  leavingPage.value = true
})

// Street data
const streetProperties = ref([])
const streetStats = ref(null)

// Buyer data
const matchedBuyers = ref([])
const buyersTotal = ref(0)

onMounted(async () => {
  // A just-completed claim redirected here with a pending celebration -
  // show it a beat after landing rather than the instant the page mounts.
  const pending = takePendingFounderCelebration(String(route.params.id))
  if (pending) {
    founderCelebration.value = pending
    founderPopupTimer = setTimeout(showFounderPopup, 1500)
  }

  // Quickly probe the passport type so we can hand landlord passports off
  // to the dedicated landlord view before we kick off the heavy seller-side
  // data loaders below.
  try {
    const token =
      typeof window !== 'undefined' ? getToken() : null
    const probe = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (probe?.type === 'LANDLORD') {
      navigateTo(`/passportview/landlord/${route.params.id}`, { replace: true })
      return
    }
  } catch {
    /* fall through to normal seller load */
  }

  loadPassport(route.params.id)
  loadAccess(route.params.id)
  fetchReadiness()
  await loadCollaborators()
  try {
    const token =
      typeof window !== 'undefined' ? getToken() : null
    const passport = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    )
    passportAddress.value = {
      line1: passport.addressLine1 ?? '',
      line2: passport.postcode ?? '',
    }
    passportType.value = passport.type ?? 'SELLER'
    isPublished.value = passport.status === 'PUBLISHED'
    propertyId.value = passport.propertyId ?? null
    // Pre-fetch street + buyer data in background
    if (passport.propertyId) {
      fetchStreetData(passport.propertyId)
      fetchBuyerData(passport.propertyId)
      fetchPropertyHomeScore(passport.propertyId)
    }
    fetchResumeTarget()
  } catch (e) {
    console.error('Failed to load passport address', e)
  }
})

async function fetchResumeTarget() {
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    const r = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/resume`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    resumeTarget.value = r?.target ?? null
    if (resumeTarget.value) {
      // Look up the task title from local steps so the subtitle is friendly.
      for (const s of steps.value) {
        const t = s.tasks?.find((x) => x.id === resumeTarget.value.taskId)
        if (t) {
          resumeTaskTitle.value = `${s.title} · ${t.title || 'Continue'}`
          break
        }
      }
    } else {
      resumeTaskTitle.value = ''
    }
  } catch {
    resumeTarget.value = null
  }
}

const resumeSubtitle = computed(() => {
  if (!resumeTarget.value) return ''
  if (resumeTaskTitle.value) return resumeTaskTitle.value
  if (resumeTarget.value.reason === 'last-visited') return 'Continue your last task'
  if (resumeTarget.value.reason === 'next-in-section') return 'Next task in this section'
  if (resumeTarget.value.reason === 'next-section') return 'Move on to the next section'
  return 'Start your first task'
})

function goToResume() {
  if (!resumeTarget.value) return
  router.push(
    `/passportview/steps/tasks/${resumeTarget.value.taskId}?stepId=${resumeTarget.value.sectionId}&propertyId=${route.params.id}`,
  )
}

async function fetchPropertyHomeScore(pid) {
  try {
    const r = await $fetch(`${config.public.apiBase}/property/${pid}`)
    const score = r?.homeScore ?? r?.epcScore ?? null
    if (typeof score === 'number') propertyHomeScore.value = score
  } catch {}
}

async function fetchStreetData(pid) {
  try {
    const data = await $fetch(`${config.public.apiBase}/property/${pid}/street`)
    streetProperties.value = data.properties ?? []
    streetStats.value = data.stats ?? null
  } catch {}
}

async function fetchBuyerData(pid) {
  try {
    const token =
      typeof window !== 'undefined' ? getToken() : null
    const data = await $fetch(
      `${config.public.apiBase}/property/${pid}/matched-buyers`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    matchedBuyers.value = data.buyers ?? []
    buyersTotal.value = data.total ?? 0
  } catch {}
}

function setTab(tab) {
  activeTab.value = tab
  if (
    tab === 'street' &&
    propertyId.value &&
    streetProperties.value.length === 0
  ) {
    fetchStreetData(propertyId.value)
  }
  if (tab === 'vault' && vaultSections.value.length === 0) {
    fetchVault()
  }
  if (tab === 'history' && historyEvents.value.length === 0) {
    fetchHistory(true)
    fetchActions()
    fetchPathwayFlags()
  }
}

// ── Match-to-Buyers drawer ─────────────────────────────────────
const matchDrawerOpen = ref(false)
const selectedBuyer = ref(null)
function openMatchDrawer() {
  matchDrawerOpen.value = true
  if (propertyId.value && matchedBuyers.value.length === 0) {
    fetchBuyerData(propertyId.value)
  }
}
function onBuyerSelect(buyer) {
  selectedBuyer.value = buyer
}
// ── Buyer actions (invite / share / message) ───────────────────
// Two-step drawer flow: user taps a CTA in the BuyerDetailDrawer,
// which just emits `action`; we close that drawer and open the
// BuyerActionDrawer for the chosen kind. Keeps each drawer focused
// on one job.
const buyerActionKind = ref(null)
const buyerActionTarget = ref(null)
function onBuyerAction(kind) {
  if (!selectedBuyer.value?.userId) {
    console.warn(
      '[buyer-action] Selected buyer has no userId - cannot invite/share/message. ' +
        'Backend /property/:id/matched-buyers must return { userId } (see property.service.ts).',
    )
    return
  }
  buyerActionTarget.value = { ...selectedBuyer.value }
  buyerActionKind.value = kind
  // Close the detail drawer so the user only sees one modal at a time.
  selectedBuyer.value = null
}
function onBuyerActionDone(kind, _result) {
  buyerActionKind.value = null
  buyerActionTarget.value = null
  const msg =
    kind === 'invite'
      ? '📅 Invite sent - buyer will be notified'
      : kind === 'share'
        ? '🔗 Passport shared - buyer can preview + unlock'
        : '💬 Message sent - carry on in the Inbox'
  if (typeof window !== 'undefined' && window?.dispatchEvent) {
    // Reuse the existing toast bus if the page has one; console
    // fallback keeps this useful during Ticket 5 (which adds the
    // proper in-app inbox + notification bell).
    console.log(msg)
  }
}

// ── Vault ──────────────────────────────────────────────────────
const vaultSections = ref([])
const vaultLoading = ref(false)
const completedVaultSections = computed(() =>
  vaultSections.value.filter((s) => s.status === 'COMPLETED'),
)
const vaultStoredCount = computed(() => completedVaultSections.value.length)
// Fed into PublishPassportDrawer's manifest preview (client History
// handoff, 2026-09-25) — sections the owner already set to Public in the
// Vault tab, reviewed here before the whole Passport goes public.
const publicSections = computed(() =>
  vaultSections.value.filter((s) => s.visibility !== 'PRIVATE'),
)

async function fetchVault() {
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  vaultLoading.value = true
  try {
    const data = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/vault`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    vaultSections.value = data.sections ?? []
  } catch (e) {
    console.error('Failed to load vault', e)
  } finally {
    vaultLoading.value = false
  }
}

async function setVisibility(section, visibility) {
  const current = section.visibility || 'PUBLIC'
  if (current === visibility) return
  // Optimistic update — rollback on error.
  const prev = current
  section.visibility = visibility
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    await $fetch(
      `${config.public.apiBase}/passport/section/${section.id}/visibility`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: { visibility },
      },
    )
    // History picks up the change server-side; refresh if user is on
    // the history tab so the new row appears.
    if (activeTab.value === 'history') fetchHistory(true)
  } catch (e) {
    console.error('Failed to set visibility', e)
    section.visibility = prev
  }
}

function sectionIcon(key, _imageKey) {
  const map = {
    ownership_profile: '/op-icons/passportview/ownerShipProfile.png',
    boundaries: '/op-icons/passportview/boundaries.png',
    disputes_complaints: '/op-icons/passportview/disputesAndComplaints.png',
    notices_proposals: '/op-icons/passportview/noticesAndProposals.png',
    alterations: '/op-icons/passportview/alterationsAndPlanning.png',
    guarantees_warranties: '/op-icons/passportview/gurantessAndWarranties.png',
    insurance: '/op-icons/passportview/insurance.png',
    environmental: '/op-icons/passportview/environmental.png',
    rights: '/op-icons/passportview/rightsAndInformalArrangements.png',
    parking: '/op-icons/passportview/parkings.png',
    other_charges: '/op-icons/passportview/otherCharges.png',
    occupiers: '/op-icons/passportview/occupiers.png',
    services: '/op-icons/passportview/services.png',
    energy_epc: '/op-icons/homescore/lightning.png',
    transaction_info: '/op-icons/passportview/transactionInformation.png',
    fixtures_fittings: '/op-icons/passportview/fixturesAndFittings.png',
    leasehold_info: '/op-icons/passportview/leasehold.svg',
    title_deeds: '/op-icons/passportview/titleDeedsAndPlan.png',
  }
  return map[key] || '/op-icons/passportview/titleDeedsAndPlan.png'
}

// ── History ────────────────────────────────────────────────────
// Replaces the old sale-stage Timeline (client handoff, 2026-09-25) —
// a dated, permission-scoped record of passport events, not a claim of
// cryptographic immutability and not a transaction-stage tracker.
const historyEvents = ref([])
const historyCursor = ref(null)
const historyHasMore = ref(false)
const historyLoading = ref(false)
const historyCategory = ref('all')
const historyCount = computed(() => historyEvents.value.length)

const historyFilters = [
  { key: 'all', label: 'All activity' },
  { key: 'information', label: 'Information' },
  { key: 'documents', label: 'Documents' },
  { key: 'actions', label: 'Actions' },
  { key: 'access', label: 'Access' },
]
const historyFilterLabel = computed(
  () => historyFilters.find((f) => f.key === historyCategory.value)?.label.toLowerCase() ?? 'activity',
)

function setHistoryCategory(key) {
  if (historyCategory.value === key) return
  historyCategory.value = key
  fetchHistory(true)
}

async function fetchHistory(reset = false) {
  const token = typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  historyLoading.value = true
  try {
    const params = new URLSearchParams()
    if (historyCategory.value !== 'all') params.set('category', historyCategory.value)
    if (!reset && historyCursor.value) params.set('cursor', historyCursor.value)
    const data = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/history?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    historyEvents.value = reset ? (data.events ?? []) : [...historyEvents.value, ...(data.events ?? [])]
    historyCursor.value = data.nextCursor ?? null
    historyHasMore.value = !!data.nextCursor
  } catch (e) {
    console.error('Failed to load history', e)
  } finally {
    historyLoading.value = false
  }
}

// ── Actions ("Needs your attention") ──────────────────────────────
const passportActions = ref([])
const openActions = computed(() =>
  passportActions.value.filter((a) => a.status === 'OPEN' || a.status === 'REOPENED'),
)
const actionsById = computed(() => {
  const map = {}
  for (const a of passportActions.value) map[a.id] = a
  return map
})

// Resolution-pathway flags (client handoff, 2026-09-29) — merged into the
// same "Needs your attention" panel as the legacy PassportAction rule
// engine above, since both mean the same thing to the homeowner: something
// their answers raised that isn't resolved yet.
const { listFlags } = usePathways()
const pathwayFlags = ref([])
// Generic 4-status labels, plus the fine-grained codes P09 (boundary) and
// P39 (glazing) can now report instead (see pathway-outcome-codes.ts on the
// backend) - listFlags() already filters to non-resolved severity tiers,
// so every code that can land here needs a label rather than falling back
// to the raw code string.
const PATHWAY_STATUS_LABEL = {
  CHECK: 'Check before you sell',
  FLAG: 'For a conveyancer',
  ESCALATE: 'Needs a conveyancer',
  check: 'Check before you sell',
  conflict: 'Answers need reviewing',
  mismatch: 'For a conveyancer',
  historic: 'Check before you sell',
  historic_mismatch: 'For a conveyancer',
  dispute: 'Needs a conveyancer',
  dispute_mismatch: 'Needs a conveyancer',
  record_held: 'Check before you sell',
  date_unknown: 'Check before you sell',
  check_record: 'Check before you sell',
  searching: 'Check before you sell',
  missing_record: 'For a conveyancer',
}
async function fetchPathwayFlags() {
  try {
    pathwayFlags.value = await listFlags(route.params.id)
  } catch (e) {
    console.error('Failed to load pathway flags', e)
  }
}
const allFlags = computed(() => [
  ...openActions.value.map((a) => ({
    id: `action:${a.id}`,
    title: a.title,
    statusLabel: a.status === 'REOPENED' ? 'Reopened' : 'To do',
    kind: 'action',
    source: a,
  })),
  ...pathwayFlags.value.map((f) => ({
    id: `pathway:${f.journeyId}`,
    title: f.issue,
    statusLabel: PATHWAY_STATUS_LABEL[f.status] ?? f.status,
    kind: 'pathway',
    source: f,
  })),
])

async function fetchActions() {
  const token = typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    passportActions.value = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/actions`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
  } catch (e) {
    console.error('Failed to load actions', e)
  }
}

async function markActionAddressed(actionId) {
  const token = typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/actions/${actionId}/addressed`,
      { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } },
    )
    await fetchActions()
    if (activeTab.value === 'history') fetchHistory(true)
    closeHistoryDrawer()
  } catch (e) {
    console.error('Failed to mark action addressed', e)
  }
}

// ── Event/action detail drawer ────────────────────────────────────
const historyDrawerOpen = ref(false)
const historyDrawerLoading = ref(false)
const historyDrawerEvent = ref(null)
const historyDrawerAction = ref(null)

const historyDrawerTitle = computed(() => {
  if (historyDrawerAction.value) return historyDrawerAction.value.title
  if (historyDrawerEvent.value) return eventDisplay(historyDrawerEvent.value).title
  return ''
})

async function openHistoryEvent(e) {
  historyDrawerAction.value = null
  historyDrawerEvent.value = null
  historyDrawerOpen.value = true
  historyDrawerLoading.value = true
  const token = typeof window !== 'undefined' ? getToken() : null
  try {
    historyDrawerEvent.value = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/history/${e.id}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    // Action-category events (created/superseded/reopened/addressed) open
    // straight into the action's own detail rather than a raw before/after
    // diff — entityId is the PassportAction id for these event types.
    if (e.category === 'actions' && actionsById.value[e.entityId]) {
      historyDrawerAction.value = actionsById.value[e.entityId]
      historyDrawerEvent.value = null
    }
  } catch (err) {
    console.error('Failed to load event detail', err)
  } finally {
    historyDrawerLoading.value = false
  }
}

function openAction(action) {
  historyDrawerEvent.value = null
  historyDrawerAction.value = action
  historyDrawerOpen.value = true
}

function closeHistoryDrawer() {
  historyDrawerOpen.value = false
  historyDrawerEvent.value = null
  historyDrawerAction.value = null
}

// ── Display formatting ────────────────────────────────────────────
const EVENT_DISPLAY = {
  PASSPORT_CREATED: { title: 'Property Passport created', icon: '🏠', dotClass: 'navy' },
  PASSPORT_CLAIM_SUBMITTED: { title: 'Ownership claim submitted', icon: '📝', dotClass: 'navy' },
  PASSPORT_ACTIVATED: { title: 'Passport activated', icon: '✓', dotClass: 'navy' },
  PASSPORT_ARCHIVED: { title: 'Passport archived', icon: '🗄', dotClass: 'navy' },
  QUESTION_ANSWER_ADDED: { title: 'Information added', icon: '✎', dotClass: '' },
  QUESTION_ANSWER_CHANGED: { title: 'Information updated', icon: '✎', dotClass: '' },
  QUESTION_ANSWER_CLEARED: { title: 'Answer cleared', icon: '✎', dotClass: '' },
  SECTION_COMPLETED: { title: 'Section completed', icon: '✓', dotClass: '' },
  DOCUMENT_UPLOADED: { title: 'Document added', icon: '▣', dotClass: '' },
  DOCUMENT_REPLACED: { title: 'Document replaced', icon: '▣', dotClass: '' },
  DOCUMENT_REMOVED: { title: 'Document removed from view', icon: '▣', dotClass: '' },
  ACTION_CREATED: { title: 'Action added', icon: '!', dotClass: 'gold', isAction: true },
  ACTION_SUPERSEDED: { title: 'Action no longer applies', icon: '✓', dotClass: '', isAction: true },
  ACTION_REOPENED: { title: 'Action reopened', icon: '!', dotClass: 'gold', isAction: true },
  ACTION_ADDRESSED: { title: 'Action marked as addressed', icon: '✓', dotClass: '', isAction: true },
  COLLABORATOR_INVITED: { title: 'Collaborator invited', icon: '👤', dotClass: 'navy' },
  COLLABORATOR_INVITE_SENT: { title: 'Collaborator invite sent', icon: '👤', dotClass: 'navy' },
  COLLABORATOR_REMOVED: { title: 'Collaborator removed', icon: '👤', dotClass: 'navy' },
  COLLABORATOR_SCOPE_CHANGED: { title: 'Collaborator access changed', icon: '👤', dotClass: 'navy' },
  SHARE_LINK_CREATED: { title: 'Share link created', icon: '🔗', dotClass: 'navy' },
  BUYER_ACCESS_GRANTED: { title: 'Buyer access granted', icon: '🔑', dotClass: 'navy' },
  PASSPORT_PUBLISHED: { title: 'Passport published — live to buyers', icon: '🚀', dotClass: 'navy' },
  PASSPORT_UNPUBLISHED: { title: 'Passport unpublished — back to private', icon: '🔒', dotClass: 'navy' },
  SECTION_VISIBILITY_CHANGED: { title: 'Section visibility changed', icon: '🌐', dotClass: 'navy' },
}

function formatSectionLabel(sectionId) {
  if (!sectionId) return '—'
  return sectionId
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
}

function actorLabelFor(e) {
  if (e.actorType === 'SYSTEM') return 'Umovingu · System'
  if (e.actorType === 'ADMIN') return 'Umovingu · Admin'
  if (e.actorType === 'SOURCE') return 'Umovingu · Source record'
  if (e.actorType === 'COLLABORATOR') return 'Collaborator'
  return 'You · Owner'
}

function eventDisplay(e) {
  const base = EVENT_DISPLAY[e.eventType] || { title: e.eventType, icon: '•', dotClass: '' }
  let title = base.title
  if (e.sectionId && !base.isAction) title = `${formatSectionLabel(e.sectionId)} — ${base.title.toLowerCase()}`
  if (base.isAction && actionsById.value[e.entityId]) {
    title = `${actionsById.value[e.entityId].title}`
  }
  return { ...base, title, actorLabel: actorLabelFor(e) }
}

function formatRef(ref) {
  if (ref === null || ref === undefined) return 'Not answered'
  if (typeof ref === 'string') return ref
  if (typeof ref === 'object') {
    const val = ref.answerText ?? ref.answerJson ?? ref.fileUrl ?? ref
    return typeof val === 'string' ? val : JSON.stringify(val)
  }
  return String(ref)
}

const SCOPE_PERMISSION_LABEL = {
  view: 'View only',
  view_add: 'View & add information',
  view_add_update_own: 'View, add & update own information',
}

function formatScopeRef(ref) {
  if (!ref || typeof ref !== 'object') {
    return [{ label: 'Value', value: formatRef(ref) }]
  }
  const sections = !ref.sectionKeys
    ? 'Entire passport'
    : Array.isArray(ref.sectionKeys)
      ? `${ref.sectionKeys.length} section${ref.sectionKeys.length === 1 ? '' : 's'}`
      : 'Entire passport'
  const rows = [
    { label: 'Role', value: ref.role || 'Not specified' },
    { label: 'Permission', value: SCOPE_PERMISSION_LABEL[ref.permission] || ref.permission || '—' },
    { label: 'Sections', value: sections },
  ]
  if (ref.taskKeys && typeof ref.taskKeys === 'object') {
    const taskCount = Object.values(ref.taskKeys).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0,
    )
    rows.push({ label: 'Items narrowed', value: `${taskCount} item${taskCount === 1 ? '' : 's'}` })
  }
  rows.push(
    { label: 'Passport history', value: ref.historyAccess ? 'Can view' : 'No access' },
    { label: 'Access', value: ref.expiresAt ? `Until ${new Date(ref.expiresAt).toLocaleDateString()}` : 'Until removed' },
  )
  return rows
}

function formatInviteRef(ref) {
  if (!ref || typeof ref !== 'object') {
    return [{ label: 'Value', value: formatRef(ref) }]
  }
  return [
    { label: 'Email', value: ref.email || '—' },
    { label: 'Role', value: ref.role || 'Not specified' },
  ]
}

function formatObjectRef(eventType, ref) {
  if (eventType === 'COLLABORATOR_SCOPE_CHANGED') return formatScopeRef(ref)
  if (eventType === 'COLLABORATOR_INVITE_SENT') return formatInviteRef(ref)
  return []
}

function formatHistoryTime(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
  } catch {
    return ''
  }
}

function dayLabelFor(iso) {
  const d = new Date(iso)
  const now = new Date()
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate())
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
  if (diffDays === 0) return `Today · ${d.getDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]}`
  if (diffDays === 1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })
}

const groupedHistory = computed(() => {
  const groups = []
  let current = null
  for (const e of historyEvents.value) {
    const label = dayLabelFor(e.occurredAt)
    if (!current || current.label !== label) {
      current = { label, events: [] }
      groups.push(current)
    }
    current.events.push(e)
  }
  return groups
})

// ── Publish confirmation drawer ────────────────────────────────
const publishDrawerOpen = ref(false)

async function fetchReadiness() {
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  try {
    readiness.value = await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/readiness`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
  } catch (e) {
    console.error('Failed to load publish readiness', e)
  }
}

function onGoToChecklistItem(item) {
  publishDrawerOpen.value = false
  // System-fact checks (title number / EPC) aren't tied to a section the
  // seller answers directly — the EPC one has an upload fallback in
  // Environmental, so send them there; title number has nothing to action.
  if (!item?.taskId || !item?.sectionId) {
    if (item?.question?.toLowerCase().includes('epc')) {
      const envStep = steps.value.find((s) => s.key === 'environmental')
      if (envStep) navigateToStep(envStep.id)
    }
    return
  }
  // Deep-links straight to the exact question (not just its section) —
  // steps/tasks/[id].vue reads ?questionId= and jumps to it directly.
  router.push({
    path: `/passportview/steps/tasks/${item.taskId}`,
    query: {
      stepId: item.sectionId,
      propertyId: route.params.id,
      ...(item.questionId ? { questionId: item.questionId } : {}),
    },
  })
}

function onPublishClick() {
  // Unpublishing stays a one-tap action; publishing shows the explainer first.
  if (isPublished.value) {
    togglePublish()
  } else {
    publishDrawerOpen.value = true
    fetchReadiness()
    // Ensure the "sections that will be public" preview has real data even
    // if the owner never visited the Vault tab this session.
    if (vaultSections.value.length === 0) fetchVault()
  }
}

// The "Ready to publish" bar itself is tappable — lets a seller see exactly
// what's outstanding without first tapping the (possibly disabled-reading)
// Publish button.
function openReadinessChecklist() {
  publishDrawerOpen.value = true
  fetchReadiness()
}
async function onPublishConfirm() {
  await togglePublish()
  publishDrawerOpen.value = false
  // Refresh history so the freshly-logged "Published" entry shows up.
  if (activeTab.value === 'history') fetchHistory(true)
  else historyEvents.value = [] // force re-fetch next time
}

function navigateToProperty(pid) {
  router.push(`/property/${pid}`)
}

function epcColor(rating) {
  const map = {
    A: '#00b050',
    B: '#33b800',
    C: '#92d050',
    D: '#d4e800',
    E: '#ffbf00',
    F: '#ff6600',
    G: '#ff0000',
  }
  return map[rating?.toUpperCase()] ?? '#8e8e93'
}

async function togglePublish() {
  if (publishLoading.value) return
  const token =
    typeof window !== 'undefined' ? getToken() : null
  if (!token) return
  publishLoading.value = true
  try {
    const endpoint = isPublished.value ? 'unpublish' : 'publish'
    await $fetch(
      `${config.public.apiBase}/passport/${route.params.id}/${endpoint}`,
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
    )
    isPublished.value = !isPublished.value
    fetchReadiness()
  } catch (e) {
    console.error('Failed to toggle publish state', e)
    // The backend gates publish on readiness — a 403 for that carries the
    // full result, so surface the checklist instead of failing silently.
    const gate = e?.data?.readiness
    if (gate) {
      readiness.value = gate
      publishDrawerOpen.value = true
    }
  } finally {
    publishLoading.value = false
  }
}

const loadCollaborators = async () => {
  try {
    collaborators.value = await getCollaborators(route.params.id)
  } catch (err) {
    console.error('Failed to load collaborators:', err)
  }
}

const openCollaboratorModal = () => {
  showCollaboratorModal.value = true
}

const handleCollaboratorAdded = (collaborator) => {
  console.log('Collaborator added:', collaborator)
  // Collaborators list will be reloaded by the modal
  loadCollaborators()
}

const handleCollaboratorRemoved = (collaboratorId) => {
  console.log('Collaborator removed:', collaboratorId)
  // Collaborators list will be reloaded by the modal
  loadCollaborators()
}

const displayCollaborators = computed(() => {
  // Show max 3 collaborators in the avatars
  return collaborators.value.slice(0, 3)
})

const getInitials = (firstName, lastName) => {
  const first = firstName ? firstName.charAt(0).toUpperCase() : ''
  const last = lastName ? lastName.charAt(0).toUpperCase() : ''
  return `${first}${last}` || '?'
}

const safeProgress = computed(() =>
  Math.min(Math.max(overallProgress.value, 5), 95),
)

// const { steps } = usePassportSteps()
const selectedRole = ref('seller')

const roleOptions = [
  { label: 'Buyer View', value: 'buyer', icon: 'buyer' },
  { label: 'Seller View', value: 'seller', icon: 'seller' },
]

const overallProgress = computed(() => {
  const totalTasks = steps.value.reduce(
    (sum, step) => sum + step.tasks.length,
    0,
  )
  const completedTasks = steps.value.reduce(
    (sum, step) => sum + step.tasks.filter((t) => t.completed).length,
    0,
  )
  return Math.round((completedTasks / totalTasks) * 100) || 0
})

// ── Hero stat strip (HS / Docs / Sections / Ready) ───────────────
const heroHsScore = computed(() =>
  typeof propertyHomeScore.value === 'number' ? propertyHomeScore.value : '-',
)
const heroDocsCount = computed(() =>
  steps.value.reduce(
    (sum, step) => sum + step.tasks.filter((t) => t.completed).length,
    0,
  ),
)
const heroSectionsLabel = computed(() => {
  const total = steps.value.length
  const started = steps.value.filter((s) => (s.progress ?? 0) > 0).length
  return `${started}/${total}`
})
const heroReadyPct = computed(() => `${overallProgress.value}%`)

// Identify whether a task is an upload (doc) or a regular question.
// Falls back to the task `type` field; treats UPLOAD/MULTIPART as docs.
function isUploadTask(t) {
  const type = String(t?.type || '').toUpperCase()
  return type === 'UPLOAD' || type === 'MULTIPART'
}

const getStepDocs = (step) => {
  const tasks = (step?.tasks ?? []).filter(isUploadTask)
  return {
    done: tasks.filter((t) => t.completed).length,
    total: tasks.length,
  }
}

const getStepQuestions = (step) => {
  const tasks = (step?.tasks ?? []).filter((t) => !isUploadTask(t))
  return {
    done: tasks.filter((t) => t.completed).length,
    total: tasks.length,
  }
}

// Detect any uploaded doc that's expiring within 30 days. The runtime task
// model exposes the upload metadata under `answer` / `attachments`; we look
// for any `expiresAt` / `expiryDate` / `validUntil` field on completed
// upload tasks.
const getStepExpiringDoc = (step) => {
  const now = Date.now()
  const SOON_MS = 30 * 24 * 60 * 60 * 1000
  for (const t of step?.tasks ?? []) {
    if (!t?.completed || !isUploadTask(t)) continue
    const candidates = [
      t.expiresAt,
      t.expiryDate,
      t.validUntil,
      t.answer?.expiresAt,
      t.answer?.expiryDate,
      t.answer?.validUntil,
      ...(t.attachments ?? []).map(
        (a) => a?.expiresAt ?? a?.expiryDate ?? a?.validUntil,
      ),
    ].filter(Boolean)
    for (const raw of candidates) {
      const ts = new Date(raw).getTime()
      if (!Number.isFinite(ts)) continue
      const diff = ts - now
      if (diff < 0) {
        return {
          expired: true,
          label: `${t.title || 'A document'} has expired - please re-upload`,
        }
      }
      if (diff <= SOON_MS) {
        const days = Math.max(1, Math.ceil(diff / (24 * 60 * 60 * 1000)))
        return {
          expired: false,
          label: `${t.title || 'A document'} expires in ${days} day${days === 1 ? '' : 's'}`,
        }
      }
    }
  }
  return null
}

const getStepPoints = (step) => {
  if (!step?.tasks || !Array.isArray(step.tasks)) {
    return 0
  }
  return step.tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => {
      // Support multiple property names: pointsReward, points, pointsAward, reward
      const points =
        t.pointsReward || t.points || t.pointsAward || t.reward || 0
      return sum + (Number(points) || 0)
    }, 0)
}

const navigateToStep = (stepId) => {
  router.push(`/passportview/steps/${stepId}?propertyId=${route.params.id}`)
}

const navigateToServiceOrder = (sectionKey) => {
  router.push(`/service-orders/${sectionKey}/${route.params.id}`)
}

const switchPassport = (passportId) => {
  router.push(`/passportview/${passportId}`)
}

const onRoleSwitch = (role) => {
  if (role === 'buyer') {
    router.push(`/buyer-passport/${route.params.id}`)
  }
}
</script>

<style scoped>
.inline-ic {
  width: 12px;
  height: 12px;
  object-fit: contain;
  vertical-align: -1px;
  display: inline-block;
  margin-right: 2px;
}
.passport-page {
  min-height: 100vh;
  background: #fff;
  color: #231d45;
}

.passport-header {
  background: #fff;
  padding: 14px 20px 12px;
  border-bottom: 1px solid #eef0f6;
}

.passport-content {
  /* BottomNav is `position: fixed` and adds its own
     `env(safe-area-inset-bottom)` on top of its ~62px row height, so a
     flat 80px wasn't enough on notched phones and clipped the last
     section card (Surveys) behind the nav bar. */
  padding: 16px 20px calc(120px + env(safe-area-inset-bottom)) !important;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
  color: #1a1a1a;
}

.header-icons {
  display: flex;
  gap: 8px;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #f0f0f0;
  border: none;
  font-size: 1.125rem;
  cursor: pointer;
}

.role-buttons {
  display: flex;
  gap: 12px;
}

.role-btn {
  flex: 1;
  padding: 10px 16px;
  border: 2px solid #e0e0e0;
  background: white;
  border-radius: 24px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
}

.role-btn.seller-btn.active {
  background: #00a19a;
  color: white;
  border-color: #00a19a;
}

.btn-icon {
  font-size: 1rem;
}

.passport-content {
  padding: 20px;
}

.passport-cards-carousel {
  margin-bottom: 20px;
  overflow-x: auto;
  padding: 10px 0;
}

.passport-card {
  /* background: linear-gradient(135deg, #00a19a 0%, #00d4c3 100%); */
  /* border-radius: 20px; */
  padding: 24px 24px;
  color: white;
  min-width: 280px;
  /* box-shadow: 0 8px 24px rgba(0, 184, 169, 0.3); */
  position: relative;
}

.card-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.25);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.6875rem;
  font-weight: 600;
}

.card-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 16px;
}

.house-logo {
  width: 100%;
  height: 100%;
}

.card-address {
  font-size: 1.125rem;
  font-weight: 700;
  text-align: center;
  margin-bottom: 4px;
}

.card-location {
  font-size: 0.8125rem;
  text-align: center;
  opacity: 0.9;
}

.property-info {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 0px;
}

.info-header {
  margin-bottom: 20px;
}

.address-row {
  display: flex;
  align-items: start;
  justify-content: center;
  gap: 8px;
}

.pin-icon {
  font-size: 1.125rem;
}

.property-address-small {
  flex: 1;
  font-size: 1.25rem;
  line-height: 25px;
  letter-spacing: -0.45px;
  font-weight: 590;
  color: #000000;
  text-align: center;
}
.property-address-small-sub {
  font-weight: 400;
  font-size: 0.9375rem;
  line-height: 20px;
  letter-spacing: -0.23px;
  color: #3c3c4399;
}
.dropdown-btn {
  background: none;
  border: none;
  font-size: 1.25rem;
  cursor: pointer;
  color: #999;
  padding: 4px;
}

.progress-label {
  font-size: 0.6875rem;
  color: #999;
  margin: 0 0 8px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 12px;
}

.progress-bar {
  position: relative;
  flex: 1;
  height: 16px;
  background: #00a19a33;
  border-radius: 8px;
  overflow: visible;
}

.progress-fill {
  position: relative;
  height: 100%;
  background: linear-gradient(90deg, #00a19a 0%, #00d4c3 100%);
  transition: width 0.3s ease;
  border-radius: 8px;
  z-index: 2;
}

/* Dotted remaining part */
.progress-dotted {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  transform: translateY(-50%);
  border-radius: 2px;
  background-image: repeating-linear-gradient(
    to right,
    #3c3c432e 0,
    #3c3c432e 6px,
    transparent 6px,
    transparent 12px
  );
  z-index: 1;
}

.progress-man {
  position: absolute;
  right: -5px;
  top: -35%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
}

.progress-percentage {
  font-size: 0.6875rem;
  color: #00726c;
  font-weight: 700;
  min-width: 35px;
  text-align: right;
}
.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.collaborators {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 10px;
  border: 1px solid #3c3c432e;
  margin-bottom: 10px;
  background-color: white;
  border-radius: 32px;
}

.collaborator-avatars {
  display: flex;
  align-items: center;
  gap: 4px;
}

.avatar {
  width: 32px;
  height: 32px;
  margin-left: -8px;
}

.avatar:first-child {
  margin-left: 0;
}

.avatar-circle {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #00a19a;
  border: 2px solid white;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
}

.add-collaborator {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f0f0f0;
  border: 2px solid white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.125rem;
  color: #666;
  cursor: pointer;
  margin-left: -8px;
}

.collaborators-label {
  flex: 1;
  font-size: 0.8125rem;
  color: #666;
}

.add-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #00726c;
  cursor: pointer;
}

.view-toggle {
  display: flex;
  gap: 16px;
  margin: 20px auto;
}

.toggle-btn {
  flex: 1;
  padding: 12px;
  border: 1px solid #e0e0e0;
  background: white;
  border-radius: 12px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  color: #666;
}

.toggle-btn.active {
  background: #00a19a;
  color: white;
  border-color: #00a19a;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.step-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: white;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.step-card:active {
  transform: scale(0.98);
}

.step-icon-container {
  flex-shrink: 0;
}

.step-icon-bg {
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-info {
  flex: 1;
}

.step-title {
  font-size: 0.9375rem;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: -0.23px;
  color: #000000;
}

.step-points {
  font-size: 0.75rem;
  line-height: 16px;
  color: #00726c;
  /* margin: 0 0 8px; */
  font-weight: 400;
}

.step-counts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.step-count-pill img {
  width: 13px;
  height: 13px;
  object-fit: contain;
  display: block;
}
.step-count-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.6563rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  letter-spacing: 0.01em;
  white-space: nowrap;
  line-height: 1.4;
}
.step-count-docs {
  background: #f1f9f4;
  color: #00726c;
  border: 1px solid #e2f1ea;
}
.step-count-q {
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #e2e8f0;
}
.step-expiry {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.6563rem;
  font-weight: 700;
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fef3c7;
  padding: 3px 8px;
  border-radius: 999px;
  cursor: pointer;
}
.step-expiry:hover {
  background: #fef3c7;
}

.step-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.pp-my-orders-link {
  text-align: right;
  margin-bottom: 8px;
}
.pp-my-orders-link button {
  background: none;
  border: none;
  color: #00726c;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
}

.step-order-btn {
  margin-top: 10px;
  padding: 8px 14px;
  background: #fff;
  border: 1.5px solid #00a19a;
  color: #00726c;
  font-weight: 700;
  font-size: 12px;
  border-radius: 999px;
  cursor: pointer;
}

.progress-bar.small {
  height: 4px;
  flex: 1;
}

.step-arrow {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f9f9fd;
  border: 0.5px solid #d2d1e4;
  font-size: 1.5rem;
  color: #999;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.match_publish_container {
  display: flex;
}

.match_publish_container button {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  flex: 1;
  margin: 10px 5px;
  padding: 12px;
  background: #ffffff;
  border: none;
  border-radius: 12px;
  font-weight: 400;
  font-size: 1.0625rem;
  line-height: 22px;
  letter-spacing: -0.43px;
  color: #00726c;
  cursor: pointer;
}

.match_publish_container button.active {
  background: #00a19a;
  color: #ffffff;
}

.pp-match-badge {
  background: #fff;
  color: #00726c;
  font-size: 0.625rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 999px;
  margin-left: 4px;
  vertical-align: middle;
}

/* ── Tab bar ─────────────────────────────────────────── */
.pp-tab-bar {
  display: flex;
  gap: 6px;
  background: #f1f5f9;
  border-radius: 14px;
  padding: 4px;
  margin: 4px 0 16px;
}
.pp-tab {
  flex: 1;
  background: none;
  border: none;
  border-radius: 10px;
  padding: 9px 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition:
    background 0.18s,
    color 0.18s,
    box-shadow 0.18s;
  position: relative;
}
.pp-tab.active {
  background: white;
  color: #008a84;
  box-shadow:
    0 1px 4px rgba(15, 23, 42, 0.1),
    0 0 0 1px rgba(15, 23, 42, 0.04);
}
.pp-tab-icon {
  font-size: 0.875rem;
  line-height: 1;
}
.pp-tab-label {
  font-size: 0.75rem;
}
.pp-tab-badge {
  background: #008a84;
  color: white;
  font-size: 0.5625rem;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 999px;
  line-height: 1.5;
  position: absolute;
  top: 4px;
  right: 4px;
}
.pp-tab-content {
  padding-top: 0;
}

/* ── Street tab ──────────────────────────────────────── */
.pp-vm-header {
  font-size: 0.7813rem;
  color: #475569;
  line-height: 1.5;
  margin: 0 0 12px;
}
.pp-street-list {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 14px;
  border: 1px solid #e2e8e8;
}
.pp-street-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
}
.pp-street-row:last-child {
  border-bottom: none;
}
.pp-street-row:active {
  background: #f0fdfa;
}
.pp-street-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}
.pp-street-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.pp-street-addr {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
}
.pp-street-meta {
  font-size: 0.6875rem;
  color: #64748b;
  margin-top: 2px;
  display: flex;
  gap: 4px;
  align-items: center;
  flex-wrap: wrap;
}
.pp-street-epc {
  font-size: 0.625rem;
  font-weight: 800;
  color: #fff;
  padding: 1px 5px;
  border-radius: 4px;
  margin-left: 4px;
}
.pp-street-badge {
  font-size: 0.6563rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}
.pp-street-badge.published {
  background: #dcfce7;
  color: #008a84;
}
.pp-street-badge.started {
  background: #fef3c7;
  color: #92400e;
}
.pp-street-badge.none {
  background: #f1f5f9;
  color: #64748b;
}
.pp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  color: #64748b;
  font-size: 0.8125rem;
  text-align: center;
}
.pp-sections-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 60px 20px;
  color: #6b7089;
  font-size: 0.8438rem;
}
.pp-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5f4f2;
  border-top-color: #00a19a;
  border-radius: 50%;
  animation: pp-spin 0.8s linear infinite;
}
@keyframes pp-spin {
  to { transform: rotate(360deg); }
}
.pp-sections-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 24px;
  text-align: center;
}
.pp-sections-empty-title {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #231d45;
  margin: 0 0 6px;
}
.pp-sections-empty-sub {
  font-size: 0.8125rem;
  color: #6b7089;
  line-height: 1.5;
  margin: 0 0 18px;
  max-width: 280px;
}
.pp-sections-empty-retry {
  padding: 10px 22px;
  background: #00a19a;
  color: #fff;
  border: none;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.8438rem;
  cursor: pointer;
}
.pp-street-stats {
  background: white;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 14px;
  border: 1px solid #e2e8e8;
}
.pp-stats-title {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 12px;
}
.pp-stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}
.pp-stat {
  border-radius: 10px;
  padding: 10px 12px;
}
.pp-stat.brand {
  background: #f0fdfa;
}
.pp-stat.green {
  background: #f0fdf4;
}
.pp-stat.amber {
  background: #fef3c7;
}
.pp-stat.grey {
  background: #f8fafc;
}
.pp-stat-val {
  font-size: 1.375rem;
  font-weight: 800;
  color: #0f172a;
}
.pp-stat.brand .pp-stat-val {
  color: #008a84;
}
.pp-stat.green .pp-stat-val {
  color: #008a84;
}
.pp-stat.amber .pp-stat-val {
  color: #92400e;
}
.pp-stat-lbl {
  font-size: 0.6875rem;
  color: #64748b;
  margin-top: 1px;
}
.pp-street-tip {
  font-size: 0.75rem;
  color: #475569;
  line-height: 1.5;
  padding: 10px;
  background: #f8fafc;
  border-radius: 8px;
}

/* ── Buyers tab ──────────────────────────────────────── */
.pp-buyers-intro {
  background: #f0fdfa;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
}
.pp-buyers-count {
  font-size: 0.8125rem;
  color: #0f172a;
  font-weight: 600;
  margin-bottom: 2px;
}
.pp-buyers-sub {
  font-size: 0.75rem;
  color: #64748b;
}
.pp-buyer-list {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #e2e8e8;
  margin-bottom: 14px;
}
.pp-buyer-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 13px 14px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
}
.pp-buyer-card:last-child {
  border-bottom: none;
}
.pp-buyer-card:active {
  background: #f0fdfa;
}
.pp-buyer-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.0625rem;
  font-weight: 700;
  flex-shrink: 0;
}
.pp-buyer-info {
  flex: 1;
  min-width: 0;
}
.pp-buyer-name {
  font-size: 0.8438rem;
  font-weight: 700;
  color: #0f172a;
}
.pp-buyer-criteria {
  font-size: 0.7188rem;
  color: #475569;
  margin-top: 2px;
  line-height: 1.4;
}
.pp-buyer-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}
.pp-buyer-tag {
  font-size: 0.6563rem;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
}
.pp-buyer-tag.match {
  background: #dcfce7;
  color: #008a84;
}
.pp-buyer-tag.partial {
  background: #fef3c7;
  color: #92400e;
}
.pp-buyer-score {
  font-size: 1rem;
  font-weight: 800;
  flex-shrink: 0;
  min-width: 38px;
  text-align: right;
}

/* ── Pick up where you left off - resume CTA ──────────────────────── */
.pp-resume-cta {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  background: linear-gradient(135deg, #00a19a, #00a19a);
  color: #fff;
  border: none;
  border-radius: 14px;
  padding: 12px 14px;
  margin-bottom: 12px;
  cursor: pointer;
  font-family: inherit;
  text-align: left;
  box-shadow: 0 4px 14px rgba(0, 161, 154, 0.28);
  transition: transform 0.12s ease, box-shadow 0.15s ease;
}
.pp-resume-cta:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(0, 161, 154, 0.34);
}
.pp-resume-ic {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.2);
  display: grid;
  place-items: center;
  font-size: 1rem;
  font-weight: 800;
  flex-shrink: 0;
}
.pp-resume-ic img {
  width: 20px;
  height: 20px;
  object-fit: contain;
  display: block;
}
.pp-resume-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.pp-resume-title {
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: -0.01em;
}
.pp-resume-sub {
  font-size: 0.7188rem;
  color: rgba(255, 255, 255, 0.78);
  margin-top: 1px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pp-resume-chev {
  font-size: 1.25rem;
  font-weight: 600;
  opacity: 0.7;
  flex-shrink: 0;
}

/* ── Premium Passport hero (prototype-matching) ───────────────────── */
.pp-hero {
  background:
    radial-gradient(
      circle at 18% 30%,
      rgba(0, 161, 154, 0.08),
      transparent 50%
    ),
    radial-gradient(circle at 90% 90%, rgba(35, 29, 69, 0.04), transparent 50%),
    linear-gradient(180deg, #f4fbfa 0%, #fff 100%);
  border: 1px solid #e2f1ea;
  border-radius: 18px;
  padding: 18px 16px 16px;
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}
/* Book cover + address/stats only - everything below (progress, readiness,
   action row) is a direct child of .pp-hero instead, so it spans the
   hero's full width rather than being squeezed into the width left over
   beside the book. */
.pp-hero-top {
  display: flex;
  align-items: stretch;
  gap: 14px;
}
.pp-hero-glow {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 40px;
  height: 40px;
  background: radial-gradient(circle, rgba(0, 161, 154, 0.18), transparent 70%);
  border-radius: 50%;
  pointer-events: none;
}
.pp-hero-book {
  width: 104px;
  flex-shrink: 0;
  display: flex;
  align-items: stretch;
  justify-content: center;
  filter: drop-shadow(0 8px 18px rgba(0, 140, 134, 0.28));
}
.pp-hero-book :deep(.passport-card) {
  padding: 0;
  margin: 0;
  width: 100%;
  min-width: 0;
}
.pp-hero-book :deep(.passport-container) {
  width: 100%;
  height: 140px;
}
.pp-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  z-index: 1;
}
.pp-hero-eyebrow {
  font-size: 0.5938rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #00726c;
  margin-bottom: 4px;
}
.pp-hero-addr-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.pp-hero-addr-text {
  flex: 1;
  min-width: 0;
}
.pp-hero-addr-l1 {
  font-size: 1rem;
  font-weight: 800;
  color: #231d45;
  letter-spacing: -0.01em;
  line-height: 1.2;
}
.pp-hero-addr-l2 {
  font-size: 0.7188rem;
  color: #94a3b8;
  margin-top: 2px;
}
.pp-hero-switch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f1f9f4;
  border: 1px solid #e2f1ea;
  color: #00726c;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
}
.pp-hero-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  margin-top: 10px;
}
.pp-hero-stat {
  text-align: center;
  padding: 0 4px;
}
.pp-hero-stat + .pp-hero-stat {
  border-left: 1px solid rgba(35, 29, 69, 0.08);
}
.pp-hero-stat-val {
  font-size: 1rem;
  font-weight: 800;
  color: #231d45;
  line-height: 1;
  letter-spacing: -0.01em;
}
.pp-hero-stat-val--ready {
  color: #00726c;
}
.pp-hero-stat-lbl {
  font-size: 0.4688rem;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-top: 3px;
  font-weight: 700;
}

.pp-hero-dash {
  margin-top: 10px;
}
.pp-hero-dash-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.pp-hero-dash-label {
  font-size: 0.5938rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #4a5568;
}
.pp-hero-dash-pct {
  color: #00726c;
  font-weight: 800;
  font-size: 0.8125rem;
  letter-spacing: -0.01em;
}
.pp-hero-dash-bar {
  height: 6px;
  background: #eef0f6;
  border-radius: 999px;
  position: relative;
  overflow: visible;
}
.pp-hero-dash-fill {
  height: 100%;
  background: linear-gradient(90deg, #00a19a, #00b5ad);
  border-radius: 999px;
  transition: width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
  position: relative;
}
.pp-hero-dash-man {
  position: absolute;
  right: -10px;
  top: 50%;
  transform: translateY(-50%);
  width: 22px !important;
  height: 22px !important;
  pointer-events: none;
}
.pp-hero-dash-issued {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.5938rem;
  color: #94a3b8;
  font-weight: 600;
  margin-top: 7px;
  letter-spacing: 0.02em;
}
.pp-hero-dash-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #00a19a;
  box-shadow: 0 0 0 2.5px #f1f9f4;
}

/* ── Publish-readiness bar - amber, distinct from the teal completion bar
     above so "ready to publish" reads as its own, narrower metric ── */
.pp-hero-dash--ready {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #e2e5ee;
  /* It's a <button> now (tappable - opens the readiness checklist) */
  display: block;
  width: 100%;
  background: none;
  border-left: none;
  border-right: none;
  border-bottom: none;
  padding-left: 0;
  padding-right: 0;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.pp-hero-dash-issued--ready svg {
  vertical-align: -1px;
  margin-left: 2px;
  opacity: 0.7;
}
.pp-hero-dash--ready .pp-hero-dash-pct {
  color: #d97706;
}
.pp-hero-dash-fill--ready {
  background: linear-gradient(90deg, #f59e0b, #d97706);
}
.pp-hero-dash-issued--ready {
  color: #b45309;
}

/* ── Action row (Match to Buyers + Publish) ────────────────────── */
.pp-action-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
  margin-top: 14px;
}
.pp-action-btn {
  border: none;
  border-radius: 12px;
  padding: 10px 6px;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
  line-height: 1.25;
  transition:
    transform 0.1s,
    box-shadow 0.15s;
}
.pp-action-btn:active {
  transform: scale(0.98);
}
.pp-action-outline {
  background: #fff;
  color: #231d45;
  border: 1.5px solid #eef0f6;
}
.pp-action-outline:hover {
  border-color: #e2f1ea;
}
.pp-action-primary {
  background: #00a19a;
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 161, 154, 0.28);
}
.pp-action-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.pp-action-loading {
  opacity: 0.85;
}
.pp-action-badge {
  background: #00a19a;
  color: #fff;
  font-size: 0.625rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  margin-left: 2px;
}

/* ── Sub-tabs ──────────────────────────────────────────────────── */
.pp-subtabs {
  display: flex;
  background: #fff;
  border: 1px solid #eef0f6;
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 12px;
}
.pp-subtab {
  flex: 1;
  border: none;
  background: transparent;
  padding: 9px 8px;
  border-radius: 9px;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 700;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition:
    background 0.15s,
    color 0.15s;
}
.pp-subtab.active {
  background: #00a19a;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 161, 154, 0.28);
}
.pp-subtab-badge {
  background: #fff;
  color: #00726c;
  font-size: 0.625rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  margin-left: 2px;
}
.pp-subtab:not(.active) .pp-subtab-badge {
  background: #00a19a;
  color: #fff;
}

/* ── Section cards ─────────────────────────────────────────────── */
.pp-sections-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pp-section-card {
  background: #fff;
  border: 1px solid #eef0f6;
  border-radius: 14px;
  padding: 0 14px;
  box-shadow:
    0 1px 3px rgba(35, 29, 69, 0.06),
    0 2px 8px rgba(35, 29, 69, 0.04);
  transition:
    border-color 0.15s,
    transform 0.1s;
  cursor: pointer;
}
.pp-section-card:hover {
  border-color: #e2f1ea;
}
.pp-section-card:active {
  transform: scale(0.99);
}
.pp-section-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
}
.pp-section-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(140deg, #f3fbfa 0%, #f1f9f4 100%);
  border: 1px solid #e2f1ea;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: #00726c;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
}
.pp-section-body {
  flex: 1;
  min-width: 0;
}
.pp-section-name {
  font-size: 0.875rem;
  font-weight: 700;
  color: #231d45;
}
.pp-section-meta {
  font-size: 0.7188rem;
  color: #94a3b8;
  margin-top: 2px;
}
.pp-section-progress {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}
.pp-section-pct {
  font-size: 0.6875rem;
  font-weight: 800;
  background: #f1f9f4;
  color: #00726c;
  border: 1px solid #e2f1ea;
  padding: 3px 9px;
  border-radius: 999px;
}
.pp-section-pct.zero {
  background: #f1f5f9;
  color: #94a3b8;
  border-color: #eef0f6;
}
.pp-section-pct.full {
  background: #d1fae5;
  color: #008a84;
  border-color: #a7f3d0;
}
.pp-section-chev {
  color: #94a3b8;
  font-size: 1.125rem;
  font-weight: 600;
  flex-shrink: 0;
}

/* ── Vault tab ───────────────────────────────────────────────── */
.pp-vault-tiles { display: flex; flex-wrap: wrap; gap: 10px; padding: 0 18px; margin-bottom: 10px; }
.pp-vault-tile {
  flex: 1 1 calc(50% - 5px);
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px;
  background: #fff;
  border: 1px solid #f0f2f5;
  border-radius: 14px;
  text-decoration: none;
}
.pp-vault-tile-icon { display: inline-flex; width: 28px; height: 28px; }
.pp-vault-tile-icon img { width: 100%; height: 100%; object-fit: contain; display: block; }
.pp-vault-tile-label { font-size: 0.8125rem; font-weight: 700; color: #231d45; }
.pp-vault-tile-sub { font-size: 0.6875rem; color: #6b7089; line-height: 1.4; }
.pp-vault-shared-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 18px;
  padding: 13px 14px;
  background: #fff;
  border: 1px solid #f0f2f5;
  border-radius: 14px;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #231d45;
  text-decoration: none;
}
.vault-legend { margin: 8px 18px 6px; padding: 12px 14px; background: #f5f6fa; border: 1px solid #e4e5ed; border-radius: 13px; }
.vault-legend-t { font-size: 0.625rem; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #a8a9ad; margin-bottom: 8px; }
.vault-legend-row { display: flex; align-items: flex-start; gap: 9px; font-size: 0.6875rem; font-weight: 600; color: #6b7089; line-height: 1.45; }
.vault-legend-row + .vault-legend-row { margin-top: 7px; }
.vault-legend-ico { width: 22px; height: 22px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 0.6875rem; color: #fff; flex-shrink: 0; overflow: hidden; }
.vault-legend-ico img { width: 100%; height: 100%; object-fit: contain; display: block; }
.vault-legend-ico.private { background: #6b7089; }
.vault-legend-ico.public { background: #00a19a; }
.vault-legend-row b { color: #231d45; font-weight: 800; }
.vault-count { padding: 6px 18px 4px; font-size: 0.6875rem; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #6b7089; }
.vault-row { display: flex; align-items: flex-start; gap: 12px; margin: 0 18px 10px; padding: 14px; background: #fff; border: 1px solid #e4e5ed; border-radius: 14px; box-shadow: 0 2px 8px rgba(35, 29, 69, 0.05); }
.vault-ico { width: 40px; height: 40px; border-radius: 11px; background: #e5f4f2; color: #008a84; display: flex; align-items: center; justify-content: center; font-size: 1.125rem; flex-shrink: 0; overflow: hidden; }
.vault-ico img { width: 26px; height: 26px; object-fit: contain; display: block; }
.vault-info { flex: 1; min-width: 0; }
.vault-name { font-size: 0.875rem; font-weight: 800; color: #231d45; }
.vault-vis-meta { font-size: 0.6563rem; font-weight: 700; margin-top: 3px; line-height: 1.35; }
.vault-row.public .vault-vis-meta { color: #008a84; }
.vault-row.private .vault-vis-meta { color: #6b7089; }
.vis-seg { display: flex; gap: 2px; background: #f5f6fa; border: 1px solid #e4e5ed; border-radius: 100px; padding: 3px; flex-shrink: 0; align-self: center; }
.vis-opt { display: flex; align-items: center; gap: 4px; padding: 6px 11px; border-radius: 100px; font-size: 0.6875rem; font-weight: 800; color: #6b7089; cursor: pointer; transition: all 0.12s; }
.vis-opt:hover { color: #231d45; }
.vis-opt.on { color: #fff; }
.vis-opt.on.private { background: #6b7089; }
.vis-opt.on.public { background: #00a19a; }

/* ── Timeline tab ────────────────────────────────────────────── */
.tl-intro { margin: 8px 18px 0; padding: 13px 15px; background: #f2faf8; border: 1px solid #e5f4f2; border-radius: 13px; font-size: 0.75rem; font-weight: 600; color: #6b7089; line-height: 1.55; display: flex; gap: 9px; align-items: flex-start; }
.tl-intro .lockico { font-size: 1rem; flex-shrink: 0; }
.tl-intro b { color: #008a84; font-weight: 800; }
.tl-stage { margin: 14px 18px 0; padding: 16px 14px 12px; background: #fff; border: 1px solid #e4e5ed; border-radius: 16px; box-shadow: 0 2px 8px rgba(35, 29, 69, 0.05); }
.tl-stage-h { font-size: 0.625rem; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #a8a9ad; margin-bottom: 14px; }
.tl-steps { display: flex; align-items: flex-start; }
.tl-step { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; }
.tl-step::before { content: ''; position: absolute; top: 9px; left: -50%; width: 100%; height: 2.5px; background: #e4e5ed; z-index: 0; }
.tl-step:first-child::before { display: none; }
.tl-step.done::before,
.tl-step.now::before { background: #00a19a; }
.tl-dot { width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 2.5px solid #e4e5ed; z-index: 1; display: flex; align-items: center; justify-content: center; font-size: 0.625rem; font-weight: 900; color: #a8a9ad; }
.tl-step.done .tl-dot { background: #00a19a; border-color: #00a19a; color: #fff; }
.tl-step.now .tl-dot { border-color: #00a19a; color: #008a84; box-shadow: 0 0 0 4px #e5f4f2; }
.tl-step-lbl { font-size: 0.5625rem; font-weight: 800; color: #a8a9ad; margin-top: 7px; text-align: center; line-height: 1.2; letter-spacing: 0.2px; }
.tl-step.done .tl-step-lbl,
.tl-step.now .tl-step-lbl { color: #231d45; }
.tl-list-h { padding: 18px 20px 6px; font-size: 0.625rem; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #a8a9ad; }
.tl-item { display: flex; gap: 12px; margin: 0 18px; padding: 4px 0; position: relative; }
.tl-rail { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
.tl-rail-dot { width: 34px; height: 34px; border-radius: 11px; background: #e5f4f2; display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0; z-index: 1; }
.tl-rail-line { width: 2px; flex: 1; background: #e4e5ed; margin: 4px 0; min-height: 14px; }
.tl-item:last-child .tl-rail-line { display: none; }
.tl-card { flex: 1; min-width: 0; background: #fff; border: 1px solid #e4e5ed; border-radius: 14px; box-shadow: 0 2px 8px rgba(35, 29, 69, 0.05); padding: 12px 14px; margin-bottom: 12px; }
.tl-card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.tl-title { font-size: 0.8438rem; font-weight: 800; color: #231d45; letter-spacing: -0.2px; line-height: 1.25; }
.tl-time { font-size: 0.625rem; font-weight: 700; color: #a8a9ad; white-space: nowrap; flex-shrink: 0; }
.tl-who { font-size: 0.6875rem; font-weight: 600; color: #6b7089; margin-top: 2px; }
.tl-stamp { display: inline-flex; align-items: center; gap: 6px; margin-top: 9px; padding: 5px 9px; background: #f2faf8; border: 1px solid #e5f4f2; border-radius: 8px; }
.tl-stamp-lock { font-size: 0.6875rem; display: inline-flex; width: 12px; height: 12px; }
.tl-stamp-lock img { width: 100%; height: 100%; object-fit: contain; display: block; }
.lockico { display: inline-flex; width: 26px; height: 26px; flex-shrink: 0; }
.lockico img { width: 100%; height: 100%; object-fit: contain; display: block; }
.tl-stamp-txt { font-family: 'SFMono-Regular', Menlo, Consolas, monospace; font-size: 0.625rem; font-weight: 700; color: #008a84; letter-spacing: 0.3px; }
.tl-stamp-verif { font-size: 0.5625rem; font-weight: 800; color: #008a84; letter-spacing: 0.4px; text-transform: uppercase; margin-left: 2px; }

/* ── History tab (replaces Timeline) ─────────────────────────────── */
.hist-intro { margin: 8px 0 16px; }
.hist-intro h3 { margin: 0 0 6px; font-size: 1.05rem; color: #231d45; letter-spacing: -0.3px; }
.hist-intro p { margin: 0; font-size: 0.75rem; color: #6b7089; line-height: 1.6; }
.hist-filters { display: flex; gap: 7px; flex-wrap: wrap; margin: 0 0 14px; overflow-x: auto; }
.hist-filter { border: 1px solid #e4e5ed; border-radius: 22px; background: #fff; color: #686477; font-size: 0.65rem; font-weight: 700; padding: 7px 12px; white-space: nowrap; }
.hist-filter.on { background: #231d45; color: #fff; border-color: #231d45; }
.hist-panel { background: #fff; border: 1px solid #e4e5ed; border-radius: 14px; padding: 16px; margin-bottom: 16px; }
.hist-panel h3 { margin: 0 0 6px; font-size: 0.85rem; color: #231d45; }
.hist-panel--attention { background: #fffaf0; border-color: #f0e4ca; }
.hist-todo { display: flex; gap: 10px; margin-top: 10px; align-items: flex-start; }
.hist-todo-icon { width: 20px; height: 20px; flex: none; border-radius: 7px; background: #fff4df; color: #98702b; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.7rem; }
.hist-todo b { font-size: 0.7rem; line-height: 1.4; color: #231d45; display: block; }
.hist-todo small { display: block; color: #6b7089; margin-top: 2px; font-size: 0.6rem; }
.hist-todo .hist-link { margin-left: auto; margin-top: 0; flex-shrink: 0; }
.hist-day { font-size: 0.625rem; text-transform: uppercase; letter-spacing: 1.2px; font-weight: 800; color: #a8a9ad; margin: 16px 0 8px; }
.hist-day:first-child { margin-top: 0; }
.hist-item { position: relative; display: flex; gap: 10px; padding: 0 0 12px; }
.hist-dot { width: 24px; height: 24px; border-radius: 8px; background: #eaf8f7; color: #008b85; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; flex-shrink: 0; }
.hist-dot.gold { background: #fff5e5; color: #a87d32; }
.hist-dot.navy { background: #eeedf4; color: #231d45; }
.hist-entry { flex: 1; min-width: 0; border: 1px solid #e4e5ed; border-radius: 12px; padding: 12px 14px; background: #fff; }
.hist-entry-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.hist-entry-top b { color: #231d45; font-size: 0.75rem; line-height: 1.35; }
.hist-time { white-space: nowrap; color: #a8a9ad; font-size: 0.6rem; font-weight: 700; flex-shrink: 0; }
.hist-by { margin: 5px 0 0; color: #777382; font-size: 0.65rem; }
.hist-view { border: 0; background: none; color: #007f79; padding: 0; font-size: 0.65rem; font-weight: 800; margin-top: 8px; }
.hist-loadmore { display: block; margin: 8px auto 0; border: 1px solid #e4e5ed; background: #fff; color: #231d45; font-weight: 700; font-size: 0.7rem; padding: 9px 16px; border-radius: 10px; }
.hist-link { border: 0; background: none; color: #007f79; font-size: 0.65rem; font-weight: 800; padding: 0; margin-top: 12px; }
.hist-overlay { position: fixed; inset: 0; background: rgba(24, 19, 43, 0.66); z-index: 60; display: flex; justify-content: flex-end; }
.hist-drawer { background: #fff; width: min(100%, 460px); height: 100%; overflow: auto; box-shadow: -12px 0 40px rgba(23, 19, 38, 0.23); padding: 22px 20px 36px; }
.hist-drawer-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; border-bottom: 1px solid #e4e5ed; padding-bottom: 14px; }
.hist-drawer-head h2 { margin: 0; color: #231d45; font-size: 1.05rem; letter-spacing: -0.4px; }
.hist-drawer-close { background: #f2f1f3; border: 0; border-radius: 9px; width: 30px; height: 30px; color: #231d45; font-size: 1rem; flex-shrink: 0; }
.hist-drawer-body { padding-top: 16px; font-size: 0.75rem; line-height: 1.65; color: #5b5869; }
.hist-record { border: 1px solid #e4e5ed; border-radius: 11px; padding: 12px 14px; margin: 10px 0; }
.hist-record small { display: block; color: #87838f; font-weight: 700; margin-bottom: 4px; font-size: 0.6rem; letter-spacing: 0.4px; }
.hist-record strong { color: #231d45; }
.hist-row { display: flex; justify-content: space-between; gap: 10px; padding: 9px 0; border-bottom: 1px solid #e4e5ed; font-size: 0.75rem; }
.hist-row b { color: #231d45; text-align: right; }
.hist-scope-row { display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; font-size: 0.72rem; }
.hist-scope-row b { color: #231d45; text-align: right; }
.hist-steps { border: 1px solid #f0e4ca; background: #fffaf0; border-radius: 10px; padding: 12px 14px; margin: 12px 0; }
.hist-steps small { display: block; color: #87838f; font-weight: 700; margin-bottom: 8px; font-size: 0.6rem; letter-spacing: 0.4px; }
.hist-steps label { display: flex; gap: 8px; align-items: flex-start; font-size: 0.7rem; margin: 7px 0; color: #5b5869; }
.hist-primary { border: 0; background: #00a19a; color: #fff; font-weight: 800; padding: 11px 16px; border-radius: 10px; margin-top: 14px; width: 100%; }
.hist-fineprint { font-size: 0.65rem; color: #a8a9ad; margin-top: 10px; }
</style>
