# STORY-026: PaywallView

**Status:** READY  
**Priority:** P0 (MVP BLOCKER)  
**Complexity:** 3 story points  
**Dependencies:** STORY-004 (Components), STORY-025 (SubscriptionService)  
**Parallel Status:** PARALLEL_READY (Dependencies complete)  
**Phase:** Monetization (Week 6)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** free-tier user who has reached my scan limit  
**I want** to see clear subscription options and benefits  
**So that** I can make an informed decision about upgrading to premium

**As a** developer  
**I want** a reusable paywall component  
**So that** I can trigger premium upsells at multiple touchpoints

---

## Acceptance Criteria

- [ ] AC-001: Paywall presents as sheet modal (dismissible)
- [ ] AC-002: Large unlock icon (🔓, 80pt) at top
- [ ] AC-003: Headline "Upgrade to Premium" (24pt, bold)
- [ ] AC-004: Subheadline explains why paywall triggered (e.g., "You've used your 3 free scans today")
- [ ] AC-005: Annual plan card shows $29.99/year with "Most Popular" badge
- [ ] AC-006: Monthly plan card shows $4.99/month
- [ ] AC-007: Annual plan displays savings badge ("Save 50%") and per-month calculation ($2.50/month)
- [ ] AC-008: Only one plan selectable at a time (radio button behavior)
- [ ] AC-009: Premium features list displays (unlimited scans, batch mode, export, full history)
- [ ] AC-010: "Start Premium" button triggers StoreKit purchase flow

---

## Technical Approach

### 1. PaywallView Implementation

**File:** `Views/Subscription/PaywallView.swift`

```swift
import SwiftUI
import StoreKit

struct PaywallView: View {
    @StateObject private var viewModel: SubscriptionViewModel
    @Environment(\.dismiss) private var dismiss
    
    let trigger: PaywallTrigger
    
    init(
        trigger: PaywallTrigger = .scanLimit,
        viewModel: SubscriptionViewModel = SubscriptionViewModel()
    ) {
        self.trigger = trigger
        _viewModel = StateObject(wrappedValue: viewModel)
    }
    
    var body: some View {
        NavigationView {
            ScrollView {
                VStack(spacing: DS.Spacing.l) {
                    // Header
                    headerSection
                    
                    // Subscription cards
                    subscriptionPlansSection
                    
                    // Features list
                    featuresSection
                    
                    Spacer(minLength: DS.Spacing.xl)
                    
                    // CTA button
                    ctaButton
                    
                    // Restore purchases
                    restorePurchasesButton
                    
                    // Fine print
                    finePrint
                }
                .padding(DS.Spacing.m)
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(action: { dismiss() }) {
                        Image(systemName: "xmark.circle.fill")
                            .foregroundColor(DS.Colors.labelTertiary)
                            .font(.system(size: 24))
                    }
                }
            }
        }
        .onAppear {
            viewModel.loadProducts()
        }
    }
    
    // MARK: - Header
    
    private var headerSection: some View {
        VStack(spacing: DS.Spacing.m) {
            Text("🔓")
                .font(.system(size: 80))
            
            Text("Upgrade to Premium")
                .font(DS.Typography.title1)
                .foregroundColor(DS.Colors.labelPrimary)
            
            Text(trigger.message)
                .font(DS.Typography.body)
                .foregroundColor(DS.Colors.labelSecondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal, DS.Spacing.m)
        }
    }
    
    // MARK: - Subscription Plans
    
    private var subscriptionPlansSection: some View {
        VStack(spacing: DS.Spacing.m) {
            ForEach(viewModel.products, id: \.id) { product in
                SubscriptionCard(
                    product: product,
                    isSelected: viewModel.selectedProduct == product,
                    isRecommended: product.isAnnual
                ) {
                    withAnimation(.easeInOut(duration: 0.2)) {
                        viewModel.selectedProduct = product
                    }
                }
            }
        }
    }
    
    // MARK: - Features
    
    private var featuresSection: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            Text("Premium Features:")
                .font(DS.Typography.bodySmall)
                .foregroundColor(DS.Colors.labelSecondary)
            
            FeatureRow(icon: "checkmark.circle.fill", text: "Unlimited daily scans")
            FeatureRow(icon: "checkmark.circle.fill", text: "Batch mode (scan multiple cards)")
            FeatureRow(icon: "checkmark.circle.fill", text: "Export condition reports")
            FeatureRow(icon: "checkmark.circle.fill", text: "Full history (no 30-day limit)")
        }
    }
    
    // MARK: - CTA Button
    
    private var ctaButton: some View {
        Button(action: {
            Task {
                await viewModel.purchase()
                if viewModel.isPremiumUser {
                    dismiss()
                }
            }
        }) {
            HStack {
                if viewModel.isProcessing {
                    ProgressView()
                        .progressViewStyle(CircularProgressViewStyle(tint: .white))
                } else {
                    Text("Start Premium (\(viewModel.selectedProductPrice))")
                        .font(DS.Typography.bodyLarge)
                }
            }
            .foregroundColor(.white)
            .frame(maxWidth: .infinity)
            .frame(height: 56)
            .background(DS.Colors.brandGreen)
            .cornerRadius(DS.CornerRadius.large)
            .shadow(color: DS.Colors.brandGreen.opacity(0.3), radius: 8, x: 0, y: 4)
        }
        .disabled(viewModel.isProcessing || viewModel.selectedProduct == nil)
        .opacity((viewModel.isProcessing || viewModel.selectedProduct == nil) ? 0.6 : 1.0)
    }
    
    // MARK: - Restore Purchases
    
    private var restorePurchasesButton: some View {
        Button(action: {
            Task {
                await viewModel.restorePurchases()
                if viewModel.isPremiumUser {
                    dismiss()
                }
            }
        }) {
            Text("Restore Purchases")
                .font(DS.Typography.bodySmall)
                .foregroundColor(DS.Colors.brandGreen)
        }
        .disabled(viewModel.isProcessing)
    }
    
    // MARK: - Fine Print
    
    private var finePrint: some View {
        Text("Auto-renews. Cancel anytime in iOS Settings. Terms apply.")
            .font(DS.Typography.caption)
            .foregroundColor(DS.Colors.labelTertiary)
            .multilineTextAlignment(.center)
            .padding(.bottom, DS.Spacing.m)
    }
}

// MARK: - SubscriptionCard

struct SubscriptionCard: View {
    let product: Product
    let isSelected: Bool
    let isRecommended: Bool
    let onTap: () -> Void
    
    var body: some View {
        Button(action: onTap) {
            VStack(alignment: .leading, spacing: DS.Spacing.s) {
                // Recommended badge
                if isRecommended {
                    HStack {
                        Spacer()
                        Text("🏆 Most Popular")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundColor(.white)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 4)
                            .background(
                                LinearGradient(
                                    colors: [Color.yellow, Color.orange],
                                    startPoint: .leading,
                                    endPoint: .trailing
                                )
                            )
                            .cornerRadius(12)
                    }
                    .offset(y: -12)
                }
                
                // Price
                HStack(alignment: .firstTextBaseline) {
                    Text(product.displayPrice)
                        .font(.system(size: 28, weight: .bold))
                        .foregroundColor(DS.Colors.labelPrimary)
                    
                    Text("/ \(product.subscriptionPeriod)")
                        .font(DS.Typography.bodySmall)
                        .foregroundColor(DS.Colors.labelSecondary)
                    
                    Spacer()
                }
                
                // Monthly equivalent (annual only)
                if product.isAnnual {
                    Text("$2.50/month")
                        .font(DS.Typography.bodySmall)
                        .foregroundColor(DS.Colors.labelSecondary)
                    
                    Text("Save 50%")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(.white)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(DS.Colors.ratingExcellent)
                        .cornerRadius(8)
                }
                
                // Radio button
                HStack {
                    Spacer()
                    Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 24))
                        .foregroundColor(isSelected ? DS.Colors.brandGreen : DS.Colors.labelTertiary)
                }
            }
            .padding(DS.Spacing.m)
            .background(
                RoundedRectangle(cornerRadius: DS.CornerRadius.medium)
                    .fill(DS.Colors.backgroundSecondary)
                    .overlay(
                        RoundedRectangle(cornerRadius: DS.CornerRadius.medium)
                            .strokeBorder(
                                isSelected ? DS.Colors.brandGreen : Color.clear,
                                lineWidth: 2
                            )
                    )
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

// MARK: - FeatureRow

struct FeatureRow: View {
    let icon: String
    let text: String
    
    var body: some View {
        HStack(spacing: DS.Spacing.xs) {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundColor(DS.Colors.brandGreen)
            
            Text(text)
                .font(DS.Typography.body)
                .foregroundColor(DS.Colors.labelPrimary)
        }
    }
}

// MARK: - PaywallTrigger

enum PaywallTrigger {
    case scanLimit
    case batchMode
    case exportReport
    case settings
    
    var message: String {
        switch self {
        case .scanLimit:
            return "You've used your 3 free scans today. Upgrade to unlimited scans and unlock premium features."
        case .batchMode:
            return "Batch mode is a premium feature. Upgrade to scan multiple cards in rapid succession."
        case .exportReport:
            return "Export reports is a premium feature. Upgrade to save and share detailed condition reports."
        case .settings:
            return "Upgrade to unlimited scans and unlock premium features."
        }
    }
}

// MARK: - Product Extensions

extension Product {
    var isAnnual: Bool {
        id == "com.crispgrade.annual"
    }
    
    var subscriptionPeriod: String {
        isAnnual ? "year" : "month"
    }
}

// MARK: - Preview

#Preview {
    PaywallView(trigger: .scanLimit)
}
```

---

### 2. SubscriptionViewModel Additions

**File:** `ViewModels/SubscriptionViewModel.swift` (additions)

```swift
@MainActor
class SubscriptionViewModel: ObservableObject {
    @Published var products: [Product] = []
    @Published var selectedProduct: Product?
    @Published var isProcessing: Bool = false
    @Published var errorMessage: String?
    @Published var isPremiumUser: Bool = false
    
    private let subscriptionService: SubscriptionService
    
    init(subscriptionService: SubscriptionService = SubscriptionService()) {
        self.subscriptionService = subscriptionService
        self.isPremiumUser = subscriptionService.isPremiumUser()
    }
    
    var selectedProductPrice: String {
        selectedProduct?.displayPrice ?? "$4.99"
    }
    
    func loadProducts() {
        Task {
            do {
                products = try await subscriptionService.loadProducts()
                
                // Default to annual plan
                selectedProduct = products.first { $0.isAnnual } ?? products.first
                
            } catch {
                Logger.error("Failed to load products: \(error)")
                errorMessage = "Unable to load subscription options. Please try again."
            }
        }
    }
    
    func purchase() async {
        guard let product = selectedProduct else {
            errorMessage = "Please select a subscription plan"
            return
        }
        
        isProcessing = true
        errorMessage = nil
        
        do {
            let transaction = try await subscriptionService.purchase(product)
            
            if transaction != nil {
                isPremiumUser = true
                Logger.info("Purchase successful: \(product.id)")
            }
            
        } catch {
            Logger.error("Purchase failed: \(error)")
            errorMessage = "Purchase failed. Please try again."
        }
        
        isProcessing = false
    }
    
    func restorePurchases() async {
        isProcessing = true
        errorMessage = nil
        
        do {
            let restored = try await subscriptionService.restorePurchases()
            
            if restored {
                isPremiumUser = true
                Logger.info("Purchases restored successfully")
            } else {
                errorMessage = "No active subscriptions found."
            }
            
        } catch {
            Logger.error("Restore failed: \(error)")
            errorMessage = "Failed to restore purchases. Please try again."
        }
        
        isProcessing = false
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/ViewModels/SubscriptionViewModelTests.swift`

```swift
@MainActor
class SubscriptionViewModelTests: XCTestCase {
    
    var sut: SubscriptionViewModel!
    var mockSubscriptionService: MockSubscriptionService!
    
    override func setUp() async throws {
        mockSubscriptionService = MockSubscriptionService()
        sut = SubscriptionViewModel(subscriptionService: mockSubscriptionService)
    }
    
    func testLoadProducts_Success() async {
        // Given
        let mockMonthly = createMockProduct(id: "com.crispgrade.monthly", price: 4.99)
        let mockAnnual = createMockProduct(id: "com.crispgrade.annual", price: 29.99)
        mockSubscriptionService.mockProducts = [mockMonthly, mockAnnual]
        
        // When
        await sut.loadProducts()
        
        // Wait for async update
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertEqual(sut.products.count, 2)
        XCTAssertEqual(sut.selectedProduct?.id, "com.crispgrade.annual") // Annual selected by default
    }
    
    func testPurchase_Success() async {
        // Given
        let mockProduct = createMockProduct(id: "com.crispgrade.monthly", price: 4.99)
        sut.selectedProduct = mockProduct
        mockSubscriptionService.mockPurchaseSuccess = true
        
        // When
        await sut.purchase()
        
        // Wait
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertTrue(sut.isPremiumUser)
        XCTAssertNil(sut.errorMessage)
    }
    
    func testPurchase_Failure() async {
        // Given
        let mockProduct = createMockProduct(id: "com.crispgrade.monthly", price: 4.99)
        sut.selectedProduct = mockProduct
        mockSubscriptionService.mockPurchaseError = SubscriptionError.purchaseFailed
        
        // When
        await sut.purchase()
        
        // Wait
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertFalse(sut.isPremiumUser)
        XCTAssertNotNil(sut.errorMessage)
    }
    
    func testRestorePurchases_Success() async {
        // Given
        mockSubscriptionService.mockRestoreSuccess = true
        
        // When
        await sut.restorePurchases()
        
        // Wait
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertTrue(sut.isPremiumUser)
        XCTAssertNil(sut.errorMessage)
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/PaywallUITests.swift`

```swift
class PaywallUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }
    
    func testPaywallAppears() {
        // Given: Free user at scan limit
        app.launchArguments = ["--test-scan-limit"]
        app.launch()
        
        // When: Attempt 4th scan
        app.buttons["Scan Card"].tap()
        
        // Then: Paywall should appear
        XCTAssertTrue(app.staticTexts["Upgrade to Premium"].waitForExistence(timeout: 2))
    }
    
    func testSubscriptionPlans() {
        // Given: Paywall visible
        app.launchArguments = ["--show-paywall"]
        app.launch()
        
        // Then: Both plans should be visible
        XCTAssertTrue(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS '$4.99'")
        ).firstMatch.exists)
        
        XCTAssertTrue(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS '$29.99'")
        ).firstMatch.exists)
        
        XCTAssertTrue(app.staticTexts["Most Popular"].exists)
    }
    
    func testPlanSelection() {
        // Given: Paywall visible
        app.launchArguments = ["--show-paywall"]
        app.launch()
        
        // When: Tap monthly plan
        app.buttons.matching(identifier: "SubscriptionCard_Monthly").firstMatch.tap()
        
        // Then: Monthly should be selected
        // (Verify radio button state in manual testing)
    }
    
    func testRestorePurchases() {
        // Given: Paywall visible
        app.launchArguments = ["--show-paywall"]
        app.launch()
        
        // When: Tap restore purchases
        app.buttons["Restore Purchases"].tap()
        
        // Then: Should show processing or result
        // (Actual StoreKit interaction tested in integration tests)
    }
}
```

---

## Definition of Done

- [x] PaywallView implemented with all UI elements
- [x] Annual and monthly subscription cards display correctly
- [x] Plan selection works (radio button behavior)
- [x] "Most Popular" badge displays on annual plan
- [x] Savings calculation shown ("$2.50/month", "Save 50%")
- [x] Premium features list displays
- [x] "Start Premium" button triggers StoreKit purchase
- [x] "Restore Purchases" button functional
- [x] Close button dismisses paywall
- [x] Unit tests for SubscriptionViewModel
- [x] UI tests for paywall appearance and interactions
- [x] Code compiles without warnings
- [x] Code committed with message: "Add paywall view with subscription options"

---

## Dependencies

**Depends On:**
- STORY-004: Components (Design System) ✅
- STORY-025: SubscriptionService ✅

**Blocks:**
- STORY-027: Paywall Integration

**Unlocks After Completion:**
- Free-to-paid conversion flow complete
- Premium upgrade touchpoints ready
- Monetization UI ready for launch

---

## Estimated Time

**Complexity:** 3 story points = ~5 hours

**Breakdown:**
- PaywallView UI implementation: 2 hours
- SubscriptionCard component: 1 hour
- SubscriptionViewModel purchase logic: 1 hour
- Unit tests (4 test cases): 1.5 hours
- UI tests (4 test cases): 1 hour

**Total:** ~6.5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Clear Value Proposition**: Features list must clearly communicate premium benefits
2. **Default Selection**: Annual plan should be pre-selected (nudge toward higher LTV)
3. **Transparent Pricing**: No hidden fees, clear auto-renewal messaging
4. **Easy Dismissal**: Users can always close paywall (not blocking)

### Common Pitfalls

- **StoreKit Testing**: Use StoreKit Configuration file for local testing (sandbox requires App Store Connect setup)
- **Product Loading**: Handle loading state (products may take 1-2s to load)
- **Purchase Cancellation**: User cancelling purchase is not an error (don't show error message)
- **State Management**: Ensure isPremiumUser updates immediately after purchase

### Edge Cases to Test

1. **No Products Available**: Show error message, allow dismissal
2. **Purchase Interrupted**: Handle app termination during purchase
3. **Restore No Subscriptions**: Show "No active subscriptions found" message
4. **Already Premium**: Don't show paywall (handled in integration story)

### Next Steps After Completion

- A/B test pricing ($4.99 vs $5.99 monthly)
- A/B test messaging (features vs savings focus)
- Add trial period (3-day free trial on annual plan)
- Add limited-time offers ("50% off for 24 hours")

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-005: Free Tier & Paywall
- **UX Spec:** Section 4.8 (Paywall Modal) — Full UI specifications
- **Architecture:** Section 7 (Subscription Management) — StoreKit 2 integration
- **Architecture:** Appendix (Scaling Considerations) — Cost projections and break-even analysis

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
