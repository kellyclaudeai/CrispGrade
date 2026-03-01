# STORY-027: Paywall Integration

**Status:** READY  
**Priority:** P0 (MVP BLOCKER)  
**Complexity:** 2 story points  
**Dependencies:** STORY-024 (ScanCountService), STORY-026 (PaywallView)  
**Parallel Status:** DEPENDS (STORY-026 must complete first)  
**Phase:** Monetization (Week 6)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** free-tier user  
**I want** the paywall to appear when I reach my scan limit  
**So that** I understand my options for continuing to use the app

**As a** product manager  
**I want** paywall triggers at key conversion points  
**So that** we maximize free-to-paid conversion rate

---

## Acceptance Criteria

- [ ] AC-001: Paywall appears when free user attempts 4th scan
- [ ] AC-002: Paywall does NOT appear for premium users (unlimited scans)
- [ ] AC-003: After successful purchase, user can immediately scan (no app restart required)
- [ ] AC-004: After dismissing paywall, user returns to home screen
- [ ] AC-005: Scan count updates in real-time after midnight reset
- [ ] AC-006: Premium badge appears in navigation bar immediately after purchase
- [ ] AC-007: Settings screen updates subscription status immediately after purchase
- [ ] AC-008: Paywall can be manually triggered from Settings → "Upgrade to Premium" button
- [ ] AC-009: Analytics event logged when paywall is shown
- [ ] AC-010: Analytics event logged when user purchases or dismisses

---

## Technical Approach

### 1. ScanViewModel Integration

**File:** `ViewModels/ScanViewModel.swift` (additions)

```swift
@MainActor
class ScanViewModel: ObservableObject {
    @Published var showPaywall: Bool = false
    @Published var paywallTrigger: PaywallTrigger = .scanLimit
    
    private let scanCountService: ScanCountService
    private let subscriptionService: SubscriptionService
    private let analyticsService: AnalyticsService
    
    func attemptScan() {
        // Check if user can scan
        if subscriptionService.isPremiumUser() {
            // Premium user: always allow
            Logger.info("Premium user attempting scan")
            showCamera = true
        } else if scanCountService.canScan() {
            // Free user with scans remaining
            Logger.info("Free user attempting scan (remaining: \(scanCountService.remainingScans()))")
            showCamera = true
        } else {
            // Free user at limit: show paywall
            Logger.info("Free user at scan limit, showing paywall")
            paywallTrigger = .scanLimit
            showPaywall = true
            
            // Log analytics
            analyticsService.logEvent("paywall_shown", parameters: [
                "trigger": "scan_limit",
                "remaining_scans": scanCountService.remainingScans()
            ])
        }
    }
    
    func handlePaywallDismiss(purchased: Bool) {
        if purchased {
            Logger.info("User purchased subscription from paywall")
            analyticsService.logEvent("paywall_converted", parameters: [
                "trigger": paywallTrigger.rawValue
            ])
            
            // Allow immediate scan
            showCamera = true
        } else {
            Logger.info("User dismissed paywall without purchasing")
            analyticsService.logEvent("paywall_dismissed", parameters: [
                "trigger": paywallTrigger.rawValue
            ])
        }
        
        showPaywall = false
    }
}
```

---

### 2. HomeView Integration

**File:** `Views/Home/HomeView.swift` (additions)

```swift
struct HomeView: View {
    @StateObject private var viewModel: HomeViewModel
    @StateObject private var scanViewModel: ScanViewModel
    @StateObject private var subscriptionService: SubscriptionService
    @State private var showScanView: Bool = false
    
    var body: some View {
        NavigationStack {
            // ... existing content ...
            
            Button("Scan Card", action: {
                scanViewModel.attemptScan()
            })
        }
        .fullScreenCover(isPresented: $scanViewModel.showCamera) {
            ScanView()
        }
        .sheet(isPresented: $scanViewModel.showPaywall) {
            PaywallView(trigger: scanViewModel.paywallTrigger)
                .onDisappear {
                    scanViewModel.handlePaywallDismiss(
                        purchased: subscriptionService.isPremiumUser()
                    )
                }
        }
        .onChange(of: subscriptionService.subscriptionStatus) { status in
            // Update UI when subscription status changes
            viewModel.loadStats()
        }
    }
}
```

---

### 3. Settings Integration

**File:** `Views/Settings/SettingsView.swift` (additions)

```swift
struct SettingsView: View {
    @StateObject private var subscriptionService: SubscriptionService
    @State private var showPaywall: Bool = false
    
    var body: some View {
        Form {
            // Account section
            Section("Account") {
                if subscriptionService.isPremiumUser() {
                    premiumStatusCard
                } else {
                    freeStatusCard
                }
            }
            
            // ... other sections ...
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(trigger: .settings)
        }
    }
    
    private var freeStatusCard: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            HStack {
                Text("🔓")
                    .font(.system(size: 24))
                
                VStack(alignment: .leading, spacing: 4) {
                    Text("Free Tier")
                        .font(DS.Typography.bodyLarge)
                        .foregroundColor(DS.Colors.labelPrimary)
                    
                    Text("3 scans per day")
                        .font(DS.Typography.bodySmall)
                        .foregroundColor(DS.Colors.labelSecondary)
                }
                
                Spacer()
            }
            
            Button(action: { showPaywall = true }) {
                Text("Upgrade to Premium")
                    .font(DS.Typography.bodySmall)
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(DS.Colors.brandGreen)
                    .cornerRadius(DS.CornerRadius.medium)
            }
            .buttonStyle(PlainButtonStyle())
        }
        .padding(DS.Spacing.m)
        .background(DS.Colors.backgroundSecondary)
        .cornerRadius(DS.CornerRadius.medium)
    }
    
    private var premiumStatusCard: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            HStack {
                Text("✨")
                    .font(.system(size: 24))
                
                VStack(alignment: .leading, spacing: 4) {
                    Text("Premium Member")
                        .font(DS.Typography.bodyLarge)
                        .foregroundColor(.white)
                    
                    if let expiryDate = subscriptionService.expiryDate {
                        Text("Renews \(expiryDate.formatted(date: .abbreviated, time: .omitted))")
                            .font(DS.Typography.bodySmall)
                            .foregroundColor(.white.opacity(0.8))
                    }
                }
                
                Spacer()
            }
        }
        .padding(DS.Spacing.m)
        .background(
            LinearGradient(
                colors: [Color.yellow, Color.orange],
                startPoint: .leading,
                endPoint: .trailing
            )
        )
        .cornerRadius(DS.CornerRadius.medium)
    }
}
```

---

### 4. AnalyticsService

**File:** `Services/AnalyticsService.swift`

```swift
import Foundation

class AnalyticsService {
    static let shared = AnalyticsService()
    
    private init() {}
    
    func logEvent(_ name: String, parameters: [String: Any] = [:]) {
        #if DEBUG
        Logger.info("📊 Analytics: \(name) - \(parameters)")
        #else
        // In production, send to analytics service (Firebase, Mixpanel, etc.)
        // For MVP, just log locally
        Logger.info("📊 Analytics: \(name)")
        #endif
    }
    
    func logScreenView(_ screenName: String) {
        logEvent("screen_view", parameters: ["screen_name": screenName])
    }
    
    func logPurchase(productId: String, price: Double, currency: String) {
        logEvent("purchase", parameters: [
            "product_id": productId,
            "price": price,
            "currency": currency
        ])
    }
}
```

---

### 5. Subscription State Observer

**File:** `App/SubscriptionObserver.swift`

```swift
import SwiftUI
import Combine

@MainActor
class SubscriptionObserver: ObservableObject {
    @Published var isPremiumUser: Bool = false
    
    private let subscriptionService: SubscriptionService
    private var cancellables = Set<AnyCancellable>()
    
    init(subscriptionService: SubscriptionService = SubscriptionService()) {
        self.subscriptionService = subscriptionService
        
        // Observe subscription status changes
        subscriptionService.$subscriptionStatus
            .map { status in
                switch status {
                case .subscribed, .cancelled:
                    return true
                case .free, .expired:
                    return false
                }
            }
            .assign(to: &$isPremiumUser)
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/ViewModels/ScanViewModelIntegrationTests.swift`

```swift
@MainActor
class ScanViewModelIntegrationTests: XCTestCase {
    
    var sut: ScanViewModel!
    var mockScanCountService: MockScanCountService!
    var mockSubscriptionService: MockSubscriptionService!
    
    override func setUp() async throws {
        mockScanCountService = MockScanCountService()
        mockSubscriptionService = MockSubscriptionService(isPremium: false)
        
        sut = ScanViewModel(
            scanCountService: mockScanCountService,
            subscriptionService: mockSubscriptionService
        )
    }
    
    func testAttemptScan_FreeUser_WithScansRemaining() {
        // Given
        mockScanCountService.mockRemainingScans = 2
        
        // When
        sut.attemptScan()
        
        // Then
        XCTAssertTrue(sut.showCamera)
        XCTAssertFalse(sut.showPaywall)
    }
    
    func testAttemptScan_FreeUser_AtLimit() {
        // Given
        mockScanCountService.mockRemainingScans = 0
        
        // When
        sut.attemptScan()
        
        // Then
        XCTAssertFalse(sut.showCamera)
        XCTAssertTrue(sut.showPaywall)
        XCTAssertEqual(sut.paywallTrigger, .scanLimit)
    }
    
    func testAttemptScan_PremiumUser_AlwaysAllowed() {
        // Given
        mockSubscriptionService.mockIsPremium = true
        mockScanCountService.mockRemainingScans = 0
        
        // When
        sut.attemptScan()
        
        // Then
        XCTAssertTrue(sut.showCamera)
        XCTAssertFalse(sut.showPaywall)
    }
    
    func testHandlePaywallDismiss_Purchased() {
        // Given
        sut.showPaywall = true
        mockSubscriptionService.mockIsPremium = true
        
        // When
        sut.handlePaywallDismiss(purchased: true)
        
        // Then
        XCTAssertFalse(sut.showPaywall)
        XCTAssertTrue(sut.showCamera)
    }
    
    func testHandlePaywallDismiss_NotPurchased() {
        // Given
        sut.showPaywall = true
        
        // When
        sut.handlePaywallDismiss(purchased: false)
        
        // Then
        XCTAssertFalse(sut.showPaywall)
        XCTAssertFalse(sut.showCamera)
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/PaywallIntegrationUITests.swift`

```swift
class PaywallIntegrationUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
    }
    
    func testPaywallShows_OnScanLimit() {
        // Given: Free user with 3 scans used
        app.launchArguments = ["--test-3-scans-used"]
        app.launch()
        
        // When: Attempt 4th scan
        app.buttons["Scan Card"].tap()
        
        // Then: Paywall should appear
        XCTAssertTrue(app.staticTexts["Upgrade to Premium"].waitForExistence(timeout: 2))
        XCTAssertTrue(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS 'You\\'ve used your 3 free scans today'")
        ).firstMatch.exists)
    }
    
    func testPaywallDoesNotShow_PremiumUser() {
        // Given: Premium user
        app.launchArguments = ["--test-premium-user"]
        app.launch()
        
        // When: Tap scan button
        app.buttons["Scan Card"].tap()
        
        // Then: Camera should open (no paywall)
        XCTAssertTrue(app.staticTexts["Position card here"].waitForExistence(timeout: 2))
        XCTAssertFalse(app.staticTexts["Upgrade to Premium"].exists)
    }
    
    func testPaywallDismiss_ReturnsToHome() {
        // Given: Paywall visible
        app.launchArguments = ["--test-3-scans-used"]
        app.launch()
        app.buttons["Scan Card"].tap()
        
        // When: Dismiss paywall
        app.buttons["Close"].tap()
        
        // Then: Should return to home
        XCTAssertTrue(app.buttons["Scan Card"].waitForExistence(timeout: 1))
    }
    
    func testSettingsUpgrade_ShowsPaywall() {
        // Given: Free user on settings screen
        app.launch()
        app.buttons["Settings"].tap()
        
        // When: Tap upgrade button
        app.buttons["Upgrade to Premium"].tap()
        
        // Then: Paywall should appear
        XCTAssertTrue(app.staticTexts["Upgrade to Premium"].waitForExistence(timeout: 2))
    }
}
```

---

## Definition of Done

- [x] Paywall triggers on 4th scan attempt (free users)
- [x] Premium users never see paywall
- [x] Successful purchase allows immediate scan
- [x] Dismissed paywall returns to home screen
- [x] Settings "Upgrade" button shows paywall
- [x] Premium badge appears after purchase
- [x] Analytics events logged (paywall_shown, paywall_converted, paywall_dismissed)
- [x] Unit tests for scan attempt logic (5 test cases)
- [x] UI tests for paywall integration (4 test cases)
- [x] Code compiles without warnings
- [x] Code committed with message: "Integrate paywall with scan flow and settings"

---

## Dependencies

**Depends On:**
- STORY-024: ScanCountService ✅
- STORY-026: PaywallView (must complete first)

**Blocks:**
- None (final monetization story)

**Unlocks After Completion:**
- Complete free-to-paid conversion flow
- Monetization ready for launch
- MVP monetization complete

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- ScanViewModel paywall logic: 1 hour
- HomeView integration: 0.5 hours
- Settings integration: 0.5 hours
- AnalyticsService implementation: 0.5 hours
- Unit tests (5 test cases): 1.5 hours
- UI tests (4 test cases): 1 hour

**Total:** ~5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Seamless Purchase Flow**: After purchase, user should scan immediately (no friction)
2. **Clear Triggers**: Paywall should only appear at appropriate times
3. **Analytics**: Track conversion funnel to optimize messaging
4. **State Synchronization**: Subscription status must update across all screens

### Common Pitfalls

- **State Lag**: Subscription status may not update immediately (use Combine publishers)
- **Multiple Paywalls**: Ensure only one paywall can be shown at a time
- **Dismiss vs Purchase**: Distinguish between user dismissing vs completing purchase
- **Analytics Duplication**: Ensure events aren't logged multiple times

### Edge Cases to Test

1. **Midnight Reset**: Scan count resets at midnight (test with time override)
2. **Purchase During Scan**: User purchases in Settings while scan is in progress
3. **App Termination**: User force-quits during purchase (StoreKit handles this)
4. **Network Failure**: Purchase fails, user retries

### Next Steps After Completion

- A/B test paywall trigger (3rd scan vs 4th scan)
- Add "soft paywall" (reminder at 2nd scan)
- Track paywall conversion rate by trigger point
- Add deep link to paywall from push notifications

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-005: Free Tier & Paywall
- **UX Spec:** Section 5 (Interaction Patterns) — Subscription Purchase flow
- **Architecture:** Section 2.4 (Service Layer) — ScanCountService integration
- **Architecture:** Section 7 (Subscription Management) — State synchronization

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
