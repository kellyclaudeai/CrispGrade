# CrispGrade — Product Requirements Document

**Version:** 1.0  
**Date:** 2026-02-28  
**Project ID:** crispgrade-2026-02-24  
**Author:** Product Management  
**Status:** Ready for UX and Architecture

---

## Table of Contents

1. [Product Overview](#product-overview)
2. [Business Context](#business-context)
3. [User Personas](#user-personas)
4. [Functional Requirements](#functional-requirements)
5. [User Stories & Acceptance Criteria](#user-stories--acceptance-criteria)
6. [Technical Architecture](#technical-architecture)
7. [API Contracts](#api-contracts)
8. [Data Models](#data-models)
9. [Edge Cases & Error Handling](#edge-cases--error-handling)
10. [Success Metrics & KPIs](#success-metrics--kpis)
11. [Platform Requirements](#platform-requirements)
12. [Legal & Positioning Constraints](#legal--positioning-constraints)
13. [Out of Scope (v1)](#out-of-scope-v1)

---

## Product Overview

### What It Does

CrispGrade is an iOS app that helps sports card collectors make informed decisions about whether a card is worth submitting for professional grading. Users scan their card with their phone camera, AI analyzes the four critical grading factors (centering, corners, edges, surface), and returns a clear recommendation: **Submit**, **Maybe**, or **Skip**, along with plain-English condition analysis.

### Critical Positioning

**CrispGrade is a pre-screening tool, NOT a grade predictor.**

- ✅ Correct: "This card looks worth submitting based on its condition"
- ❌ Wrong: "This card will grade PSA 9"

This distinction is both legally necessary and practically defensible. We help collectors make decisions—we don't guarantee grading outcomes.

### Value Proposition

Save $300+ on cards that shouldn't be graded. Make confident submission decisions in seconds instead of days waiting for community feedback.

---

## Business Context

### Problem Statement

Professional grading costs $20–50+ per card and takes weeks. Collectors face constant uncertainty: "Is this card good enough to be worth grading?" Current solutions are inadequate:

- **Eyeballing:** Unreliable, especially for new collectors
- **Reddit/Discord community feedback:** Slow (hours to days), inconsistent, quality varies
- **Trial and error:** Expensive—submitting 20 cards and getting 5 back at PSA 6 wastes ~$300

### Market Opportunity

- PSA processes ~10M cards/year
- Target: 0.1% of collectors using $5/mo pre-grading tool
- High willingness to pay (already spending $20-50 per submission)
- Low CAC via organic growth in card communities

### Business Model

**Freemium → Subscription**

- **Free tier:** 3 scans/day
- **Premium tier:** 
  - $4.99/month (unlimited scans)
  - $29.99/year (unlimited scans, best value)
- **Premium features:** Unlimited scans, batch mode, export condition reports

### Revenue Thesis

Card collectors are already paying $20-50 per grading submission. A $5/mo tool that prevents bad submissions pays for itself with a single avoided mistake. High retention expected due to ongoing need (collectors continuously acquire new cards).

---

## User Personas

### Primary Persona: Active Collector (70% of target market)

**Background:**
- Age: 25-45
- Submits 5-20 cards per month for grading
- Active on eBay, COMC, Reddit (r/sportscards), Discord
- Mix of investment and hobby collecting
- Budget: $200-500/month on cards and grading

**Pain Points:**
- Wastes money grading cards that come back PSA 6-7
- Lacks confidence in their own condition assessment
- Waiting days for community feedback on submission decisions
- Batch submission decisions are stressful

**Goals:**
- Maximize ROI on grading submissions
- Build confidence in condition assessment skills
- Speed up submission decision process
- Keep records of cards considered for grading

### Secondary Persona: Casual Hobbyist (20% of target market)

**Background:**
- Age: 18-55
- Submits 1-5 cards per year
- Nostalgic collection or inherited cards
- Budget: $50-150/year on grading

**Pain Points:**
- Complete novice at grading assessment
- Afraid of wasting money on grading
- Doesn't know the card grading community

**Goals:**
- Understand if childhood cards are worth grading
- Learn grading basics
- Get quick answers without joining communities

### Tertiary Persona: Semi-Pro Flipper (10% of target market)

**Background:**
- Age: 25-50
- Submits 50+ cards per month
- Treats card flipping as side income or full-time business
- Budget: $1000+ monthly on inventory and grading

**Pain Points:**
- Volume makes manual assessment time-consuming
- Needs batch processing capabilities
- Requires exportable documentation for business records

**Goals:**
- Process high volumes quickly
- Maintain consistent quality standards
- Track historical decisions for learning
- Export data for business analytics

---

## Functional Requirements

### FR-001: Card Scanning (Core)

**Priority:** P0 (MVP blocker)

**Description:** Users must be able to capture a high-quality image of their sports card for analysis.

**Requirements:**

1. **Camera Interface**
   - Full-screen camera view with card detection overlay
   - Real-time card edge detection (visual feedback when card is in frame)
   - Tap-to-scan button (large, accessible with thumb while holding card)
   - Manual focus lock on tap (ensures sharp image)
   - Flash toggle (for low-light situations)
   - Gallery import option (analyze previously taken photos)

2. **Capture Guidance**
   - Overlay frame showing optimal card placement
   - Real-time feedback messages:
     - "Hold steady" (motion detected)
     - "Move closer" (card too small in frame)
     - "Too close" (card edges clipped)
     - "Improve lighting" (underexposed)
     - "Ready to scan" (conditions good)
   - Persistent tips banner: "Best results: flat surface, good lighting, fill frame"

3. **Image Quality Requirements**
   - Minimum resolution: 2000x2000px (card must occupy 70%+ of frame)
   - JPEG quality: 90% (balance quality vs upload size)
   - Auto-enhancement: apply brightness/contrast normalization
   - Format: JPEG for upload

4. **Card Type Selection**
   - Pre-scan selector: Pokémon / Baseball / Basketball / Football / Other
   - Affects AI analysis context (different era/set expectations)
   - Default: Last used type (stored in user preferences)

**Technical Dependencies:**
- AVFoundation for camera access
- Vision framework for card edge detection
- CoreImage for image quality enhancement

**Acceptance Criteria:**
- AC-001.1: Camera opens within 1 second of tapping scan button
- AC-001.2: Card edge detection works on 90%+ of cards with clear backgrounds
- AC-001.3: Capture guidance messages update within 200ms of condition change
- AC-001.4: Captured images meet minimum quality requirements (2000x2000px, card fills frame)
- AC-001.5: Users can switch card types with 1 tap before scanning

---

### FR-002: AI Analysis (Core)

**Priority:** P0 (MVP blocker)

**Description:** Backend AI service analyzes card condition across the four grading factors used by PSA/BGS/SGC.

**Requirements:**

1. **Four-Factor Analysis**
   - **Centering:** Measure border width on all four sides, calculate percentage deviation from 50/50
   - **Corners:** Detect wear, whitening, fraying on all four corners
   - **Edges:** Assess edge wear, chipping, discoloration along all four sides
   - **Surface:** Identify scratches, print lines, stains, creases, indentations

2. **Analysis Output**
   - Overall recommendation: **Submit** / **Maybe** / **Skip**
   - Per-factor condition: Excellent / Good / Fair / Poor
   - Per-factor plain-English summary (1-2 sentences explaining what was detected)
   - Confidence score: 0-100% (low confidence triggers "Maybe" recommendation)

3. **Recommendation Logic**
   - **Submit:** All factors Good or better, no critical flaws
   - **Maybe:** Mixed factors (some good, some fair) OR low confidence (<70%)
   - **Skip:** Any factor Poor OR multiple factors Fair OR critical flaw detected

4. **Processing Time**
   - Target: <5 seconds from upload to result
   - Max acceptable: 10 seconds
   - Timeout handling: 30 seconds (return error if exceeded)

**Technical Dependencies:**
- Supabase Edge Function endpoint
- AI/ML model (provider TBD by Architecture)
- Image preprocessing pipeline

**Acceptance Criteria:**
- AC-002.1: Analysis completes within 5 seconds for 90% of scans
- AC-002.2: All four factors are evaluated and reported
- AC-002.3: Recommendation logic is consistent and deterministic
- AC-002.4: Plain-English summaries are human-readable and helpful (verified in user testing)
- AC-002.5: Confidence scores accurately reflect image quality and detectability

---

### FR-003: Results Display (Core)

**Priority:** P0 (MVP blocker)

**Description:** Users receive clear, actionable results with visual and textual feedback on card condition.

**Requirements:**

1. **Results Screen Layout**
   - Top: Card image thumbnail (tappable to view full-size)
   - Prominent recommendation badge: Submit (green) / Maybe (yellow) / Skip (red)
   - Four factor cards showing:
     - Factor name and icon
     - Condition rating (Excellent/Good/Fair/Poor)
     - Plain-English summary
     - Visual indicator (color-coded)
   - Bottom actions: Save / Share / Scan Another

2. **Recommendation Presentation**
   - Large, clear badge with recommendation
   - Supporting headline: "This card looks worth submitting" (Submit) / "Consider the factors carefully" (Maybe) / "Save your grading fee" (Skip)
   - No grade predictions (never show "PSA 9" or numeric estimates)

3. **Factor Details**
   - Expandable factor cards (tap to see more detail)
   - Visual indicators on card image (overlay showing problem areas if detected)
   - Educational tooltips explaining what each factor means

4. **Action Buttons**
   - **Save to History:** Saves scan to local history
   - **Share Result:** Export as image or text for Reddit/Discord posting
   - **Scan Another:** Return to camera for next card
   - **Upgrade (if at scan limit):** Prompt to upgrade to unlimited

**Acceptance Criteria:**
- AC-003.1: Results screen loads within 500ms of receiving API response
- AC-003.2: Recommendation is immediately visible without scrolling
- AC-003.3: All four factors are displayed with clear condition ratings
- AC-003.4: Users can tap factor cards to see expanded details
- AC-003.5: Share functionality generates formatted text or image for social posting

---

### FR-004: Scan History (Core)

**Priority:** P0 (MVP blocker)

**Description:** Users can review past scans to compare cards and make batch submission decisions.

**Requirements:**

1. **History List View**
   - Chronological list of all saved scans (newest first)
   - Each item shows:
     - Card thumbnail
     - Date/time scanned
     - Recommendation badge (Submit/Maybe/Skip)
     - Card type (Pokémon, Baseball, etc.)
   - Pull-to-refresh to reload
   - Search by card type or recommendation

2. **Scan Detail View**
   - Full results from original scan
   - Cannot re-scan or modify (historical record)
   - Delete option (swipe-to-delete or edit mode)

3. **Storage**
   - Store locally on device (Core Data)
   - Store card image thumbnails (compressed, max 500KB each)
   - No cloud sync in v1 (future consideration)

4. **Organization**
   - Filter by recommendation (Submit/Maybe/Skip)
   - Filter by card type
   - Sort by date (newest/oldest)

**Acceptance Criteria:**
- AC-004.1: History list loads within 1 second
- AC-004.2: Users can tap any scan to view full results
- AC-004.3: Scans persist across app restarts
- AC-004.4: Users can delete individual scans
- AC-004.5: Filter and sort options work correctly

---

### FR-005: Free Tier & Paywall (Core)

**Priority:** P0 (MVP blocker)

**Description:** Enforce 3 scans/day limit for free users and present upgrade options at limit.

**Requirements:**

1. **Scan Counting**
   - Track daily scan count per device
   - Reset at midnight local time
   - Show remaining scans in UI ("2 scans left today")
   - Persist count across app restarts

2. **Paywall Trigger**
   - Block 4th scan attempt
   - Show paywall modal with:
     - "You've used your 3 free scans today"
     - Subscription options (monthly/annual)
     - Feature comparison (free vs premium)
     - "Restore Purchases" option
   - Allow dismissal (user can return tomorrow)

3. **Free Tier Limitations**
   - 3 scans per day
   - No batch mode
   - No export functionality
   - History limited to last 30 days (auto-delete older)

4. **Premium Tier Benefits**
   - Unlimited scans
   - Batch mode (scan multiple cards in sequence)
   - Export condition reports (PDF or text)
   - Full history (no auto-deletion)

**Technical Dependencies:**
- StoreKit 2 for subscriptions
- Local storage for scan count and reset timestamp

**Acceptance Criteria:**
- AC-005.1: Scan count accurately tracks daily usage
- AC-005.2: Count resets at midnight local time
- AC-005.3: Paywall appears on 4th scan attempt
- AC-005.4: Subscription purchase unlocks unlimited scans immediately
- AC-005.5: "Restore Purchases" correctly identifies existing subscriptions

---

### FR-006: Subscription Management (Core)

**Priority:** P0 (MVP blocker)

**Description:** Users can subscribe, manage, and restore subscriptions using iOS StoreKit.

**Requirements:**

1. **Subscription Products**
   - Monthly: $4.99/month, auto-renewing
   - Annual: $29.99/year, auto-renewing (40% savings vs monthly)
   - Display both with pricing and value proposition

2. **Purchase Flow**
   - Standard Apple StoreKit purchase sheet
   - Display current subscription status after purchase
   - Handle purchase errors gracefully (show error message, allow retry)

3. **Subscription Status**
   - Check on app launch
   - Display premium badge in settings if subscribed
   - Show expiration date and renewal date
   - "Manage Subscription" button → iOS Settings

4. **Restore Purchases**
   - Available on paywall and settings screen
   - Queries StoreKit for active subscriptions
   - Updates local state immediately
   - Shows success/failure message

5. **Cancellation Handling**
   - Continue premium access until end of billing period
   - Display "Expires on [date]" if cancelled
   - Graceful downgrade (retain history, but enforce scan limit)

**Technical Dependencies:**
- StoreKit 2 for subscriptions
- App Store Connect subscription setup

**Acceptance Criteria:**
- AC-006.1: Users can purchase monthly or annual subscription
- AC-006.2: Subscription status is checked on every app launch
- AC-006.3: Restore Purchases correctly identifies active subscriptions
- AC-006.4: Users retain access until subscription expires
- AC-006.5: Cancelled subscriptions gracefully downgrade to free tier

---

### FR-007: Onboarding (Recommended)

**Priority:** P1 (highly recommended for launch)

**Description:** First-time users see a brief onboarding flow explaining the app and setting expectations.

**Requirements:**

1. **Onboarding Screens (3 screens max)**
   - Screen 1: "Know Before You Grade" — explain the problem and value prop
   - Screen 2: "How It Works" — camera → AI analysis → recommendation
   - Screen 3: "Start with 3 Free Scans" — explain free tier, show subscription pricing

2. **Flow Control**
   - Show once on first launch
   - Skip button available (bottom left)
   - Next/Get Started button (bottom right)
   - Don't show again after completion or skip

3. **Design Considerations**
   - Simple illustrations or screenshots
   - Minimal text (2-3 sentences per screen)
   - Fast (users can skip through in <10 seconds)

**Acceptance Criteria:**
- AC-007.1: Onboarding shows only on first launch
- AC-007.2: Users can skip at any time
- AC-007.3: Onboarding never shows again after completion
- AC-007.4: Users reach scan screen immediately after onboarding

---

### FR-008: Settings (Recommended)

**Priority:** P1 (highly recommended for launch)

**Description:** Users can configure app preferences and access account information.

**Requirements:**

1. **Settings Screen Sections**
   - **Account:** Subscription status, Manage Subscription, Restore Purchases
   - **Preferences:** Default card type, Haptic feedback toggle, Camera tips toggle
   - **About:** App version, Terms of Service, Privacy Policy, Contact Support
   - **Debug (internal builds only):** Clear history, Reset scan count, View logs

2. **Subscription Display**
   - Show active/inactive status
   - Display plan (Monthly/Annual) and renewal date if active
   - "Manage Subscription" → iOS Settings
   - "Restore Purchases" button

3. **Preferences**
   - Default card type: Dropdown selector (Pokémon, Baseball, etc.)
   - Haptic feedback: Toggle (on/off for scan feedback)
   - Camera tips: Toggle (show/hide capture guidance)

4. **Legal & Support**
   - Links to Terms of Service and Privacy Policy (web views or PDFs)
   - Contact Support: Opens email client with pre-filled debug info

**Acceptance Criteria:**
- AC-008.1: Settings screen displays current subscription status accurately
- AC-008.2: Preference changes are saved and applied immediately
- AC-008.3: Legal links open correctly
- AC-008.4: Contact Support pre-fills email with app version and device info

---

### FR-009: Batch Mode (Premium Only)

**Priority:** P2 (post-MVP, premium feature)

**Description:** Premium users can scan multiple cards in rapid succession without returning to home screen.

**Requirements:**

1. **Batch Scan Flow**
   - After completing a scan, show "Scan Next Card" button
   - Immediately return to camera (skip results review)
   - Queue results for batch review at end

2. **Batch Review**
   - List view of all scanned cards in batch
   - Tap to view individual results
   - Bulk actions: Save All, Export All, Delete All

3. **Batch Limits**
   - Max 50 cards per batch
   - Show counter: "Card 3 of 50" during scanning

**Acceptance Criteria:**
- AC-009.1: Premium users see "Scan Next Card" option after scan
- AC-009.2: Batch scan mode allows up to 50 cards
- AC-009.3: All batch results are available for review at end
- AC-009.4: Users can exit batch mode at any time

---

### FR-010: Export Reports (Premium Only)

**Priority:** P2 (post-MVP, premium feature)

**Description:** Premium users can export scan results as formatted reports for record-keeping or sharing.

**Requirements:**

1. **Export Formats**
   - PDF: Formatted condition report with card image and factor breakdown
   - Text: Plain-text summary for pasting into emails/forums
   - Image: Shareable social media image with results overlay

2. **Export Triggers**
   - Individual scan: "Export" button on results screen
   - Batch: "Export All" button in batch review

3. **PDF Report Contents**
   - App logo and header
   - Scan date/time
   - Card image
   - Recommendation (Submit/Maybe/Skip)
   - Four-factor breakdown with ratings and summaries
   - Footer: "Generated by CrispGrade" with disclaimer

**Acceptance Criteria:**
- AC-010.1: Premium users can export individual scans as PDF, text, or image
- AC-010.2: Exported PDFs are formatted professionally
- AC-010.3: Export action uses iOS share sheet for saving/sharing

---

## User Stories & Acceptance Criteria

### Epic 1: Card Scanning

#### US-101: Scan a Card (Core Flow)

**As a** collector  
**I want to** scan my card with my phone camera  
**So that** I can get a condition analysis and submission recommendation

**Acceptance Criteria:**
- Given I am on the home screen
- When I tap "Scan Card"
- Then the camera opens with card detection overlay
- And I see real-time guidance messages
- When I tap the capture button and the image is clear
- Then the scan is submitted for analysis
- And I see a loading indicator with progress message
- When analysis completes
- Then I see my results screen with recommendation and factor breakdown

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 5 story points

---

#### US-102: Get Capture Guidance

**As a** first-time user  
**I want to** receive real-time feedback while positioning my card  
**So that** I capture a high-quality image for accurate analysis

**Acceptance Criteria:**
- Given I am in the camera view
- When the card is not detected or poorly positioned
- Then I see helpful guidance messages ("Move closer", "Improve lighting", etc.)
- When the card is properly positioned and conditions are good
- Then I see "Ready to scan" message
- And the capture button is enabled

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 3 story points

---

#### US-103: Select Card Type

**As a** collector with cards from different sports  
**I want to** specify what type of card I'm scanning  
**So that** the AI analysis is contextually appropriate

**Acceptance Criteria:**
- Given I am about to scan a card
- When I tap the card type selector
- Then I see options: Pokémon, Baseball, Basketball, Football, Other
- When I select a type
- Then it is saved as my default for future scans
- And the AI receives this context with my scan

**Priority:** P1 (recommended for launch)  
**Estimated Effort:** 2 story points

---

### Epic 2: Results & Analysis

#### US-201: View Scan Results

**As a** collector  
**I want to** see a clear recommendation and detailed factor analysis  
**So that** I can decide whether to submit my card for grading

**Acceptance Criteria:**
- Given my scan has completed analysis
- When I view the results screen
- Then I see a prominent recommendation: Submit, Maybe, or Skip
- And I see condition ratings for all four factors: Centering, Corners, Edges, Surface
- And each factor has a plain-English summary explaining what was detected
- When I tap a factor card
- Then I see expanded details and visual indicators on the card image

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 5 story points

---

#### US-202: Understand Recommendations

**As a** casual collector unfamiliar with grading  
**I want to** understand why I received my recommendation  
**So that** I can learn about card condition and improve my assessment skills

**Acceptance Criteria:**
- Given I received a recommendation
- When I view the results
- Then I see clear language like "This card looks worth submitting" (never "will grade PSA 9")
- And each factor summary explains what the AI detected in plain English
- And educational tooltips are available for grading terminology
- When I see "Maybe"
- Then the explanation clarifies which factors are borderline or uncertain

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 3 story points

---

#### US-203: Share Scan Results

**As a** collector active in card communities  
**I want to** share my scan results on Reddit or Discord  
**So that** I can discuss my cards and drive organic awareness of the app

**Acceptance Criteria:**
- Given I have scan results
- When I tap "Share"
- Then I see iOS share sheet options
- And I can export as formatted image (card + results overlay) or text summary
- When I share to Reddit/Discord
- Then the formatted output is clear and includes "Analyzed with CrispGrade"

**Priority:** P1 (recommended for launch)  
**Estimated Effort:** 3 story points

---

### Epic 3: History & Organization

#### US-301: View Scan History

**As a** collector evaluating multiple cards  
**I want to** review my past scans  
**So that** I can compare cards and make batch submission decisions

**Acceptance Criteria:**
- Given I have saved scans in my history
- When I open the History tab
- Then I see a chronological list of all saved scans
- And each item shows: card thumbnail, date, recommendation badge, card type
- When I tap a history item
- Then I see the full original results

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 3 story points

---

#### US-302: Filter and Sort History

**As a** collector with many saved scans  
**I want to** filter and sort my history  
**So that** I can quickly find cards I marked as "Submit"

**Acceptance Criteria:**
- Given I have multiple scans in history
- When I apply a filter (Submit/Maybe/Skip)
- Then I see only scans matching that recommendation
- When I select a sort option (Newest/Oldest)
- Then the list reorders accordingly
- When I use card type filter
- Then I see only scans of that card type

**Priority:** P1 (recommended for launch)  
**Estimated Effort:** 2 story points

---

#### US-303: Delete Scan History

**As a** collector managing my history  
**I want to** delete individual scans  
**So that** I can keep my history relevant and organized

**Acceptance Criteria:**
- Given I have scans in history
- When I swipe left on a history item
- Then I see a "Delete" action
- When I tap "Delete"
- Then the scan is removed from history permanently
- And the card image is deleted from device storage

**Priority:** P1 (recommended for launch)  
**Estimated Effort:** 2 story points

---

### Epic 4: Monetization

#### US-401: Free Daily Scans

**As a** free-tier user  
**I want to** use 3 scans per day  
**So that** I can evaluate the app before subscribing

**Acceptance Criteria:**
- Given I am a free-tier user
- When I open the app
- Then I see my remaining scan count ("2 scans left today")
- When I complete a scan
- Then my count decrements
- When I've used 3 scans
- Then I see the paywall on my next scan attempt
- When the day resets (midnight local time)
- Then my count resets to 3

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 3 story points

---

#### US-402: Subscribe to Unlimited

**As a** collector who scans frequently  
**I want to** subscribe to unlimited scans  
**So that** I can scan as many cards as I need without daily limits

**Acceptance Criteria:**
- Given I hit my daily scan limit
- When the paywall appears
- Then I see subscription options: $4.99/mo and $29.99/yr
- And I see a feature comparison (free vs premium)
- When I tap a subscription option
- Then the iOS purchase sheet appears
- When I complete the purchase
- Then I immediately have unlimited scans
- And the scan count indicator disappears

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 5 story points

---

#### US-403: Restore Purchases

**As a** subscriber using a new device or after reinstalling  
**I want to** restore my subscription  
**So that** I don't lose access to premium features I paid for

**Acceptance Criteria:**
- Given I previously subscribed
- When I reinstall the app or use a new device
- Then I see "Restore Purchases" on the paywall and in settings
- When I tap "Restore Purchases"
- Then the app queries Apple for my subscription status
- When my subscription is found
- Then I immediately regain premium access
- And I see a confirmation message

**Priority:** P0 (MVP blocker)  
**Estimated Effort:** 2 story points

---

### Epic 5: Premium Features

#### US-501: Batch Scan Multiple Cards

**As a** premium subscriber with a binder of cards  
**I want to** scan multiple cards in rapid succession  
**So that** I can efficiently evaluate a whole collection

**Acceptance Criteria:**
- Given I am a premium subscriber
- When I complete a scan
- Then I see a "Scan Next Card" button
- When I tap it
- Then I immediately return to camera (skip results review)
- And my previous scan is queued for later review
- When I finish my batch
- Then I can review all results together

**Priority:** P2 (post-MVP)  
**Estimated Effort:** 5 story points

---

#### US-502: Export Condition Reports

**As a** premium subscriber keeping records  
**I want to** export my scan results as a PDF  
**So that** I have documentation for insurance or resale purposes

**Acceptance Criteria:**
- Given I am a premium subscriber viewing scan results
- When I tap "Export"
- Then I see format options: PDF, Text, Image
- When I select PDF
- Then a formatted condition report is generated
- And the iOS share sheet opens for saving/sharing
- When I open the PDF
- Then it contains: card image, scan date, recommendation, factor breakdown, disclaimer

**Priority:** P2 (post-MVP)  
**Estimated Effort:** 3 story points

---

## Technical Architecture

### High-Level Architecture

```
iOS App (SwiftUI)
    ↓ (HTTPS)
Supabase Edge Function
    ↓
AI/ML Analysis Service
    ↓ (structured JSON)
Supabase Edge Function
    ↓ (HTTPS)
iOS App (results display)
```

**Pattern Reference:** Identical to LeanPick architecture (photo → Supabase Edge Function → structured JSON result).

### Technology Stack

**Platform:** iOS 16.0+  
**Language:** Swift 5.9+  
**UI Framework:** SwiftUI  
**Architecture:** MVVM with Combine  
**Storage:** Core Data for local persistence  
**Networking:** URLSession with async/await  
**Camera:** AVFoundation  
**Computer Vision:** Vision framework (card detection)  
**Subscriptions:** StoreKit 2  
**Image Processing:** CoreImage

### Key Services

#### ScanService

**Responsibility:** Manage card scanning flow and API communication

**Pattern:** Same as LeanPick ScanService

**Key Methods:**
- `scanCard(image: UIImage, cardType: String) async throws -> ScanResult`
- `uploadImage(_ image: UIImage) async throws -> String` (returns image URL)
- `analyzeCard(imageURL: String, cardType: String) async throws -> ScanResult`

**Authentication:**
- No user authentication required (same as LeanPick)
- Use `Config.supabaseAnonKey` as Bearer token
- Edge Function handles rate limiting by device fingerprint

#### SubscriptionService

**Responsibility:** Manage StoreKit 2 subscriptions and entitlements

**Key Methods:**
- `checkSubscriptionStatus() async -> SubscriptionStatus`
- `purchase(_ product: Product) async throws -> Transaction?`
- `restorePurchases() async throws -> Bool`
- `isPremiumUser() -> Bool`

**Subscription Products:**
- `com.crispgrade.monthly` ($4.99/month)
- `com.crispgrade.annual` ($29.99/year)

#### ScanCountService

**Responsibility:** Track and enforce daily scan limits

**Key Methods:**
- `incrementScanCount()`
- `canScan() -> Bool`
- `remainingScans() -> Int`
- `resetIfNeeded()` (called on app launch, checks if midnight passed)

**Storage:**
- UserDefaults: `scanCount`, `lastResetDate`

#### HistoryService

**Responsibility:** Persist and retrieve scan history

**Key Methods:**
- `saveScan(_ scan: ScanResult)`
- `fetchHistory(filter: HistoryFilter?, sort: HistorySort) -> [SavedScan]`
- `deleteScan(_ scanID: UUID)`
- `deleteOldScans(olderThan: Date)` (for free tier 30-day limit)

**Storage:**
- Core Data entity: `SavedScan`

### Dependencies

**External:**
- Supabase Swift SDK (network communication)
- StoreKit 2 (subscriptions)
- AVFoundation (camera)
- Vision (card detection)
- CoreImage (image processing)

**Internal:**
- Shared Config (Supabase keys, API endpoints)
- Shared Models (ScanResult, CardFactor, etc.)

---

## API Contracts

### Supabase Edge Function Endpoint

**Base URL:** `https://[project-id].supabase.co/functions/v1/analyze-card`

**Authentication:**
- Header: `Authorization: Bearer [SUPABASE_ANON_KEY]`
- No user authentication required

**Rate Limiting:**
- Implemented via device fingerprint
- Free tier: 3 requests per device per day
- Premium tier: unlimited (validated via subscription token)

---

### POST /analyze-card

**Description:** Analyze a sports card image and return condition assessment

#### Request

**Headers:**
```
Authorization: Bearer [SUPABASE_ANON_KEY]
Content-Type: application/json
```

**Body:**
```json
{
  "imageUrl": "https://storage.supabase.co/...",
  "cardType": "pokemon",
  "deviceId": "UUID-string",
  "isPremium": false
}
```

**Field Definitions:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `imageUrl` | string | Yes | URL of uploaded card image (Supabase Storage) |
| `cardType` | string | Yes | Type of card: `pokemon`, `baseball`, `basketball`, `football`, `other` |
| `deviceId` | string | Yes | Device UUID for rate limiting |
| `isPremium` | boolean | No | Whether user is premium subscriber (default: false) |

#### Response (Success)

**Status:** 200 OK

**Body:**
```json
{
  "recommendation": "submit",
  "confidence": 85,
  "factors": {
    "centering": {
      "rating": "good",
      "summary": "Borders are well-balanced with slight variance on the left side. Centering measures approximately 55/45 left-to-right and 52/48 top-to-bottom, which is acceptable for grading.",
      "details": {
        "leftRightRatio": "55/45",
        "topBottomRatio": "52/48"
      }
    },
    "corners": {
      "rating": "excellent",
      "summary": "All four corners are sharp with no visible wear, whitening, or fraying. Corners appear pristine under magnification.",
      "details": {
        "topLeft": "excellent",
        "topRight": "excellent",
        "bottomLeft": "excellent",
        "bottomRight": "excellent"
      }
    },
    "edges": {
      "rating": "good",
      "summary": "Edges are clean with minimal wear. Minor whitening detected on the bottom edge, likely from handling. No chipping or major defects.",
      "details": {
        "top": "excellent",
        "right": "excellent",
        "bottom": "good",
        "left": "excellent"
      }
    },
    "surface": {
      "rating": "excellent",
      "summary": "Surface is clean with no scratches, print lines, or indentations. Gloss is uniform with no visible damage under lighting analysis.",
      "details": {
        "scratches": false,
        "printLines": false,
        "stains": false,
        "creases": false
      }
    }
  },
  "processingTimeMs": 3847,
  "timestamp": "2026-02-28T22:30:15Z"
}
```

**Field Definitions:**

| Field | Type | Description |
|-------|------|-------------|
| `recommendation` | string | Overall recommendation: `submit`, `maybe`, `skip` |
| `confidence` | integer | Confidence score 0-100 (low confidence <70 triggers "maybe") |
| `factors` | object | Condition assessment for each of 4 factors |
| `factors[].rating` | string | Factor rating: `excellent`, `good`, `fair`, `poor` |
| `factors[].summary` | string | Plain-English explanation (1-2 sentences) |
| `factors[].details` | object | Structured data about specific measurements/defects |
| `processingTimeMs` | integer | Time taken for AI analysis (for monitoring) |
| `timestamp` | string | ISO 8601 timestamp of analysis |

**Recommendation Logic:**
- `submit`: All factors `good` or better, no critical flaws
- `maybe`: Mixed factors OR confidence < 70
- `skip`: Any factor `poor` OR multiple factors `fair`

#### Response (Error - Rate Limit)

**Status:** 429 Too Many Requests

**Body:**
```json
{
  "error": "rate_limit_exceeded",
  "message": "Daily scan limit reached. Upgrade to premium for unlimited scans.",
  "retryAfter": 43200,
  "upgradeUrl": "crispgrade://subscribe"
}
```

**Field Definitions:**

| Field | Type | Description |
|-------|------|-------------|
| `error` | string | Error code: `rate_limit_exceeded` |
| `message` | string | Human-readable error message |
| `retryAfter` | integer | Seconds until rate limit resets (midnight local time) |
| `upgradeUrl` | string | Deep link to subscription flow |

#### Response (Error - Image Quality)

**Status:** 400 Bad Request

**Body:**
```json
{
  "error": "image_quality_insufficient",
  "message": "Image quality is too low for accurate analysis. Please ensure good lighting and the card fills the frame.",
  "issues": ["resolution_low", "blurry", "poor_lighting"]
}
```

**Field Definitions:**

| Field | Type | Description |
|-------|------|-------------|
| `error` | string | Error code: `image_quality_insufficient` |
| `message` | string | Human-readable guidance |
| `issues` | array | List of detected quality issues |

**Possible Issues:**
- `resolution_low`: Image below minimum resolution (2000x2000px)
- `blurry`: Motion blur or out of focus
- `poor_lighting`: Underexposed or overexposed
- `card_not_detected`: Unable to detect card edges
- `glare`: Reflective glare obscuring card surface

#### Response (Error - Timeout)

**Status:** 504 Gateway Timeout

**Body:**
```json
{
  "error": "analysis_timeout",
  "message": "Analysis took too long. Please try again.",
  "timeoutSeconds": 30
}
```

#### Response (Error - Server)

**Status:** 500 Internal Server Error

**Body:**
```json
{
  "error": "analysis_failed",
  "message": "An unexpected error occurred during analysis. Please try again.",
  "requestId": "req_xyz123"
}
```

---

### Image Upload Endpoint

**Endpoint:** Supabase Storage bucket: `card-scans`

**Process:**
1. iOS app uploads image to Supabase Storage
2. Receives back public URL
3. Passes URL to `/analyze-card` endpoint

**Upload Request:**
```
POST https://[project-id].supabase.co/storage/v1/object/card-scans/{filename}
Authorization: Bearer [SUPABASE_ANON_KEY]
Content-Type: image/jpeg
Body: [binary image data]
```

**Upload Response:**
```json
{
  "Key": "card-scans/abc123.jpg",
  "Id": "abc123"
}
```

**Image URL:**
```
https://[project-id].supabase.co/storage/v1/object/public/card-scans/abc123.jpg
```

**Storage Rules:**
- Public read access (images are not sensitive)
- Images auto-delete after 7 days (reduce storage costs, users save to device)
- Max file size: 10MB

---

## Data Models

### ScanResult

**Description:** Represents a completed card scan analysis

```swift
struct ScanResult: Codable, Identifiable {
    let id: UUID
    let timestamp: Date
    let imageURL: String?  // Optional: may be deleted after 7 days
    let cardType: CardType
    let recommendation: Recommendation
    let confidence: Int
    let factors: [CardFactor]
    let processingTimeMs: Int?
}

enum Recommendation: String, Codable {
    case submit
    case maybe
    case skip
}

enum CardType: String, Codable, CaseIterable {
    case pokemon
    case baseball
    case basketball
    case football
    case other
    
    var displayName: String {
        switch self {
        case .pokemon: return "Pokémon"
        case .baseball: return "Baseball"
        case .basketball: return "Basketball"
        case .football: return "Football"
        case .other: return "Other"
        }
    }
}
```

### CardFactor

**Description:** Condition assessment for one of the four grading factors

```swift
struct CardFactor: Codable, Identifiable {
    let id: UUID
    let name: FactorName
    let rating: FactorRating
    let summary: String
    let details: [String: AnyCodable]  // Flexible structure for factor-specific data
}

enum FactorName: String, Codable, CaseIterable {
    case centering
    case corners
    case edges
    case surface
    
    var displayName: String {
        rawValue.capitalized
    }
    
    var icon: String {
        switch self {
        case .centering: return "square.split.2x2"
        case .corners: return "square.fill.on.square"
        case .edges: return "square.on.square.dashed"
        case .surface: return "sparkles"
        }
    }
}

enum FactorRating: String, Codable {
    case excellent
    case good
    case fair
    case poor
    
    var color: Color {
        switch self {
        case .excellent: return .green
        case .good: return .blue
        case .fair: return .orange
        case .poor: return .red
        }
    }
}
```

### SavedScan (Core Data)

**Description:** Persisted scan history on device

**Entity:** `SavedScan`

**Attributes:**

| Name | Type | Optional | Description |
|------|------|----------|-------------|
| `id` | UUID | No | Unique identifier |
| `timestamp` | Date | No | When scan was performed |
| `cardType` | String | No | Card type (enum raw value) |
| `recommendation` | String | No | Recommendation (enum raw value) |
| `confidence` | Int16 | No | Confidence score 0-100 |
| `imageData` | Binary Data | Yes | Compressed thumbnail (max 500KB) |
| `factorsJSON` | String | No | JSON-encoded array of CardFactor |
| `createdAt` | Date | No | Record creation timestamp |

**Indexes:**
- `timestamp` (descending, for chronological list)
- `recommendation` (for filtering)
- `cardType` (for filtering)

**Deletion Rules:**
- Free tier: Auto-delete scans older than 30 days (check on app launch)
- Premium tier: No auto-deletion

### UserPreferences (UserDefaults)

**Description:** User-specific settings and state

**Keys:**

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `defaultCardType` | String | "other" | Last selected card type |
| `hapticFeedbackEnabled` | Bool | true | Haptic feedback toggle |
| `cameraTipsEnabled` | Bool | true | Show/hide capture guidance |
| `scanCount` | Int | 0 | Current daily scan count |
| `lastResetDate` | Date | nil | Last midnight reset timestamp |
| `onboardingCompleted` | Bool | false | Whether onboarding was shown |
| `subscriptionStatus` | String | "free" | Current subscription tier |
| `subscriptionExpiryDate` | Date | nil | When subscription expires |

### SubscriptionStatus

**Description:** Current subscription state

```swift
enum SubscriptionStatus: String, Codable {
    case free
    case subscribed
    case expired
    case cancelled  // Cancelled but still active until expiry
}

struct SubscriptionInfo: Codable {
    let status: SubscriptionStatus
    let productId: String?  // com.crispgrade.monthly or .annual
    let expiryDate: Date?
    let isInTrialPeriod: Bool
    let willAutoRenew: Bool
}
```

---

## Edge Cases & Error Handling

### Image Quality Issues

**Edge Case:** User captures blurry, poorly lit, or low-resolution image

**Detection:**
- Vision framework pre-validation before upload
- Backend validation after upload

**Handling:**
1. **Pre-upload (iOS):** Show warning toast: "Image may be too blurry. Retake for best results?"
2. **Post-upload (Backend):** Return 400 error with specific issues
3. **iOS Response:** Show error modal with guidance: "Image quality too low. Try: [list of issues]" with "Retake" button

**User Experience:**
- Don't block capture (user may choose to proceed)
- Do warn before upload (save API call + user time)
- Do count failed scans toward daily limit (prevent abuse)

---

### Card Not Detected

**Edge Case:** Card edges not detectable (busy background, card blends in)

**Detection:**
- Vision framework during capture (real-time)
- Backend as fallback

**Handling:**
1. **During capture:** Show persistent warning: "Card not detected. Try a plain background."
2. **If uploaded anyway:** Backend returns 400 error
3. **iOS Response:** Show guidance modal with example image of good setup

**User Experience:**
- Encourage plain background in onboarding and camera tips
- Don't block capture (user may have valid reason)

---

### API Timeout

**Edge Case:** Backend analysis takes >30 seconds

**Causes:**
- High API load
- Complex image requiring extra processing
- Network issues

**Handling:**
1. **iOS:** Show timeout error after 30s
2. **Message:** "Analysis is taking longer than expected. Please try again."
3. **Action:** Offer "Retry" button (resubmits same image URL)
4. **Scan Count:** Do not increment on timeout (user gets a retry)

**Monitoring:**
- Log timeout rate (if >5%, investigate backend performance)

---

### Network Failure

**Edge Case:** No internet connection during scan

**Detection:**
- NWPathMonitor for network status
- URLSession error codes

**Handling:**
1. **Pre-scan:** Check network status, show warning if offline: "No internet connection. Scan will be queued."
2. **During upload:** Show error: "Upload failed. Check your connection."
3. **Retry:** Offer "Retry" button
4. **Queue (future):** Save scan locally, retry when online

**User Experience:**
- Clear messaging about offline state
- Don't waste user's time capturing if offline (warn first)

---

### Subscription Edge Cases

#### Recently Cancelled Subscription

**Edge Case:** User cancelled but subscription hasn't expired yet

**Handling:**
- Continue showing premium features until expiry
- Display "Your subscription expires on [date]" in settings
- Show re-subscribe prompt 3 days before expiry

#### Expired Subscription During Scan

**Edge Case:** Subscription expires while user is in middle of scan

**Handling:**
- Allow current scan to complete (user started it while premium)
- Next scan triggers paywall
- Graceful messaging: "Your subscription has expired. Upgrade to continue."

#### Restore Purchases - No Subscription Found

**Edge Case:** User taps "Restore Purchases" but has no active subscription

**Handling:**
- Show message: "No active subscriptions found. If you recently subscribed, please wait a few minutes and try again."
- Provide "Contact Support" link if issue persists

#### Purchase Interrupted

**Edge Case:** User starts purchase but cancels or app crashes

**Handling:**
- StoreKit 2 automatically handles transaction state
- On next app launch, check for pending transactions
- Complete or rollback as appropriate

---

### Scan Count Edge Cases

#### Time Zone Changes

**Edge Case:** User travels across time zones, midnight reset timing shifts

**Handling:**
- Reset scan count at midnight in current device time zone
- If user gains hours (travel west), they get reset earlier (acceptable)
- If user loses hours (travel east), reset may be delayed (acceptable)
- Alternative (future): Reset based on UTC for consistency

#### Device Time Manipulation

**Edge Case:** User manually changes device time to reset scan count

**Handling:**
- No prevention in v1 (not worth complexity for $5/mo product)
- Future: Backend-based rate limiting using server time
- Minimal impact: Users willing to manipulate time are unlikely to subscribe anyway

---

### History Storage Limits

**Edge Case:** Free user hits 30-day history limit

**Handling:**
- On app launch, check for scans older than 30 days
- Auto-delete oldest scans exceeding limit
- Show one-time toast: "Scans older than 30 days are deleted on free tier. Upgrade for full history."

**Edge Case:** User accumulates hundreds of scans (storage bloat)

**Handling:**
- Premium users: No auto-deletion
- Offer manual "Clear History" in settings
- Store compressed thumbnails (max 500KB each = ~100 scans per 50MB)

---

### Concurrent Scans

**Edge Case:** User rapidly taps "Scan" button multiple times

**Handling:**
- Disable scan button while scan is in progress
- Show loading indicator on button
- Ignore duplicate taps (debounce)

---

### Backend Errors

#### 500 Internal Server Error

**Handling:**
- Show error message: "Something went wrong. Please try again."
- Provide "Retry" button
- Log error with request ID for debugging
- Don't count toward scan limit

#### Unexpected JSON Structure

**Handling:**
- Catch decoding errors
- Show error: "Unable to process results. Please contact support."
- Log full response for debugging
- Don't count toward scan limit

---

### Camera Permission Denied

**Edge Case:** User denies camera access on first launch or in settings

**Handling:**
1. **On first launch:** Request camera permission when user taps "Scan"
2. **If denied:** Show modal: "CrispGrade needs camera access to scan cards."
3. **Action:** "Open Settings" button (deep links to iOS Settings)
4. **Alternative:** "Import from Photos" option (for users who prefer gallery)

---

### StoreKit Errors

#### Payment Failed

**Handling:**
- Show StoreKit's native error message
- Offer "Try Again" option
- Provide "Contact Support" if issue persists

#### Receipt Validation Failed

**Handling:**
- Retry receipt validation up to 3 times
- If still fails, temporarily grant premium access (max 24 hours)
- Schedule background check to re-validate
- Notify user if issue persists: "We're having trouble verifying your subscription. Please contact support."

---

## Success Metrics & KPIs

### Primary Metrics (Product Success)

#### Metric: Daily Active Users (DAU)

**Definition:** Unique users who perform at least one scan per day

**Target:** 1,000 DAU within 6 months of launch

**Why it matters:** Core engagement indicator—users who scan regularly are likely to convert

**Measurement:** Analytics event: `scan_completed`

---

#### Metric: Free-to-Paid Conversion Rate

**Definition:** % of users who hit the paywall (3+ scans) that subscribe

**Target:** 10% conversion rate (industry standard for freemium productivity apps)

**Why it matters:** Direct revenue driver

**Measurement:** 
- Event: `paywall_shown`
- Event: `subscription_purchased`
- Calculation: `subscription_purchased / paywall_shown`

---

#### Metric: Monthly Recurring Revenue (MRR)

**Definition:** Total monthly subscription revenue

**Target:**
- Month 1: $500 MRR (100 subscribers)
- Month 3: $2,500 MRR (500 subscribers)
- Month 6: $5,000 MRR (1,000 subscribers)

**Why it matters:** Core business sustainability metric

**Measurement:** Apple App Store reports + internal tracking

---

#### Metric: 30-Day Retention Rate

**Definition:** % of users who return to the app 30 days after first scan

**Target:** 40% retention at day 30

**Why it matters:** Indicates product provides ongoing value, predicts long-term subscriber growth

**Measurement:**
- Cohort analysis by first scan date
- Track active days in subsequent 30-day window

---

### Secondary Metrics (User Behavior)

#### Metric: Average Scans per Free User

**Definition:** Mean number of scans free users complete before churning or converting

**Target:** 5-8 scans total (demonstrates value before/at paywall)

**Why it matters:** Indicates whether 3 free scans is enough to demonstrate value

**Measurement:** Track `scan_completed` events per user, segment by free/paid

---

#### Metric: Time to First Scan

**Definition:** Time from app install to first completed scan

**Target:** <2 minutes median

**Why it matters:** Quick time-to-value improves retention

**Measurement:**
- Event: `app_installed`
- Event: `scan_completed`
- Calculate delta per user

---

#### Metric: Scan Success Rate

**Definition:** % of scan attempts that complete successfully (vs errors/timeouts)

**Target:** >95% success rate

**Why it matters:** Technical quality indicator—low success rate kills engagement

**Measurement:**
- Event: `scan_submitted`
- Event: `scan_completed`
- Event: `scan_failed` (with error type)

---

#### Metric: Share Rate

**Definition:** % of scan results that are shared via iOS share sheet

**Target:** 15% of scans are shared

**Why it matters:** Viral growth driver—shared results on Reddit/Discord = organic acquisition

**Measurement:**
- Event: `share_tapped`
- Calculation: `share_tapped / scan_completed`

---

#### Metric: Recommendation Distribution

**Definition:** % of scans resulting in Submit / Maybe / Skip

**Target:** 
- Submit: 30-40% (signals value—users get positive recommendations)
- Maybe: 20-30% (appropriate for borderline cards)
- Skip: 30-40% (demonstrates AI is discerning, saves user money)

**Why it matters:** Distribution indicates AI quality and positioning. Too many "Submit" = users don't trust AI. Too many "Skip" = users feel discouraged.

**Measurement:**
- Track `recommendation` field in `scan_completed` event
- Weekly dashboard review

---

### Monetization Metrics

#### Metric: Average Revenue Per User (ARPU)

**Definition:** Total revenue / total users (monthly)

**Target:** $0.50 ARPU (assumes 10% conversion at $4.99/mo)

**Why it matters:** Measures monetization efficiency

**Measurement:** `total_subscription_revenue / total_users`

---

#### Metric: Subscriber Churn Rate

**Definition:** % of subscribers who cancel per month

**Target:** <5% monthly churn

**Why it matters:** High churn means product isn't delivering sustained value

**Measurement:** Track cancellations via App Store Connect

**Action triggers:**
- If churn >10%, conduct user interviews to understand why
- If churn >15%, consider product changes or pricing adjustment

---

#### Metric: Annual vs Monthly Subscriber Mix

**Definition:** % of subscribers on annual plan

**Target:** 40% on annual plan (strong commitment signal)

**Why it matters:** Annual subscribers have lower churn, higher LTV, better cash flow

**Measurement:** Track product IDs of active subscriptions

---

### Acquisition Metrics

#### Metric: Organic vs Paid Installs

**Definition:** % of installs from organic (App Store search, word-of-mouth) vs paid ads

**Target:** >80% organic (low CAC, community-driven growth)

**Why it matters:** Card communities are tight-knit; paid ads may not be efficient

**Measurement:** iOS attribution APIs + UTM tracking

---

#### Metric: Viral Coefficient

**Definition:** Average number of new users generated by each existing user (via shares, referrals)

**Target:** 0.3+ viral coefficient (30% of users bring 1 new user)

**Why it matters:** Enables sustainable organic growth

**Measurement:**
- Track app referrals (if implemented)
- Estimate from share events and subsequent installs

---

### Technical Quality Metrics

#### Metric: Average Analysis Time

**Definition:** Mean time from image upload to result display

**Target:** <5 seconds (p95 <10 seconds)

**Why it matters:** Speed = perceived quality; slow scans hurt retention

**Measurement:** Track `processingTimeMs` from API response

---

#### Metric: Image Quality Rejection Rate

**Definition:** % of scans that fail due to poor image quality

**Target:** <5%

**Why it matters:** High rejection rate = poor user experience, wasted scan count

**Measurement:** Track `scan_failed` events with `reason: image_quality_insufficient`

---

#### Metric: API Error Rate

**Definition:** % of API requests that return 500 errors

**Target:** <1%

**Why it matters:** Reliability is critical for paid product

**Measurement:** Backend error logs + Sentry/monitoring

---

### Alerts & Action Triggers

**If conversion rate drops below 5%:** Review paywall messaging, pricing, or feature set

**If churn exceeds 10%:** Conduct user interviews, assess product-market fit

**If scan success rate drops below 90%:** Investigate backend issues or image quality detection

**If retention at day 30 drops below 30%:** Re-evaluate onboarding, feature visibility, or core value prop

**If share rate drops below 10%:** Review share UX, add incentives, or improve share templates

---

## Platform Requirements

### iOS Version & Device Compatibility

**Minimum iOS Version:** iOS 16.0

**Rationale:**
- StoreKit 2 (subscriptions) requires iOS 15.0+
- SwiftUI improvements in iOS 16 (NavigationStack, etc.)
- Vision framework card detection performs best on iOS 16+
- ~85% of iOS users on iOS 16+ as of 2026

**Supported Devices:**
- iPhone 8 and newer (A11 Bionic chip or later)
- Camera requirement: All supported iPhones have adequate cameras for card scanning
- iPad: Supported (universal app), but primary focus is iPhone

**Excluded Devices:**
- iPhone 7 and older (iOS 15 max, insufficient processing power for real-time card detection)
- iPod Touch (no camera on recent models, small user base)

---

### Device Capabilities Required

**Camera:**
- Rear camera required (for scanning)
- Minimum 8MP resolution (all iPhone 8+ meet this)
- Autofocus and flash (standard on all supported devices)

**Storage:**
- Minimum 50MB for app and scan history (with 100 saved scans)

**Network:**
- Internet connection required for scanning (uploads + API calls)
- Offline history viewing supported

**Permissions:**
- Camera access (required for scanning)
- Photo library access (optional, for importing existing images)
- Notifications (optional, for subscription reminders)

---

### SwiftUI & Technology Requirements

**UI Framework:** SwiftUI (no UIKit dependencies)

**Why SwiftUI:**
- Faster development (50%+ less code than UIKit)
- Modern, declarative UI matches iOS design language
- Camera integration via UIViewControllerRepresentable is straightforward
- Combines well with Combine for reactive data flow

**Architecture Pattern:** MVVM with Combine

**Key Libraries:**
- AVFoundation (camera capture)
- Vision (card edge detection)
- CoreImage (image processing)
- StoreKit 2 (subscriptions)
- Supabase Swift SDK (networking)

**No Third-Party UI Libraries:**
- Use native SwiftUI components exclusively
- Custom components only where necessary (factor rating cards, scan overlay)

---

### Accessibility Requirements

**VoiceOver Support:**
- All buttons and interactive elements labeled
- Scan results readable by VoiceOver (structured factor summaries)
- Camera capture guidance announced audibly

**Dynamic Type:**
- All text scales with user's preferred text size
- Layouts adapt to larger text (no clipping or overlap)

**Color Contrast:**
- Meets WCAG AA standards (4.5:1 for body text)
- Recommendation badges use both color and text (not color-only)

**Haptic Feedback:**
- Scan success: Success haptic
- Scan failure: Error haptic
- Paywall trigger: Warning haptic
- User-toggleable in settings

---

### Localization (Future)

**v1 Launch:** English only (US market focus)

**Post-Launch:** Expand to major card collecting markets
- Spanish (Latin America has growing Pokémon market)
- Japanese (huge card collecting culture)
- German, French (European markets)

**Localization Considerations:**
- All user-facing strings use NSLocalizedString
- Factor summaries from API must support multi-language (future backend work)

---

### Performance Requirements

**App Launch Time:**
- Cold launch: <2 seconds to home screen
- Warm launch: <1 second

**Camera Load Time:**
- <1 second from tap to camera view displayed

**History Load Time:**
- <1 second to display 100 scans

**Memory Usage:**
- <150MB RAM during normal operation
- <300MB during scan processing (image + analysis)

**Battery Impact:**
- Scanning should not drain >5% battery per 10 scans
- Background processing: None (app is foreground-only)

---

### Data Storage

**Local Storage (Core Data):**
- Scan history: ~5KB per saved scan (JSON + metadata)
- Image thumbnails: 500KB per scan (JPEG compressed)
- 100 saved scans = ~50MB storage

**Cloud Storage (Supabase):**
- Full-resolution images: Stored 7 days then auto-deleted
- No user data stored server-side (stateless API)

---

### Security & Privacy

**Data Collection:**
- No personal information collected (no account system in v1)
- Device ID used for rate limiting (UUID, not tied to identity)
- Card images uploaded to Supabase, deleted after 7 days

**Privacy Policy:**
- Card images are not used for training or shared with third parties
- AI analysis is ephemeral (results returned, data not retained)
- Subscription handled by Apple (CrispGrade never sees payment info)

**App Store Privacy Nutrition Label:**
- Data Collected: None
- Data Linked to User: None (device ID is not personally identifiable)

---

## Legal & Positioning Constraints

### Critical Legal Distinction

**CrispGrade is a pre-screening tool, NOT a grade predictor.**

This distinction is legally necessary and practically defensible:

**❌ Grade Predictor (DO NOT DO):**
- "This card will grade PSA 9"
- "Estimated grade: BGS 8.5"
- "Predicted: SGC 9"

**✅ Pre-Screening Tool (CORRECT):**
- "This card looks worth submitting"
- "Condition suggests professional grading could add value"
- "Consider submission based on condition factors"

**Why This Matters:**

1. **Liability:** If we predict "PSA 9" and the card grades PSA 7, users may feel misled or claim financial loss. A recommendation framing ("looks worth submitting") is defensible as decision-support, not a guarantee.

2. **Accuracy:** Even professional graders disagree on exact grades. PSA 9 vs PSA 8 can be subjective. Our AI can assess condition factors reliably, but predicting exact numeric grades is both impossible and unnecessary.

3. **User Expectations:** "Submit/Maybe/Skip" recommendations set appropriate expectations. Users understand they're getting a decision aid, not a crystal ball.

4. **Market Positioning:** Grading companies (PSA, BGS) may view grade predictors as competitive threats. Pre-screening tools are complementary—they help users submit better cards, which benefits graders.

---

### Output Language Guidelines

**Recommendation Headlines:**

- **Submit:** "This card looks worth submitting for grading"
- **Maybe:** "Consider the condition factors carefully before submitting"
- **Skip:** "This card may not justify grading costs based on condition"

**Factor Summaries:**

- Use descriptive language: "sharp corners," "well-centered," "minor edge wear"
- Avoid numeric predictions: Never say "PSA 9 corners" or "BGS 8 centering"
- Educational tone: Explain what was detected and why it matters

**Share Templates:**

When users share results on Reddit/Discord, format must reinforce positioning:

```
I scanned my [Card Name] with CrispGrade:
- Recommendation: Submit
- Centering: Good (slight left bias)
- Corners: Excellent (sharp, no wear)
- Edges: Good (minor bottom whitening)
- Surface: Excellent (clean, no damage)

Looks like this one's worth sending to PSA! 📦
```

**NOT:**
```
CrispGrade predicted PSA 9 for my [Card Name]! 🎉
```

---

### Disclaimer Text

**In-App Disclaimer (Settings → About):**

"CrispGrade provides condition assessments to help collectors make informed decisions about professional grading submissions. Our recommendations are based on AI analysis of visible card factors and should not be interpreted as guaranteed grading outcomes. Actual grades depend on professional grader evaluation and may vary. CrispGrade is not affiliated with PSA, BGS, SGC, or any grading company."

**Terms of Service (Key Clauses):**

1. **No Guarantee of Grading Outcome:** CrispGrade does not guarantee or predict actual grading results from PSA, BGS, SGC, or other professional grading services.

2. **Decision Support Tool:** CrispGrade provides informational assessments to aid user decision-making. Users are solely responsible for submission decisions.

3. **No Liability for Financial Loss:** CrispGrade is not liable for any financial loss resulting from grading submissions, card valuations, or market changes.

4. **Image Usage:** Uploaded card images are used solely for analysis and are deleted after 7 days. Images are not used for training or shared with third parties.

---

### Trademark Considerations

**Third-Party Trademarks:**

CrispGrade will reference grading companies (PSA, BGS, SGC) in educational contexts. Ensure compliance:

- Use trademarks only in descriptive, non-confusing ways
- Never imply affiliation, endorsement, or partnership
- Include disclaimer: "PSA, BGS, and SGC are trademarks of their respective owners. CrispGrade is not affiliated with any grading company."

**Card Brands:**

Pokémon, MLB, NBA, NFL are trademarked. Guidelines:

- Use only in descriptive contexts ("scan Pokémon cards")
- Never imply official partnership
- Do not use logos without permission

---

### App Store Guidelines Compliance

**Guideline 5.1.1 (Data Collection and Storage):**
- Comply by not collecting personal information
- Device ID for rate limiting is not personally identifiable

**Guideline 3.1.1 (In-App Purchase):**
- All subscriptions use Apple StoreKit (compliant)
- No external payment links

**Guideline 2.3.8 (Metadata Accuracy):**
- App Store description must clarify positioning: "pre-screening tool to help decide whether cards are worth grading" (never "predict your card's grade")

**Guideline 5.1.2 (Privacy Policy):**
- Required (even with minimal data collection)
- Clearly state: card images deleted after 7 days, no personal data retained

---

## Out of Scope (v1)

The following features are intentionally excluded from v1 to ensure focused MVP launch:

### User Accounts / Cloud Sync

**Why excluded:** Adds complexity (authentication, backend storage) without clear v1 value. Local-only storage is sufficient for single-device users.

**Future consideration:** Add if users request cross-device sync or want to share history across platforms.

---

### Social Features

**Why excluded:** No built-in commenting, favoriting, or community features. Users can share via iOS share sheet to existing communities (Reddit, Discord).

**Future consideration:** In-app community or leaderboard if organic sharing proves highly successful.

---

### Grading Company Integration

**Why excluded:** No API partnerships with PSA, BGS, or SGC for submission tracking or bulk uploads.

**Future consideration:** Partner with grading companies to offer in-app submission (low priority, regulatory complexity).

---

### Card Recognition / Database Lookup

**Why excluded:** App does not identify specific cards (e.g., "1999 Charizard Base Set Holo"). Users manually know what card they're scanning.

**Future consideration:** Add card recognition via OCR or image search if users request it for inventory management.

---

### Market Value Estimates

**Why excluded:** No pricing data or market value predictions. Focused solely on condition assessment.

**Future consideration:** Integrate with eBay API or TCGPlayer for estimated value based on condition (post-PMF).

---

### Multi-Language Support

**Why excluded:** English-only for v1 (US market focus).

**Future consideration:** Localize for Spanish, Japanese, German, French once PMF is proven in US.

---

### Batch Export / Spreadsheet Generation

**Why excluded:** Premium export is PDF/text/image only. No CSV or Excel export for bulk record-keeping.

**Future consideration:** Add for semi-pro users who want business-grade documentation.

---

### Grading Simulations / Training Mode

**Why excluded:** No educational mode where users can practice grading and compare to AI assessments.

**Future consideration:** Gamified learning feature to help new collectors improve their skills.

---

### Apple Watch or iPad-Optimized UI

**Why excluded:** iPhone-first design. iPad is supported (universal app) but not optimized.

**Future consideration:** iPad split-view for side-by-side card comparison if iPad usage is significant.

---

### Offline Mode / Local AI

**Why excluded:** All analysis requires internet connection (cloud-based AI). No on-device ML models.

**Future consideration:** On-device Core ML model for instant results (if feasible, latency/accuracy tradeoff).

---

## Appendix: User Flows

### Primary Flow: Free User First Scan

1. User opens app (first launch)
2. Onboarding (3 screens): Problem → How It Works → Free Tier
3. Tap "Scan Card"
4. Camera opens with overlay and guidance
5. Select card type (dropdown): Pokémon
6. Position card, tap capture when "Ready to scan"
7. Loading indicator: "Analyzing card condition..."
8. Results screen: "Submit" recommendation
9. Review four factors (tap to expand)
10. Tap "Save to History"
11. Return to home (see "2 scans left today")

---

### Secondary Flow: Free User Hits Paywall

1. User completes 3rd scan of the day
2. Returns to home, sees "0 scans left today"
3. Tap "Scan Card"
4. Paywall modal appears:
   - "You've used your 3 free scans today"
   - Subscription options: $4.99/mo, $29.99/yr
   - Feature comparison
5. User selects $4.99/mo
6. iOS StoreKit purchase sheet
7. User completes purchase
8. Confirmation: "You're now a premium member!"
9. Return to home, "Unlimited scans" badge
10. Tap "Scan Card" → no limit

---

### Tertiary Flow: Premium User Batch Scan

1. Premium user on home screen
2. Tap "Scan Card"
3. Camera opens, scan first card
4. Results screen: "Submit" recommendation
5. Tap "Scan Next Card" (premium only)
6. Camera opens immediately (skip review)
7. Scan second card
8. Tap "Scan Next Card"
9. Scan third card
10. Tap "Review Batch"
11. Batch review: List of 3 scans
12. Tap any scan to view full results
13. Tap "Export All" → select PDF
14. iOS share sheet → save to Files or share

---

## Appendix: Open Questions for Architecture

**Q1: AI/ML Provider**

Which AI service will power the card analysis?

- Options: OpenAI Vision API, Google Cloud Vision, Custom model (hosted where?)
- Considerations: Cost per scan, latency, accuracy for card grading factors

**Q2: Image Storage Duration**

7-day auto-deletion is proposed. Is this sufficient for debugging and model improvement?

- Alternative: Store images longer in a separate bucket for training/improvement
- Privacy: Must disclose if images retained beyond 7 days

**Q3: Rate Limiting Strategy**

Device UUID-based rate limiting in v1. Concerns about abuse?

- Alternative: Require anonymous account (email-only, no password) for rate limiting
- Tradeoff: Friction vs abuse prevention

**Q4: Subscription Receipt Validation**

Where does receipt validation happen?

- Option A: Client-side (StoreKit 2 auto-handles, simple)
- Option B: Server-side (Supabase Edge Function validates with Apple, more secure)

**Q5: Error Logging & Monitoring**

Which service for error tracking and performance monitoring?

- Options: Sentry, Firebase Crashlytics, custom logging to Supabase
- Need: Real-time alerts for API errors, crash reporting

---

## Appendix: Competitive Landscape

### Direct Competitors

**CardGrader AI (Hypothetical):**
- Similar concept, if exists
- Differentiation: CrispGrade positioning (pre-screening, not prediction) and freemium model

**Reddit/Discord Communities:**
- Free, human feedback
- Slow (hours to days), inconsistent quality
- CrispGrade advantage: Instant, consistent, private

### Indirect Competitors

**Professional Grading Companies (PSA, BGS, SGC):**
- Not competitive (complementary)
- CrispGrade drives more submissions by helping users select better cards

**Card Inventory Apps (TCGPlayer, Cardboard, Collx):**
- Focus on inventory management and pricing
- CrispGrade focuses on grading decisions
- Potential integration partner (future)

### Market Opportunity

**No dominant player** in pre-grading assessment space = blue ocean opportunity

**Barriers to entry:**
- AI model training for card condition assessment (technical complexity)
- Trust in AI recommendations (reputation takes time)

**CrispGrade advantages:**
- First-mover in freemium card grading assistant
- Clear positioning (not competing with grading companies)
- Community-driven growth (Reddit, Discord, YouTube)

---

## Appendix: Launch Checklist

### Pre-Launch (4 weeks before)

- [ ] App Store listing (description, screenshots, video)
- [ ] Privacy Policy and Terms of Service finalized (reviewed by legal)
- [ ] Beta testing with 20-50 collectors (TestFlight)
- [ ] Backend load testing (can handle 1000 concurrent users?)
- [ ] Analytics implementation verified (all events firing correctly)
- [ ] Subscription products configured in App Store Connect
- [ ] Customer support email setup (support@crispgrade.com)
- [ ] Website landing page (crispgrade.com) with waitlist/download link

### Launch Week

- [ ] Submit to App Store for review (7-day review window)
- [ ] Prepare launch post for r/sportscards, r/PokemonTCG
- [ ] Prepare Discord/YouTube community announcements
- [ ] Press kit (logo, screenshots, description) for card bloggers/YouTubers
- [ ] Monitor crash reports and API errors closely

### Post-Launch (First 30 Days)

- [ ] Daily monitoring of key metrics (DAU, conversion rate, scan success rate)
- [ ] Weekly cohort analysis (day 1, 7, 14, 30 retention)
- [ ] User feedback collection (in-app prompt after 5 scans: "How can we improve?")
- [ ] Bug fixes and performance optimization (prioritize based on impact)
- [ ] Community engagement (respond to Reddit posts, Discord mentions)
- [ ] Plan v1.1 features based on feedback

---

## Document Control

**Version History:**

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-28 | Product Management | Initial PRD for UX and Architecture |

**Approvals:**

- [ ] Product Lead
- [ ] UX Lead
- [ ] Architecture Lead
- [ ] Legal Review

**Next Steps:**

1. **UX:** Begin user flow wireframes and mockups (Figma)
2. **Architecture:** Review API contracts, select AI provider, define tech stack details
3. **Product:** Finalize App Store listing copy and positioning language

---

**END OF PRD**
