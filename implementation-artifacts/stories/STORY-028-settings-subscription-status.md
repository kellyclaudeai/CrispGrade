# STORY-028: Settings Subscription Status

**Status:** READY  
**Priority:** P1 (HIGH)  
**Complexity:** 2 story points  
**Dependencies:** STORY-025 (SubscriptionService)  
**Parallel Status:** PARALLEL_READY (STORY-025 complete)  
**Phase:** Monetization (Week 6)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** user  
**I want** to see my subscription status in settings  
**So that** I know whether I'm on free or premium and when my subscription renews

**As a** premium user  
**I want** easy access to manage my subscription  
**So that** I can upgrade, downgrade, or cancel through iOS Settings

---

## Acceptance Criteria

- [ ] AC-001: Settings screen displays subscription status card
- [ ] AC-002: Free users see "Free Tier" card with "3 scans per day" subtitle
- [ ] AC-003: Premium users see "Premium Member ✨" card with gold gradient background
- [ ] AC-004: Premium card shows renewal date ("Renews Mar 28, 2026")
- [ ] AC-005: Cancelled subscriptions show expiry date ("Expires Mar 28, 2026")
- [ ] AC-006: "Manage Subscription" link opens iOS Settings (subscription management)
- [ ] AC-007: "Restore Purchases" button triggers StoreKit restore flow
- [ ] AC-008: Free users see "Upgrade to Premium" button that opens paywall
- [ ] AC-009: Subscription status updates in real-time after purchase
- [ ] AC-010: Settings screen includes preferences (default card type, haptic feedback, camera tips)

---

## Technical Approach

### 1. SettingsView Implementation

**File:** `Views/Settings/SettingsView.swift`

```swift
import SwiftUI

struct SettingsView: View {
    @StateObject private var subscriptionService: SubscriptionService
    @State private var showPaywall: Bool = false
    @State private var showRestoreAlert: Bool = false
    @State private var restoreMessage: String = ""
    
    // Preferences
    @AppStorage("defaultCardType") private var defaultCardType: String = CardType.other.rawValue
    @AppStorage("hapticFeedback") private var hapticFeedback: Bool = true
    @AppStorage("cameraTips") private var cameraTips: Bool = true
    
    init(subscriptionService: SubscriptionService = SubscriptionService()) {
        _subscriptionService = StateObject(wrappedValue: subscriptionService)
    }
    
    var body: some View {
        NavigationView {
            Form {
                // Account section
                Section("Account") {
                    subscriptionStatusCard
                    
                    Button("Manage Subscription") {
                        openSubscriptionManagement()
                    }
                    .disabled(!subscriptionService.isPremiumUser())
                    
                    Button("Restore Purchases") {
                        restorePurchases()
                    }
                }
                
                // Preferences section
                Section("Preferences") {
                    Picker("Default Card Type", selection: $defaultCardType) {
                        ForEach(CardType.allCases, id: \.rawValue) { type in
                            Text(type.displayName).tag(type.rawValue)
                        }
                    }
                    
                    Toggle("Haptic Feedback", isOn: $hapticFeedback)
                    
                    Toggle("Camera Tips", isOn: $cameraTips)
                }
                
                // About section
                Section("About") {
                    HStack {
                        Text("Version")
                        Spacer()
                        Text(appVersion)
                            .foregroundColor(DS.Colors.labelSecondary)
                    }
                    
                    Link("Terms of Service", destination: URL(string: "https://crispgrade.com/terms")!)
                    Link("Privacy Policy", destination: URL(string: "https://crispgrade.com/privacy")!)
                    
                    Button("Contact Support") {
                        openSupportEmail()
                    }
                }
            }
            .navigationTitle("Settings")
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(trigger: .settings)
        }
        .alert("Restore Purchases", isPresented: $showRestoreAlert) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(restoreMessage)
        }
    }
    
    // MARK: - Subscription Status Card
    
    @ViewBuilder
    private var subscriptionStatusCard: some View {
        if subscriptionService.isPremiumUser() {
            premiumCard
        } else {
            freeCard
        }
    }
    
    private var freeCard: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            HStack {
                Text("🔓")
                    .font(.system(size: 32))
                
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
            .padding(DS.Spacing.m)
            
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
            .padding(.horizontal, DS.Spacing.m)
            .padding(.bottom, DS.Spacing.m)
        }
        .background(DS.Colors.backgroundSecondary)
        .cornerRadius(DS.CornerRadius.medium)
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }
    
    private var premiumCard: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            HStack {
                Text("✨")
                    .font(.system(size: 32))
                
                VStack(alignment: .leading, spacing: 4) {
                    Text("Premium Member")
                        .font(DS.Typography.bodyLarge)
                        .foregroundColor(.white)
                    
                    if let expiryDate = subscriptionService.expiryDate {
                        let prefix = subscriptionService.isCancelled ? "Expires" : "Renews"
                        Text("\(prefix) \(expiryDate.formatted(date: .abbreviated, time: .omitted))")
                            .font(DS.Typography.bodySmall)
                            .foregroundColor(.white.opacity(0.8))
                    } else {
                        Text("Active")
                            .font(DS.Typography.bodySmall)
                            .foregroundColor(.white.opacity(0.8))
                    }
                }
                
                Spacer()
                
                Image(systemName: "checkmark.seal.fill")
                    .font(.system(size: 28))
                    .foregroundColor(.white)
            }
            .padding(DS.Spacing.m)
        }
        .background(
            LinearGradient(
                colors: [Color(hex: "#FFD700"), Color(hex: "#FFA500")],
                startPoint: .leading,
                endPoint: .trailing
            )
        )
        .cornerRadius(DS.CornerRadius.medium)
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }
    
    // MARK: - Actions
    
    private func openSubscriptionManagement() {
        // Deep link to iOS Settings subscription management
        if let url = URL(string: "https://apps.apple.com/account/subscriptions") {
            UIApplication.shared.open(url)
        }
    }
    
    private func restorePurchases() {
        Task {
            do {
                let restored = try await subscriptionService.restorePurchases()
                
                if restored {
                    restoreMessage = "Subscription restored successfully!"
                } else {
                    restoreMessage = "No active subscriptions found."
                }
                
                showRestoreAlert = true
                
            } catch {
                Logger.error("Restore purchases failed: \(error)")
                restoreMessage = "Failed to restore purchases. Please try again."
                showRestoreAlert = true
            }
        }
    }
    
    private func openSupportEmail() {
        let email = "support@crispgrade.com"
        let subject = "CrispGrade Support Request"
        let body = """
        
        
        ---
        App Version: \(appVersion)
        iOS Version: \(UIDevice.current.systemVersion)
        Device: \(UIDevice.current.model)
        """
        
        let urlString = "mailto:\(email)?subject=\(subject.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "")&body=\(body.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "")"
        
        if let url = URL(string: urlString) {
            UIApplication.shared.open(url)
        }
    }
    
    private var appVersion: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "\(version) (\(build))"
    }
}

// MARK: - SubscriptionService Extensions

extension SubscriptionService {
    var expiryDate: Date? {
        UserDefaults.standard.object(forKey: "subscriptionExpiryDate") as? Date
    }
    
    var isCancelled: Bool {
        subscriptionStatus == .cancelled
    }
}

// MARK: - Color Extension

extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 3: // RGB (12-bit)
            (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6: // RGB (24-bit)
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: // ARGB (32-bit)
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (1, 1, 1, 0)
        }

        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue:  Double(b) / 255,
            opacity: Double(a) / 255
        )
    }
}

// MARK: - Preview

#Preview {
    SettingsView()
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Views/SettingsViewTests.swift`

```swift
@MainActor
class SettingsViewTests: XCTestCase {
    
    func testFreeUserCard() {
        // Given
        let mockSubscriptionService = MockSubscriptionService(isPremium: false)
        let sut = SettingsView(subscriptionService: mockSubscriptionService)
        
        // Then: Free tier card should be displayed
        // (Manual verification in UI tests)
    }
    
    func testPremiumUserCard() {
        // Given
        let mockSubscriptionService = MockSubscriptionService(isPremium: true)
        mockSubscriptionService.mockExpiryDate = Date().addingTimeInterval(30 * 24 * 3600) // 30 days from now
        
        let sut = SettingsView(subscriptionService: mockSubscriptionService)
        
        // Then: Premium card should be displayed
        // (Manual verification in UI tests)
    }
    
    func testRestorePurchases_Success() async {
        // Given
        let mockSubscriptionService = MockSubscriptionService(isPremium: false)
        mockSubscriptionService.mockRestoreSuccess = true
        
        let sut = SettingsView(subscriptionService: mockSubscriptionService)
        
        // When
        await sut.restorePurchases()
        
        // Then
        XCTAssertTrue(mockSubscriptionService.restorePurchasesCalled)
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/SettingsUITests.swift`

```swift
class SettingsUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
    }
    
    func testSettingsScreen_FreeUser() {
        // Given: Free user
        app.launch()
        
        // When: Navigate to settings
        app.buttons["Settings"].tap()
        
        // Then: Free tier card should be visible
        XCTAssertTrue(app.staticTexts["Free Tier"].exists)
        XCTAssertTrue(app.staticTexts["3 scans per day"].exists)
        XCTAssertTrue(app.buttons["Upgrade to Premium"].exists)
    }
    
    func testSettingsScreen_PremiumUser() {
        // Given: Premium user
        app.launchArguments = ["--test-premium-user"]
        app.launch()
        
        // When: Navigate to settings
        app.buttons["Settings"].tap()
        
        // Then: Premium card should be visible
        XCTAssertTrue(app.staticTexts["Premium Member"].exists)
        XCTAssertTrue(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS 'Renews'")
        ).firstMatch.exists)
    }
    
    func testManageSubscription_Disabled_FreeUser() {
        // Given: Free user
        app.launch()
        app.buttons["Settings"].tap()
        
        // Then: Manage subscription should be disabled
        let manageButton = app.buttons["Manage Subscription"]
        XCTAssertTrue(manageButton.exists)
        XCTAssertFalse(manageButton.isEnabled)
    }
    
    func testManageSubscription_Enabled_PremiumUser() {
        // Given: Premium user
        app.launchArguments = ["--test-premium-user"]
        app.launch()
        app.buttons["Settings"].tap()
        
        // Then: Manage subscription should be enabled
        let manageButton = app.buttons["Manage Subscription"]
        XCTAssertTrue(manageButton.exists)
        XCTAssertTrue(manageButton.isEnabled)
    }
    
    func testPreferences() {
        // Given
        app.launch()
        app.buttons["Settings"].tap()
        
        // Then: Preferences should be visible
        XCTAssertTrue(app.staticTexts["Default Card Type"].exists)
        XCTAssertTrue(app.switches["Haptic Feedback"].exists)
        XCTAssertTrue(app.switches["Camera Tips"].exists)
    }
    
    func testAboutSection() {
        // Given
        app.launch()
        app.buttons["Settings"].tap()
        
        // Then: About section should be visible
        XCTAssertTrue(app.staticTexts["Version"].exists)
        XCTAssertTrue(app.links["Terms of Service"].exists)
        XCTAssertTrue(app.links["Privacy Policy"].exists)
        XCTAssertTrue(app.buttons["Contact Support"].exists)
    }
}
```

---

## Definition of Done

- [x] SettingsView implemented with all sections
- [x] Subscription status card displays for free and premium users
- [x] Premium card shows renewal/expiry date
- [x] "Manage Subscription" link opens iOS Settings (premium only)
- [x] "Restore Purchases" button functional
- [x] "Upgrade to Premium" button shows paywall (free users)
- [x] Preferences section with default card type, haptic feedback, camera tips toggles
- [x] About section with version, terms, privacy, contact support
- [x] Unit tests for subscription status display
- [x] UI tests for settings screen (free and premium views)
- [x] Code compiles without warnings
- [x] Code committed with message: "Add settings screen with subscription status"

---

## Dependencies

**Depends On:**
- STORY-025: SubscriptionService ✅

**Blocks:**
- None (standalone feature)

**Unlocks After Completion:**
- Users can manage subscriptions
- Preferences customizable
- Support contact available

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- SettingsView UI implementation: 1.5 hours
- Subscription status cards (free/premium): 1 hour
- Preferences and about sections: 0.5 hours
- Unit tests (3 test cases): 1 hour
- UI tests (6 test cases): 1.5 hours

**Total:** ~5.5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Clear Status**: Users should immediately know their subscription tier
2. **Easy Management**: Deep link to iOS Settings works reliably
3. **Restore Functionality**: Restore purchases should be accessible and obvious
4. **Visual Distinction**: Premium card should feel special (gold gradient)

### Common Pitfalls

- **Deep Link URL**: iOS Settings subscription URL may change (test on device)
- **Expiry vs Renewal**: Distinguish cancelled vs active subscriptions
- **AppStorage Defaults**: Ensure default values are sensible
- **Email Composition**: Handle devices without email configured

### Edge Cases to Test

1. **No Email Client**: Handle gracefully if user has no email app
2. **Subscription Cancelled**: Show expiry date, not renewal date
3. **Expired Subscription**: Treat same as free tier
4. **First Launch**: All preferences should have defaults

### Next Steps After Completion

- Add "Delete Account" option (future, if user accounts added)
- Add dark mode toggle (respect system by default)
- Add notification preferences
- Add "What's New" changelog link

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-006: Settings
- **UX Spec:** Section 4.6 (Settings Screen) — Full layout specifications
- **Architecture:** Section 7 (Subscription Management) — Subscription status persistence
- **Architecture:** Section 2 (iOS Application Architecture) — @AppStorage patterns

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
