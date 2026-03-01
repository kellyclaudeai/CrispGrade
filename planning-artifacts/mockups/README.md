# CrispGrade iOS Mockups

Production-quality iOS screen mockups generated with Nano Banana Pro (Gemini 3 Pro Image) at 2K resolution.

## Mockup Inventory

### Core Scanning Flow (Screens 1-6)

**01-home-screen.png**
- Home screen (Scan tab, default view)
- Large green "Scan Card" CTA button
- Scan count indicator (free tier: "2 scans left today")
- Quick stats section (Total Scans, Submit Recommendations)
- Recent scan preview card
- Bottom tab bar navigation

**02-camera-view-ready.png**
- Full-screen camera interface
- Card detection overlay (green pulsing, ready state)
- Real-time guidance: "Ready to scan ✓" (green indicator)
- Card type selector: "Pokémon" selected
- Large circular capture button (green, enabled)
- Top bar: Close (X), Flash toggle, Gallery import icons

**03-camera-view-guidance.png**
- Camera interface with guidance warning
- "Hold steady" message (yellow indicator)
- Card partially detected (yellow/red overlay)
- Capture button disabled (gray)
- Demonstrates real-time feedback system

**04-loading-analysis.png**
- Analysis loading state (post-capture)
- Circular green spinner (brand color)
- "Analyzing card condition..." message
- Time estimate: "This usually takes 3-5 seconds"
- Minimal, focused design

**05-results-submit.png**
- Results screen showing Submit recommendation
- Large green gradient badge: "✅ SUBMIT"
- Supporting headline: "This card looks worth submitting"
- Card thumbnail at top (tappable for full view)
- Four factor cards: Centering (Good), Corners (Excellent), Edges (Good), Surface (Excellent)
- Each factor shows: icon, rating badge, colored dot indicator, summary (1 line)
- Bottom actions: "Save" and "Scan Another" buttons

**06-results-factor-detail.png**
- Half-screen modal sheet for factor detail
- Example: Centering factor expanded
- Card image with visual overlay (border measurements)
- Full summary text (multiple sentences)
- Structured details: "Left-Right: 55/45", "Top-Bottom: 52/48"
- Educational tooltip section: "What is Centering?"

---

### History & Organization (Screens 7-9)

**07-history-list.png**
- History tab with chronological scan list
- Each item shows: thumbnail (64px), card name, recommendation badge, timestamp
- Multiple examples: Charizard (Submit), LeBron (Maybe), Pikachu (Skip), Mantle (Submit)
- Filter button (top-right funnel icon)
- Swipe hint: "Swipe left to delete" (subtle footer text)
- Bottom tab bar (History tab active)

**08-history-filter-sheet.png**
- Half-screen filter modal
- Section 1: Recommendation checkboxes (Submit, Maybe, Skip)
- Section 2: Card Type checkboxes (Pokémon, Baseball, Basketball, Football, Other)
- Section 3: Sort radio buttons (Newest First, Oldest First)
- Bottom: "Apply Filters" button (primary green) + "Reset" link

**09-history-empty-state.png**
- Empty state when no scans saved
- Large clock icon (80pt, tertiary gray)
- Headline: "No Scans Yet"
- Message: "Scanned cards will appear here. Tap Scan to get started."
- CTA button: "Scan Your First Card" (green gradient)

---

### Monetization (Screens 10-12)

**10-paywall-modal.png**
- Subscription paywall sheet
- Large unlock emoji: 🔓
- Headline: "You've Used Your 3 Free Scans Today"
- Subheadline: "Upgrade to unlimited scans..."
- Two pricing cards:
  - **Annual (recommended):** $29.99/year, "🏆 Most Popular" badge, "Save 50%" pill, filled radio button
  - **Monthly:** $4.99/month, empty radio button
- Premium features list with checkmarks
- Primary CTA: "Start Premium ($29.99)" button
- "Restore Purchases" link below
- Fine print footer

**11-settings-free-tier.png**
- Settings screen for free users
- Account section: Light gray card with "Free Tier" status, "Upgrade to Premium" button
- Manage Subscription (grayed out)
- Restore Purchases
- Preferences: Default Card Type (Pokémon), Haptic Feedback (on), Camera Tips (off)
- About: Version, Terms, Privacy, Contact Support
- Bottom tab bar (Settings active)

**12-settings-premium.png**
- Settings screen for premium subscribers
- Account section: **Gold gradient card** with ✨ icon, "Premium Member" title (white text)
- Shows: "$4.99/month", "Renews Mar 28, 2026"
- Manage Subscription and Restore Purchases (both active)
- Same Preferences and About sections as free tier
- Premium card is visual highlight

---

### Onboarding (Screens 13-15)

**13-onboarding-screen-1.png** ✅ *Generated*
- Value proposition screen (1 of 3)
- Illustration: Stack of cards with question mark
- Headline: "Know Before You Grade"
- Body: Problem statement (wasting money on PSA 6 cards)
- Page indicator: 1st dot filled
- "Skip" link (top-right) + "Next" button (bottom)

**14-onboarding-screen-2.png** ⏳ *To be generated*
- How It Works screen (2 of 3)
- 3-step vertical flow diagram:
  1. 📷 Scan - Take a photo
  2. 🤖 AI Analyzes - Four factors
  3. ✅ Decide - Get recommendation
- Page indicator: 2nd dot filled
- "Skip" + "Next" button

**15-onboarding-screen-3.png** ⏳ *To be generated*
- Free tier introduction (3 of 3)
- Illustration: 3 cards with checkmarks
- Headline: "Start with 3 Free Scans"
- Body: Freemium model explanation ($4.99/month)
- Premium benefits list (checkmarks)
- Page indicator: 3rd dot filled
- "Skip" (less prominent) + "Get Started" button

---

### Error States (Screens 16-17)

**16-error-image-quality.png** ⏳ *To be generated*
- Image quality error state
- Icon: Photo with exclamation badge (80pt, yellow)
- Headline: "Image Quality Too Low"
- Body: Explanation and retry guidance
- Expandable tips section (plain background, lighting, steady, fill frame)
- CTA: "Retake Photo" button (green)

**17-error-network.png** ⏳ *To be generated*
- Network connection error state
- Icon: WiFi slash (80pt, red)
- Headline: "No Internet Connection"
- Body: "CrispGrade requires internet..."
- CTA: "Try Again" button (secondary style, outlined)

---

## Generation Details

**Tool:** Nano Banana Pro (Gemini 3 Pro Image generation)  
**Resolution:** 2K (high quality for production reference)  
**Format:** PNG  
**Color Space:** sRGB  
**Style:** iOS native, SwiftUI design language, SF Pro font, green accent (#00B87C)

## Regenerating Mockups

To generate the remaining mockups (13-17), run:

```bash
cd planning-artifacts/mockups
./GENERATE_REMAINING.sh
```

This script uses the nano-banana-pro skill with detailed prompts for each screen.

## Usage in Development

**For Developers:**
- Use these mockups as pixel-perfect reference for SwiftUI implementation
- Color values, spacing, and typography specs are documented in `ux-spec.md`
- All SF Symbols referenced are available in iOS 16+

**For QA:**
- Use mockups for visual regression testing
- Compare built screens against these references
- Verify responsive behavior (Dynamic Type, landscape, etc.)

**For Stakeholders:**
- Use mockups for approval and feedback
- Screens show realistic iOS design patterns
- All interactions and states are documented in `ux-spec.md`

---

## Mockup Coverage

| Flow | Mockups | Status |
|------|---------|--------|
| Core Scanning | 6 screens | ✅ Complete |
| History & Organization | 3 screens | ✅ Complete |
| Monetization | 3 screens | ✅ Complete |
| Onboarding | 3 screens | 🚧 1/3 Complete |
| Error States | 2 screens | ⏳ Pending |
| **Total** | **17 screens** | **13/17 (76%)** |

---

## Notes

- Mockups show light mode by default
- Dark mode variants can be generated if needed (update prompts with "dark mode" specification)
- All screens respect iOS safe areas (notch, home indicator)
- Tab bar and navigation bars follow iOS 16+ design guidelines
- Brand green (#00B87C) is consistently applied across all screens

---

**Generated:** 2026-02-28  
**UX Designer:** Sally  
**Project:** CrispGrade iOS App
