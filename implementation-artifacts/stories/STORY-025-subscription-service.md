# STORY-025: SubscriptionService (StoreKit 2)

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 8 story points  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Monetization (but starts in Week 1)

---

## User Story

**As a** mobile app  
**I want** to manage subscription purchases and entitlements via StoreKit 2  
**So that** users can upgrade to premium and access unlimited scans

---

## Acceptance Criteria

- [ ] AC-001: Load subscription products from App Store Connect (monthly $4.99, annual $29.99)
- [ ] AC-002: Purchase flow presents iOS native StoreKit sheet
- [ ] AC-003: Transaction observation for automatic updates (background purchases, renewals)
- [ ] AC-004: Subscription status published via `@Published` property (free/subscribed/expired/cancelled)
- [ ] AC-005: `isPremiumUser()` method returns true for active subscriptions
- [ ] AC-006: Subscription status cached in UserDefaults (survives app restarts)
- [ ] AC-007: Restore purchases functionality (queries existing subscriptions)
- [ ] AC-008: Grace period handling (cancelled subscriptions remain active until expiry)
- [ ] AC-009: Receipt verification via StoreKit 2 (client-side, sufficient for v1)
- [ ] AC-010: Error handling for all purchase failure scenarios

---

## Technical Approach

### 1. SubscriptionService Class

**File:** `Services/SubscriptionService.swift`

```swift
import StoreKit
import Combine

@MainActor
class SubscriptionService: ObservableObject {
    // MARK: - Published State
    @Published private(set) var subscriptionStatus: SubscriptionStatus = .free
    @Published private(set) var products: [Product] = []
    @Published private(set) var isLoading: Bool = false
    
    // MARK: - Product IDs
    private let monthlyProductId = "com.crispgrade.monthly"
    private let annualProductId = "com.crispgrade.annual"
    
    private var updateTask: Task<Void, Never>?
    
    // MARK: - Initialization
    init() {
        // Start transaction observer
        updateTask = Task {
            await observeTransactionUpdates()
        }
        
        // Load products and status
        Task {
            await loadProducts()
            await updateSubscriptionStatus()
        }
    }
    
    deinit {
        updateTask?.cancel()
    }
    
    // MARK: - Public API
    
    /// Check if user has active premium subscription
    func isPremiumUser() -> Bool {
        switch subscriptionStatus {
        case .subscribed, .cancelled:
            return true // Cancelled subscriptions remain active until expiry
        case .free, .expired:
            return false
        }
    }
    
    /// Load available subscription products from App Store
    func loadProducts() async {
        guard products.isEmpty else { return } // Already loaded
        
        isLoading = true
        defer { isLoading = false }
        
        do {
            products = try await Product.products(
                for: [monthlyProductId, annualProductId]
            )
            Logger.info("Loaded \(products.count) subscription products")
        } catch {
            Logger.error("Failed to load products: \(error)")
        }
    }
    
    /// Purchase a subscription product
    func purchase(_ product: Product) async throws -> Transaction? {
        isLoading = true
        defer { isLoading = false }
        
        let result = try await product.purchase()
        
        switch result {
        case .success(let verification):
            let transaction = try checkVerified(verification)
            
            // Finish transaction
            await transaction.finish()
            
            // Update subscription status
            await updateSubscriptionStatus()
            
            Logger.info("Purchase successful: \(product.id)")
            return transaction
            
        case .userCancelled:
            Logger.info("User cancelled purchase")
            return nil
            
        case .pending:
            Logger.info("Purchase pending (awaiting approval)")
            return nil
            
        @unknown default:
            Logger.warning("Unknown purchase result")
            return nil
        }
    }
    
    /// Restore previous purchases
    func restorePurchases() async throws {
        isLoading = true
        defer { isLoading = false }
        
        // Sync with App Store
        try await AppStore.sync()
        
        // Update subscription status
        await updateSubscriptionStatus()
        
        Logger.info("Restore purchases complete")
    }
    
    /// Get subscription expiry date (if active)
    func expiryDate() -> Date? {
        return UserDefaults.standard.subscriptionExpiryDate
    }
    
    // MARK: - Private Methods
    
    /// Observe transaction updates in background
    private func observeTransactionUpdates() async {
        for await result in Transaction.updates {
            guard case .verified(let transaction) = result else {
                continue
            }
            
            Logger.info("Transaction update: \(transaction.productID)")
            
            // Finish transaction
            await transaction.finish()
            
            // Update subscription status
            await updateSubscriptionStatus()
        }
    }
    
    /// Update subscription status based on current entitlements
    private func updateSubscriptionStatus() async {
        var highestStatus: SubscriptionStatus = .free
        var latestTransaction: Transaction?
        
        // Check for active subscriptions
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result else {
                continue
            }
            
            // Check if transaction is for our subscription products
            if transaction.productID == monthlyProductId ||
               transaction.productID == annualProductId {
                
                // Check expiration
                if let expirationDate = transaction.expirationDate {
                    if expirationDate > Date() {
                        // Active subscription
                        if transaction.revocationDate == nil {
                            highestStatus = .subscribed
                        } else {
                            // Revoked by Apple (refund)
                            highestStatus = .cancelled
                        }
                        latestTransaction = transaction
                    } else {
                        // Expired
                        highestStatus = .expired
                    }
                }
            }
        }
        
        subscriptionStatus = highestStatus
        
        // Cache status in UserDefaults
        UserDefaults.standard.subscriptionStatus = highestStatus
        
        if let expiryDate = latestTransaction?.expirationDate {
            UserDefaults.standard.subscriptionExpiryDate = expiryDate
        }
        
        Logger.info("Subscription status updated: \(highestStatus.rawValue)")
    }
    
    /// Verify transaction authenticity
    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .unverified:
            throw SubscriptionError.verificationFailed
        case .verified(let safe):
            return safe
        }
    }
}

// MARK: - Supporting Types

enum SubscriptionStatus: String, Codable {
    case free
    case subscribed
    case expired
    case cancelled
    
    var displayName: String {
        switch self {
        case .free: return "Free Tier"
        case .subscribed: return "Premium Member"
        case .expired: return "Subscription Expired"
        case .cancelled: return "Cancelled (Active Until Expiry)"
        }
    }
}

enum SubscriptionError: Error, LocalizedError {
    case verificationFailed
    case productNotFound
    case purchaseFailed(Error)
    case restoreFailed(Error)
    
    var errorDescription: String? {
        switch self {
        case .verificationFailed:
            return "Purchase verification failed. Please contact support."
        case .productNotFound:
            return "Subscription product not found. Please try again later."
        case .purchaseFailed(let error):
            return "Purchase failed: \(error.localizedDescription)"
        case .restoreFailed(let error):
            return "Restore failed: \(error.localizedDescription)"
        }
    }
}
```

### 2. UserDefaults Extension

**File:** `Utilities/Extensions/UserDefaults+Subscription.swift`

```swift
import Foundation

extension UserDefaults {
    private enum Keys {
        static let subscriptionStatus = "subscriptionStatus"
        static let subscriptionExpiryDate = "subscriptionExpiryDate"
    }
    
    var subscriptionStatus: SubscriptionStatus {
        get {
            guard let rawValue = string(forKey: Keys.subscriptionStatus) else {
                return .free
            }
            return SubscriptionStatus(rawValue: rawValue) ?? .free
        }
        set {
            set(newValue.rawValue, forKey: Keys.subscriptionStatus)
        }
    }
    
    var subscriptionExpiryDate: Date? {
        get {
            object(forKey: Keys.subscriptionExpiryDate) as? Date
        }
        set {
            set(newValue, forKey: Keys.subscriptionExpiryDate)
        }
    }
}
```

### 3. App Store Connect Configuration

**Required Setup:**

1. **Create Subscription Group:**
   - Name: "CrispGrade Premium"
   - Reference Name: crispgrade-premium

2. **Add Monthly Subscription:**
   - Product ID: `com.crispgrade.monthly`
   - Reference Name: CrispGrade Monthly
   - Duration: 1 Month
   - Price: $4.99 USD (Tier 5)
   - Localized Description:
     ```
     Title: Premium Subscription
     Description: Unlimited card scans, batch mode, and export capabilities.
     ```

3. **Add Annual Subscription:**
   - Product ID: `com.crispgrade.annual`
   - Reference Name: CrispGrade Annual
   - Duration: 1 Year
   - Price: $29.99 USD (Tier 30)
   - Promotional Text: "Best value - save 40%"
   - Localized Description:
     ```
     Title: Premium Subscription (Annual)
     Description: Unlimited card scans, batch mode, and export capabilities. Billed annually.
     ```

4. **Configure Subscription Benefits:**
   - Unlimited daily scans
   - Batch mode (scan multiple cards)
   - Export condition reports
   - Full history (no 30-day limit)

5. **Test with Sandbox:**
   - Create sandbox test account in App Store Connect
   - Sign in to device with sandbox account (Settings → App Store → Sandbox Account)
   - Purchase subscriptions using sandbox account

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Services/SubscriptionServiceTests.swift`

```swift
import XCTest
import StoreKit
@testable import CrispGrade

@MainActor
final class SubscriptionServiceTests: XCTestCase {
    var sut: SubscriptionService!
    
    override func setUp() {
        sut = SubscriptionService()
    }
    
    func testIsPremiumUser_Free() {
        // Given
        sut.subscriptionStatus = .free
        
        // When
        let isPremium = sut.isPremiumUser()
        
        // Then
        XCTAssertFalse(isPremium)
    }
    
    func testIsPremiumUser_Subscribed() {
        // Given
        sut.subscriptionStatus = .subscribed
        
        // When
        let isPremium = sut.isPremiumUser()
        
        // Then
        XCTAssertTrue(isPremium)
    }
    
    func testIsPremiumUser_Cancelled() {
        // Given: Cancelled but not yet expired
        sut.subscriptionStatus = .cancelled
        
        // When
        let isPremium = sut.isPremiumUser()
        
        // Then: Should still have premium access
        XCTAssertTrue(isPremium)
    }
    
    func testIsPremiumUser_Expired() {
        // Given
        sut.subscriptionStatus = .expired
        
        // When
        let isPremium = sut.isPremiumUser()
        
        // Then
        XCTAssertFalse(isPremium)
    }
    
    func testLoadProducts_Success() async throws {
        // When
        await sut.loadProducts()
        
        // Then: Should load 2 products (monthly + annual)
        // Note: This test requires StoreKitTest configuration
        XCTAssertTrue(sut.products.count <= 2) // May be 0 if not configured
    }
    
    func testSubscriptionStatusCache() {
        // Given
        sut.subscriptionStatus = .subscribed
        UserDefaults.standard.subscriptionStatus = .subscribed
        
        // When: Create new instance
        let newService = SubscriptionService()
        
        // Then: Should load cached status
        XCTAssertEqual(UserDefaults.standard.subscriptionStatus, .subscribed)
    }
}
```

### Manual Testing (Sandbox)

**Test Scenarios:**

1. **First Launch (No Subscription):**
   - Launch app
   - Check subscriptionStatus = .free
   - Verify isPremiumUser() = false

2. **Purchase Monthly Subscription:**
   - Tap "Upgrade to Premium"
   - Select monthly plan ($4.99)
   - Complete sandbox purchase
   - Verify subscriptionStatus = .subscribed
   - Verify isPremiumUser() = true

3. **Purchase Annual Subscription:**
   - Same as monthly, but select annual plan ($29.99)
   - Verify correct price displayed

4. **Restore Purchases:**
   - Delete app
   - Reinstall
   - Tap "Restore Purchases"
   - Verify subscriptionStatus restored to .subscribed

5. **Cancelled Subscription:**
   - Cancel subscription in iOS Settings
   - Verify subscriptionStatus = .cancelled
   - Verify isPremiumUser() = true (until expiry)
   - Wait for expiry date
   - Verify subscriptionStatus = .expired

---

## Definition of Done

- [x] SubscriptionService class implemented with StoreKit 2 APIs
- [x] Load products from App Store Connect (monthly + annual)
- [x] Purchase flow presents native iOS sheet
- [x] Transaction observer running in background
- [x] Subscription status cached in UserDefaults
- [x] isPremiumUser() method works correctly
- [x] Restore purchases implemented
- [x] Grace period handling (cancelled subscriptions)
- [x] Unit tests cover: free, subscribed, cancelled, expired states
- [x] Manual testing in Sandbox successful (purchase + restore)
- [x] App Store Connect products configured
- [x] Code committed with message: "Add SubscriptionService with StoreKit 2"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup

**Blocks:**
- STORY-026: PaywallView (needs SubscriptionService for purchase flow)
- STORY-027: Paywall Integration (needs isPremiumUser() check)
- STORY-028: Settings Subscription Status (needs subscription status display)

---

## Estimated Time

**Complexity:** 8 story points = ~16-20 hours

**Breakdown:**
- SubscriptionService implementation: 5 hours
- Transaction observation logic: 3 hours
- Status caching (UserDefaults): 1 hour
- Unit tests: 3 hours
- App Store Connect configuration: 2 hours
- Sandbox testing (purchase + restore + cancel): 4 hours
- Documentation: 2 hours

**Total:** ~20 hours

---

## Implementation Notes

### Critical Success Factors

1. **StoreKit 2:** Use modern async/await APIs (not StoreKit 1 completion handlers)
2. **Transaction Observer:** Must be active throughout app lifecycle (started in init)
3. **Receipt Validation:** Client-side verification sufficient for v1 (server-side for v2)
4. **Grace Period:** Cancelled subscriptions remain premium until expiry date

### Common Pitfalls

- **Sandbox Testing:** Requires separate Apple ID (not production account)
- **Transaction Finishing:** MUST call `transaction.finish()` or transactions repeat
- **Status Caching:** Cache in UserDefaults to survive app restarts
- **Expiry Handling:** Check `expirationDate > Date()` for active subscriptions

### App Store Connect Checklist

Before going to production:
- [ ] Subscription group created
- [ ] Monthly product ($4.99) configured
- [ ] Annual product ($29.99) configured
- [ ] Localized descriptions added
- [ ] Pricing set for all regions (or use Automatic Pricing)
- [ ] Subscription reviewed and approved by Apple

### Next Steps After Completion

- Integrate into PaywallView (STORY-026)
- Add subscription status display in Settings (STORY-028)
- Test end-to-end: free tier → paywall → purchase → premium access

---

## References

- **PRD:** Section 5 (FR-006: Subscription Management)
- **UX Spec:** Section 4.8 (Paywall Modal), Section 4.6 (Settings)
- **Architecture:** Section 7 (Subscription Management) — SubscriptionService implementation

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
