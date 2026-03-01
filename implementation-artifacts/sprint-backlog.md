# CrispGrade — Sprint Backlog

**Project:** crispgrade  
**Sprint Planning Date:** 2026-02-28  
**Scrum Master:** Bob  
**Sprint Duration:** 8 weeks (56 days)  
**Target Stories:** 38 stories  
**Team Capacity:** Up to 8 concurrent developers (Amelia sub-agents)

---

## Table of Contents

1. [Sprint Overview](#sprint-overview)
2. [Story Breakdown by Phase](#story-breakdown-by-phase)
3. [Dependency Graph](#dependency-graph)
4. [Parallelization Strategy](#parallelization-strategy)
5. [First Batch (8 PARALLEL_READY Stories)](#first-batch-8-parallel_ready-stories)
6. [Sprint Schedule](#sprint-schedule)
7. [Risk Mitigation](#risk-mitigation)

---

## Sprint Overview

### 8-Week Implementation Plan

| Week | Phase | Focus | Story Count |
|------|-------|-------|-------------|
| 1-2 | Foundation | Project setup, architecture, design system | 8 stories |
| 3-4 | Core Scanning | Camera, image processing, UI components | 9 stories |
| 4-5 | Backend Integration | Supabase Edge Function, AI analysis, API integration | 6 stories |
| 5-6 | Monetization | Subscriptions, paywall, scan counting | 5 stories |
| 6-7 | History & Persistence | Core Data, history UI, filtering | 5 stories |
| 7 | Polish | Onboarding, settings, error states | 3 stories |
| 8 | Testing & Launch | Beta testing, App Store submission | 2 stories |

**Total:** 38 stories

---

## Story Breakdown by Phase

### Phase 1: Foundation (Week 1-2) — 8 Stories

#### STORY-001: Xcode Project Setup & Configuration
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** NONE  
**Status:** PARALLEL_READY  
**Description:** Initialize Xcode project with SwiftUI, configure build schemes, set up Git repository

#### STORY-002: Core Data Schema Definition
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-001  
**Status:** SEQUENTIAL  
**Description:** Define SavedScan entity, add attributes and indexes, create managed object subclass

#### STORY-003: Design System Implementation (Colors, Typography, Spacing)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-001  
**Status:** SEQUENTIAL  
**Description:** Implement SwiftUI color extensions, typography scales, spacing constants per UX spec

#### STORY-004: Reusable SwiftUI Components (Buttons, Cards)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-003  
**Status:** SEQUENTIAL  
**Description:** Create PrimaryButton, SecondaryButton, FactorCard, SubscriptionCard components

#### STORY-005: NetworkClient with Retry Logic
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-001  
**Status:** PARALLEL_READY  
**Description:** Implement generic NetworkClient with exponential backoff, error handling, timeout management

#### STORY-006: Config & API Key Management (Keychain)
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-001  
**Status:** PARALLEL_READY  
**Description:** Implement KeychainService for secure storage of Supabase keys, create Config.swift

#### STORY-007: Logger Utility
**Priority:** P1 (High)  
**Complexity:** 1 point  
**Dependency:** STORY-001  
**Status:** PARALLEL_READY  
**Description:** Implement Logger with levels (info, warning, error), environment-based filtering

#### STORY-008: Tab Bar Navigation Structure
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-003  
**Status:** SEQUENTIAL  
**Description:** Implement TabView with Scan, History, Settings tabs, placeholder views

---

### Phase 2: Core Scanning Flow (Week 3-4) — 9 Stories

#### STORY-009: Camera View (AVFoundation Integration)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-004  
**Status:** SEQUENTIAL  
**Description:** UIViewControllerRepresentable wrapper for AVCaptureSession, camera permissions

#### STORY-010: Card Detection Overlay (Vision Framework)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-009  
**Status:** SEQUENTIAL  
**Description:** Implement VNDetectRectanglesRequest, draw overlay on detected card edges

#### STORY-011: Real-Time Capture Guidance System
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-010  
**Status:** SEQUENTIAL  
**Description:** Motion detection, lighting analysis, guidance messages (Hold Steady, Move Closer, Ready to Scan)

#### STORY-012: Image Preprocessing Service
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-009  
**Status:** SEQUENTIAL  
**Description:** Resolution validation, brightness/contrast enhancement, card validation

#### STORY-013: Image Upload to Supabase Storage
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-005, STORY-012  
**Status:** SEQUENTIAL  
**Description:** Upload JPEG to Supabase card-scans bucket, return public URL

#### STORY-014: ScanViewModel Implementation
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-009, STORY-012, STORY-013  
**Status:** SEQUENTIAL  
**Description:** MVVM ViewModel for scan flow, state management (idle/processing/success/error)

#### STORY-015: ScanView UI (Camera + Guidance)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-014  
**Status:** SEQUENTIAL  
**Description:** Full-screen camera view, overlay, capture button, card type selector, guidance display

#### STORY-016: Loading State UI
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-004  
**Status:** SEQUENTIAL  
**Description:** Circular progress indicator, "Analyzing..." message, time estimate

#### STORY-017: HomeView with Scan CTA
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-008, STORY-004  
**Status:** SEQUENTIAL  
**Description:** Large "Scan Card" button, scan count badge (free tier), quick stats section

---

### Phase 3: Backend Integration (Week 4-5) — 6 Stories

#### STORY-018: Supabase Edge Function: analyze-card (Scaffold)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** NONE  
**Status:** PARALLEL_READY  
**Description:** Deno TypeScript Edge Function with CORS, request validation, basic structure

#### STORY-019: OpenAI GPT-4 Vision Integration
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-018  
**Status:** SEQUENTIAL  
**Description:** Prompt engineering for 4-factor analysis, JSON response parsing, error handling

#### STORY-020: Rate Limiting (Supabase Table + Logic)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-018  
**Status:** SEQUENTIAL  
**Description:** Create rate_limits table, implement device UUID-based counting, 429 responses

#### STORY-021: ScanService (API Integration)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-005, STORY-018  
**Status:** SEQUENTIAL  
**Description:** Swift actor for scan workflow: upload image → call Edge Function → parse response

#### STORY-022: Results View UI
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-004, STORY-021  
**Status:** SEQUENTIAL  
**Description:** Recommendation badge, factor cards, Save/Share/Scan Another buttons

#### STORY-023: Factor Detail Sheet
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-022  
**Status:** SEQUENTIAL  
**Description:** Half-screen modal with full factor summary, structured details, educational tooltip

---

### Phase 4: Monetization (Week 5-6) — 5 Stories

#### STORY-024: ScanCountService (Daily Limit Tracking)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-001  
**Status:** PARALLEL_READY  
**Description:** Track daily scans in UserDefaults, reset at midnight, canScan() check

#### STORY-025: SubscriptionService (StoreKit 2)
**Priority:** P0 (Blocker)  
**Complexity:** 8 points  
**Dependency:** STORY-001  
**Status:** PARALLEL_READY  
**Description:** Load products, purchase flow, transaction observation, status caching, restore purchases

#### STORY-026: PaywallView UI
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-004, STORY-025  
**Status:** SEQUENTIAL  
**Description:** Subscription cards (monthly/annual), feature comparison, purchase button, restore link

#### STORY-027: Paywall Integration (Scan Limit Trigger)
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-024, STORY-026  
**Status:** SEQUENTIAL  
**Description:** Check scan limit before scan, present paywall modal on 4th attempt

#### STORY-028: Subscription Status Display (Settings)
**Priority:** P0 (Blocker)  
**Complexity:** 2 points  
**Dependency:** STORY-025  
**Status:** SEQUENTIAL  
**Description:** Premium/Free status cards in Settings, Manage Subscription link, renewal date

---

### Phase 5: History & Persistence (Week 6-7) — 5 Stories

#### STORY-029: HistoryService (Core Data CRUD)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-002  
**Status:** SEQUENTIAL  
**Description:** saveScan(), fetchHistory(), deleteScan(), 30-day auto-deletion for free tier

#### STORY-030: HistoryView UI (List + Filter)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** STORY-004, STORY-029  
**Status:** SEQUENTIAL  
**Description:** Chronological list, card thumbnails, swipe-to-delete, filter sheet

#### STORY-031: History Filter Sheet
**Priority:** P1 (High)  
**Complexity:** 2 points  
**Dependency:** STORY-030  
**Status:** SEQUENTIAL  
**Description:** Filter by recommendation/card type, sort by date, apply/reset buttons

#### STORY-032: Thumbnail Compression & Storage
**Priority:** P1 (High)  
**Complexity:** 2 points  
**Dependency:** STORY-029  
**Status:** SEQUENTIAL  
**Description:** Compress card images to <500KB, store as Binary Data in Core Data

#### STORY-033: Scan Detail View (History Item)
**Priority:** P1 (High)  
**Complexity:** 2 points  
**Dependency:** STORY-030  
**Status:** SEQUENTIAL  
**Description:** Display saved scan results, factor breakdown, delete option

---

### Phase 6: Polish (Week 7) — 3 Stories

#### STORY-034: Onboarding Flow (3 Screens)
**Priority:** P1 (High)  
**Complexity:** 3 points  
**Dependency:** STORY-004  
**Status:** SEQUENTIAL  
**Description:** Value proposition, How It Works, Free Tier intro, skip/next navigation

#### STORY-035: Settings View (Preferences + About)
**Priority:** P1 (High)  
**Complexity:** 3 points  
**Dependency:** STORY-008, STORY-028  
**Status:** SEQUENTIAL  
**Description:** Default card type, haptic feedback toggle, camera tips toggle, legal links

#### STORY-036: Error State UI (All Types)
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** STORY-004  
**Status:** SEQUENTIAL  
**Description:** Network error, image quality error, timeout, server error, camera permission denied

---

### Phase 7: Testing & Launch (Week 8) — 2 Stories

#### STORY-037: Unit Tests (Service Layer)
**Priority:** P0 (Blocker)  
**Complexity:** 5 points  
**Dependency:** ALL SERVICES  
**Status:** SEQUENTIAL  
**Description:** ScanServiceTests, SubscriptionServiceTests, HistoryServiceTests, 80%+ coverage

#### STORY-038: Beta Testing & App Store Submission
**Priority:** P0 (Blocker)  
**Complexity:** 3 points  
**Dependency:** ALL STORIES  
**Status:** SEQUENTIAL  
**Description:** TestFlight distribution, beta feedback collection, App Store assets, final submission

---

## Dependency Graph

### Visual Dependency Map

```
PHASE 1: FOUNDATION
├─ STORY-001 (Project Setup) ← ROOT (PARALLEL_READY)
│  ├─ STORY-002 (Core Data)
│  ├─ STORY-003 (Design System)
│  │  ├─ STORY-004 (Components)
│  │  └─ STORY-008 (Tab Navigation)
│  ├─ STORY-005 (NetworkClient) ← PARALLEL_READY
│  ├─ STORY-006 (Config/Keychain) ← PARALLEL_READY
│  ├─ STORY-007 (Logger) ← PARALLEL_READY
│  └─ STORY-024 (ScanCountService) ← PARALLEL_READY
│  └─ STORY-025 (SubscriptionService) ← PARALLEL_READY

PHASE 2: SCANNING
├─ STORY-009 (Camera View)
│  ├─ STORY-010 (Card Detection)
│  │  └─ STORY-011 (Guidance)
│  └─ STORY-012 (Image Preprocessing)
│     └─ STORY-013 (Image Upload) [also depends on STORY-005]
│        └─ STORY-014 (ScanViewModel) [also depends on STORY-009, STORY-012]
│           └─ STORY-015 (ScanView UI)
├─ STORY-016 (Loading State UI)
└─ STORY-017 (HomeView) [depends on STORY-008, STORY-004]

PHASE 3: BACKEND
├─ STORY-018 (Edge Function Scaffold) ← PARALLEL_READY
│  ├─ STORY-019 (OpenAI Integration)
│  └─ STORY-020 (Rate Limiting)
├─ STORY-021 (ScanService) [depends on STORY-005, STORY-018]
│  └─ STORY-022 (Results View) [also depends on STORY-004]
│     └─ STORY-023 (Factor Detail Sheet)

PHASE 4: MONETIZATION
├─ [STORY-024, STORY-025 already parallel from Phase 1]
├─ STORY-026 (PaywallView) [depends on STORY-004, STORY-025]
│  └─ STORY-027 (Paywall Integration) [also depends on STORY-024]
└─ STORY-028 (Settings Subscription Status) [depends on STORY-025]

PHASE 5: HISTORY
├─ STORY-029 (HistoryService) [depends on STORY-002]
│  └─ STORY-030 (HistoryView) [also depends on STORY-004]
│     ├─ STORY-031 (Filter Sheet)
│     ├─ STORY-032 (Thumbnail Compression)
│     └─ STORY-033 (Scan Detail View)

PHASE 6: POLISH
├─ STORY-034 (Onboarding) [depends on STORY-004]
├─ STORY-035 (Settings View) [depends on STORY-008, STORY-028]
└─ STORY-036 (Error States) [depends on STORY-004]

PHASE 7: TESTING
├─ STORY-037 (Unit Tests) [depends on ALL SERVICES]
└─ STORY-038 (Beta Testing) [depends on ALL STORIES]
```

---

## Parallelization Strategy

### Dependency Analysis

**Total Stories:** 38  
**PARALLEL_READY (No Dependencies):** 8 stories  
**SEQUENTIAL (Has Dependencies):** 30 stories  

### Parallel Execution Opportunities

#### Batch 1 (Week 1) — 8 PARALLEL_READY Stories

| Story | Title | Complexity | Phase | Notes |
|-------|-------|------------|-------|-------|
| STORY-001 | Xcode Project Setup | 2 | Foundation | Must complete first (ROOT) |
| STORY-005 | NetworkClient | 5 | Foundation | Independent networking layer |
| STORY-006 | Config & Keychain | 2 | Foundation | Independent security layer |
| STORY-007 | Logger Utility | 1 | Foundation | Independent utility |
| STORY-018 | Edge Function Scaffold | 3 | Backend | Independent backend setup |
| STORY-024 | ScanCountService | 3 | Monetization | Independent service (uses UserDefaults) |
| STORY-025 | SubscriptionService | 8 | Monetization | Independent service (StoreKit 2) |

**Note:** STORY-001 must complete before others can begin, but STORY-005 through STORY-025 can run in parallel AFTER STORY-001.

**Effective Parallel Count:** 7 stories (STORY-005, 006, 007, 018, 024, 025 + one more)

#### Batch 2 (Week 2) — 4 SEQUENTIAL Stories (After Batch 1)

| Story | Title | Complexity | Dependencies | Parallelizable |
|-------|-------|------------|--------------|----------------|
| STORY-002 | Core Data Schema | 3 | STORY-001 | ✅ Yes (with STORY-003) |
| STORY-003 | Design System | 3 | STORY-001 | ✅ Yes (with STORY-002) |
| STORY-004 | Reusable Components | 3 | STORY-003 | ❌ No (sequential) |
| STORY-008 | Tab Navigation | 2 | STORY-003 | ✅ Yes (with STORY-004) |

**Parallel Count:** 3 stories (STORY-002, STORY-003, STORY-008 can start together after STORY-001)

#### Batch 3 (Week 3) — 6 SEQUENTIAL Stories (Scanning Flow)

All depend on prior completion of design system + components. Limited parallelization within this phase due to tight coupling.

**Parallel Count:** 2-3 stories max (STORY-009 + STORY-016 + STORY-017 can start together)

---

### Concurrency Limits

**Maximum Concurrent Stories:** 8 (sub-agent limit)  
**Recommended Batch Size:** 6-7 stories (leave 1-2 slots for bug fixes, blockers)

**Phased Rollout:**
- **Week 1:** Spawn 7 parallel stories (Foundation + Backend scaffold)
- **Week 2-3:** Spawn 3-4 parallel stories (Scanning components)
- **Week 4-5:** Spawn 2-3 parallel stories (Backend integration)
- **Week 6-7:** Spawn 2-3 parallel stories (History + Polish)

---

## First Batch (8 PARALLEL_READY Stories)

### Immediate Spawn Recommendations

**Priority Order:**

1. **STORY-001: Xcode Project Setup** (BLOCKER, must complete first)
   - Spawn immediately
   - Wait for completion (~2-4 hours)
   - All other stories depend on this

2. **STORY-005: NetworkClient** (HIGH PRIORITY)
   - Spawn after STORY-001 completes
   - Complex (5 points), start early

3. **STORY-025: SubscriptionService** (HIGH PRIORITY)
   - Spawn after STORY-001 completes
   - Most complex (8 points), start early

4. **STORY-018: Edge Function Scaffold** (HIGH PRIORITY)
   - Spawn after STORY-001 completes
   - Backend work can proceed in parallel

5. **STORY-024: ScanCountService** (MEDIUM PRIORITY)
   - Spawn after STORY-001 completes
   - Simple (3 points), quick win

6. **STORY-006: Config & Keychain** (MEDIUM PRIORITY)
   - Spawn after STORY-001 completes
   - Simple (2 points), quick win

7. **STORY-007: Logger Utility** (LOW PRIORITY)
   - Spawn after STORY-001 completes
   - Trivial (1 point), filler task

8. **STORY-003: Design System** (HIGH PRIORITY)
   - Spawn after STORY-001 completes
   - Blocks many UI components

**Execution Plan:**
```
Hour 0:   Spawn STORY-001 (solo)
Hour 4:   STORY-001 complete → Spawn STORY-003, 005, 006, 007, 018, 024, 025 (7 parallel)
Hour 8:   STORY-007 complete (1pt), STORY-006 complete (2pt)
Hour 12:  STORY-024 complete (3pt), STORY-003 complete (3pt)
Hour 16:  STORY-018 complete (3pt)
Hour 20:  STORY-005 complete (5pt)
Hour 28:  STORY-025 complete (8pt)

Week 1 End: 8 stories complete (28 story points)
```

---

## Sprint Schedule

### Week-by-Week Breakdown

#### Week 1-2: Foundation (8 stories, 22 points)

**Day 1-2:**
- STORY-001: Project Setup (2pt) → **BLOCKER**
- Spawn 7 parallel: STORY-003, 005, 006, 007, 018, 024, 025

**Day 3-4:**
- STORY-002: Core Data (3pt)
- STORY-004: Components (3pt) [after STORY-003]
- STORY-008: Tab Navigation (2pt) [after STORY-003]

**Deliverables:**
- ✅ Working Xcode project with build schemes
- ✅ Design system (colors, typography, spacing)
- ✅ Reusable SwiftUI components
- ✅ Network client with retry logic
- ✅ Secure API key storage
- ✅ Subscription service (StoreKit 2)
- ✅ Scan count tracking
- ✅ Edge Function scaffold

---

#### Week 3-4: Core Scanning (9 stories, 28 points)

**Day 5-8:**
- STORY-009: Camera View (5pt)
- STORY-016: Loading State (2pt) [parallel]
- STORY-017: HomeView (2pt) [parallel]

**Day 9-11:**
- STORY-010: Card Detection (5pt) [after STORY-009]
- STORY-012: Image Preprocessing (3pt) [after STORY-009]

**Day 12-14:**
- STORY-011: Capture Guidance (3pt) [after STORY-010]
- STORY-013: Image Upload (3pt) [after STORY-012, STORY-005]
- STORY-014: ScanViewModel (5pt) [after STORY-009, 012, 013]
- STORY-015: ScanView UI (3pt) [after STORY-014]

**Deliverables:**
- ✅ Full-screen camera interface
- ✅ Real-time card detection overlay
- ✅ Capture guidance system
- ✅ Image preprocessing and upload
- ✅ Scan flow ViewModel and UI

---

#### Week 4-5: Backend Integration (6 stories, 23 points)

**Day 15-17:**
- STORY-019: OpenAI Integration (5pt) [after STORY-018]
- STORY-020: Rate Limiting (3pt) [after STORY-018]

**Day 18-21:**
- STORY-021: ScanService (5pt) [after STORY-005, STORY-018]
- STORY-022: Results View (5pt) [after STORY-021]
- STORY-023: Factor Detail Sheet (2pt) [after STORY-022]

**Deliverables:**
- ✅ Supabase Edge Function with OpenAI GPT-4 Vision
- ✅ Rate limiting (device UUID-based)
- ✅ Complete scan API integration
- ✅ Results view with factor breakdown

---

#### Week 5-6: Monetization (5 stories, 18 points)

**Day 22-24:**
- STORY-026: PaywallView (3pt) [after STORY-004, STORY-025]
- STORY-027: Paywall Integration (2pt) [after STORY-024, STORY-026]
- STORY-028: Settings Subscription Status (2pt) [after STORY-025]

**Deliverables:**
- ✅ Paywall modal with subscription options
- ✅ Scan limit enforcement
- ✅ Subscription status display in Settings
- ✅ Purchase flow end-to-end

**Note:** STORY-024 and STORY-025 completed in Week 1-2

---

#### Week 6-7: History & Persistence (5 stories, 16 points)

**Day 25-28:**
- STORY-029: HistoryService (5pt) [after STORY-002]
- STORY-030: HistoryView (5pt) [after STORY-029]

**Day 29-30:**
- STORY-031: Filter Sheet (2pt) [after STORY-030]
- STORY-032: Thumbnail Compression (2pt) [after STORY-029]
- STORY-033: Scan Detail View (2pt) [after STORY-030]

**Deliverables:**
- ✅ Core Data persistence (save, fetch, delete)
- ✅ History list UI with filtering
- ✅ Thumbnail compression and storage
- ✅ 30-day auto-deletion (free tier)

---

#### Week 7: Polish (3 stories, 9 points)

**Day 31-35:**
- STORY-034: Onboarding (3pt) [after STORY-004]
- STORY-035: Settings View (3pt) [after STORY-008, STORY-028]
- STORY-036: Error States (3pt) [after STORY-004]

**Deliverables:**
- ✅ 3-screen onboarding flow
- ✅ Complete Settings view
- ✅ All error state UIs

---

#### Week 8: Testing & Launch (2 stories, 8 points)

**Day 36-42:**
- STORY-037: Unit Tests (5pt)
- STORY-038: Beta Testing & App Store (3pt)

**Deliverables:**
- ✅ 80%+ unit test coverage
- ✅ TestFlight beta distribution
- ✅ App Store submission

---

## Risk Mitigation

### Critical Path Analysis

**Longest Dependency Chain:**
```
STORY-001 → STORY-003 → STORY-004 → STORY-009 → STORY-010 → STORY-011
                                  → STORY-012 → STORY-013 → STORY-014 → STORY-015
                                                           → STORY-021 → STORY-022 → STORY-023
```

**Critical Path Duration:** ~21 days (3 weeks)  
**Sprint Duration:** 56 days (8 weeks)  
**Buffer:** 35 days (5 weeks)

### Risk Factors

#### 1. OpenAI API Integration Complexity (STORY-019)

**Risk:** Prompt engineering may require iteration to achieve consistent JSON output  
**Impact:** Could delay Results View (STORY-022)  
**Mitigation:**
- Allocate 5 story points (high estimate)
- Start early (Week 4, immediately after Edge Function scaffold)
- Create fallback: hard-coded mock responses for testing

#### 2. StoreKit 2 Testing Requires Sandbox (STORY-025)

**Risk:** Sandbox environment may have delays, receipt validation issues  
**Impact:** Could delay paywall integration (STORY-027)  
**Mitigation:**
- Test early in Week 1-2
- Use StoreKitTest local environment for faster iteration
- Document known Apple sandbox issues

#### 3. Camera Permissions & Device Access (STORY-009)

**Risk:** Real device testing required (simulator has limited camera)  
**Impact:** Could delay entire scanning flow  
**Mitigation:**
- Allocate 5 story points (high estimate)
- Ensure developer has physical iOS device
- Test on multiple devices (iPhone 12, 13, 14)

#### 4. Core Data Migration (STORY-002)

**Risk:** Schema changes in future could break saved history  
**Impact:** Low for v1 (clean install), high for v2 updates  
**Mitigation:**
- Design schema with extensibility (JSON fields for flexibility)
- Add lightweight migration support from day 1

---

## Success Metrics

### Sprint Completion Criteria

**Definition of Done (per story):**
- [ ] Code complete and committed to Git
- [ ] Unit tests written (where applicable)
- [ ] Manual testing performed on device
- [ ] UX matches mockups and spec
- [ ] No P0 bugs
- [ ] Code reviewed by another sub-agent or developer

**Sprint Success Metrics:**
- **Story Completion:** 38/38 stories (100%)
- **Story Points:** 124 total points completed
- **Velocity:** ~15.5 points/week
- **Quality:** <5% post-launch bug rate
- **Performance:** All targets met (app launch <2s, scan <8s, etc.)

---

## Story Index

Quick reference for story files:

1. [STORY-001: Xcode Project Setup](stories/STORY-001-xcode-project-setup.md)
2. [STORY-002: Core Data Schema](stories/STORY-002-core-data-schema.md)
3. [STORY-003: Design System](stories/STORY-003-design-system.md)
4. [STORY-004: Reusable Components](stories/STORY-004-reusable-components.md)
5. [STORY-005: NetworkClient](stories/STORY-005-network-client.md)
6. [STORY-006: Config & Keychain](stories/STORY-006-config-keychain.md)
7. [STORY-007: Logger Utility](stories/STORY-007-logger-utility.md)
8. [STORY-008: Tab Navigation](stories/STORY-008-tab-navigation.md)
9. [STORY-009: Camera View](stories/STORY-009-camera-view.md)
10. [STORY-010: Card Detection](stories/STORY-010-card-detection.md)
11. [STORY-011: Capture Guidance](stories/STORY-011-capture-guidance.md)
12. [STORY-012: Image Preprocessing](stories/STORY-012-image-preprocessing.md)
13. [STORY-013: Image Upload](stories/STORY-013-image-upload.md)
14. [STORY-014: ScanViewModel](stories/STORY-014-scan-viewmodel.md)
15. [STORY-015: ScanView UI](stories/STORY-015-scan-view-ui.md)
16. [STORY-016: Loading State UI](stories/STORY-016-loading-state-ui.md)
17. [STORY-017: HomeView](stories/STORY-017-home-view.md)
18. [STORY-018: Edge Function Scaffold](stories/STORY-018-edge-function-scaffold.md)
19. [STORY-019: OpenAI Integration](stories/STORY-019-openai-integration.md)
20. [STORY-020: Rate Limiting](stories/STORY-020-rate-limiting.md)
21. [STORY-021: ScanService](stories/STORY-021-scan-service.md)
22. [STORY-022: Results View](stories/STORY-022-results-view.md)
23. [STORY-023: Factor Detail Sheet](stories/STORY-023-factor-detail-sheet.md)
24. [STORY-024: ScanCountService](stories/STORY-024-scan-count-service.md)
25. [STORY-025: SubscriptionService](stories/STORY-025-subscription-service.md)
26. [STORY-026: PaywallView](stories/STORY-026-paywall-view.md)
27. [STORY-027: Paywall Integration](stories/STORY-027-paywall-integration.md)
28. [STORY-028: Settings Subscription Status](stories/STORY-028-settings-subscription-status.md)
29. [STORY-029: HistoryService](stories/STORY-029-history-service.md)
30. [STORY-030: HistoryView](stories/STORY-030-history-view.md)
31. [STORY-031: Filter Sheet](stories/STORY-031-filter-sheet.md)
32. [STORY-032: Thumbnail Compression](stories/STORY-032-thumbnail-compression.md)
33. [STORY-033: Scan Detail View](stories/STORY-033-scan-detail-view.md)
34. [STORY-034: Onboarding](stories/STORY-034-onboarding.md)
35. [STORY-035: Settings View](stories/STORY-035-settings-view.md)
36. [STORY-036: Error States](stories/STORY-036-error-states.md)
37. [STORY-037: Unit Tests](stories/STORY-037-unit-tests.md)
38. [STORY-038: Beta Testing](stories/STORY-038-beta-testing.md)

---

**END OF SPRINT BACKLOG**

**Total Story Count:** 38  
**Total Story Points:** 124  
**Estimated Duration:** 8 weeks (56 days)  
**Parallel Execution:** Up to 8 concurrent stories  
**First Batch Ready:** 8 PARALLEL_READY stories identified  

**Next Steps:**
1. Review and approve sprint backlog
2. Create individual story files (stories/STORY-001-xxx.md through STORY-038-xxx.md)
3. Create stories-status.md tracking template
4. Spawn first 8 PARALLEL_READY stories
5. Begin Sprint 1 (Foundation phase)
