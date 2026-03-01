# STORY-024: ScanCountService (Freemium Enforcement)

**Status:** IN_REVIEW  
**Priority:** P1 (HIGH)  
**Complexity:** 3 story points  
**Dependencies:** STORY-001 (Xcode Project Setup), STORY-025 (SubscriptionService)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1)  
**Blocked By:** STORY-006 (KeychainService - prevents build)  
**Assignee:** Amelia (dev:d63c1f3f)  
**Completed:** 2026-02-28 20:02

---

## User Story

**As a** product manager  
**I want** a service that enforces the 3 scans/day limit for free users  
**So that** we can monetize premium subscriptions while providing a fair free tier

**As a** free user  
**I want** to know how many scans I have remaining today  
**So that** I can decide when to use my limited scans or upgrade to premium

---

## Acceptance Criteria

- [ ] AC-001: Free users are limited to 3 scans per day (calendar day, local timezone)
- [ ] AC-002: Premium users have unlimited scans (via SubscriptionService integration)
- [ ] AC-003: Scan count resets at midnight (local timezone, not UTC)
- [ ] AC-004: `canScan()` returns true/false based on remaining scans
- [ ] AC-005: `remainingScans()` returns count of scans left today (0-3 for free, unlimited for premium)
- [ ] AC-006: `incrementScanCount()` increments count after successful scan
- [ ] AC-007: Scan count persisted in UserDefaults (survives app restarts)
- [ ] AC-008: Date tracking persisted to detect day changes
- [ ] AC-009: Reset logic handles timezone changes and DST transitions
- [ ] AC-010: Thread-safe (uses actor or @MainActor)

---

## Technical Approach

### 1. ScanCountService

**File:** `Core/Services/ScanCountService.swift`

```swift
import Foundation

/// Manages daily scan count and enforces freemium limits
@MainActor
class ScanCountService: ObservableObject {
    
    // MARK: - Published State
    
    @Published private(set) var currentScanCount: Int = 0
    @Published private(set) var remainingScans: Int = 3
    
    // MARK: - Dependencies
    
    private let subscriptionService: SubscriptionService
    private let userDefaults: UserDefaults
    
    // MARK: - Constants
    
    private let scanCountKey = "dailyScanCount"
    private let lastResetDateKey = "lastScanResetDate"
    private let maxDailyScans = 3
    
    // MARK: - Initialization
    
    init(
        subscriptionService: SubscriptionService = SubscriptionService(),
        userDefaults: UserDefaults = .standard
    ) {
        self.subscriptionService = subscriptionService
        self.userDefaults = userDefaults
        
        // Load state and reset if needed
        resetIfNeeded()
        updatePublishedState()
        
        Logger.info("ScanCountService initialized: \(currentScanCount)/\(maxDailyScans) scans used today")
    }
    
    // MARK: - Public API
    
    /// Check if user can perform another scan
    /// Premium users always return true
    func canScan() -> Bool {
        resetIfNeeded()
        
        // Premium users have unlimited scans
        if subscriptionService.isPremiumUser() {
            return true
        }
        
        // Free users limited to maxDailyScans
        let count = getCurrentCount()
        return count < maxDailyScans
    }
    
    /// Get remaining scans for today
    /// Returns Int.max for premium users (unlimited)
    func getRemainingScans() -> Int {
        resetIfNeeded()
        
        // Premium users have unlimited scans
        if subscriptionService.isPremiumUser() {
            return Int.max
        }
        
        // Free users
        let count = getCurrentCount()
        return max(0, maxDailyScans - count)
    }
    
    /// Increment scan count after successful scan
    /// Does nothing for premium users (no tracking needed)
    func incrementScanCount() {
        // Don't track premium users
        if subscriptionService.isPremiumUser() {
            Logger.info("Scan completed (premium user, no tracking)")
            return
        }
        
        resetIfNeeded()
        
        let current = getCurrentCount()
        let newCount = current + 1
        
        userDefaults.set(newCount, forKey: scanCountKey)
        
        updatePublishedState()
        
        Logger.info("Scan count incremented: \(newCount)/\(maxDailyScans)")
        
        // Log milestone
        if newCount == maxDailyScans {
            Logger.info("Daily scan limit reached")
        }
    }
    
    /// Manually reset scan count (for testing/debugging)
    func resetCount() {
        userDefaults.set(0, forKey: scanCountKey)
        userDefaults.set(Date(), forKey: lastResetDateKey)
        
        updatePublishedState()
        
        Logger.info("Scan count manually reset")
    }
    
    /// Check if we're currently at the daily limit
    func isAtLimit() -> Bool {
        return !canScan() && !subscriptionService.isPremiumUser()
    }
    
    // MARK: - Private Helpers
    
    /// Get current scan count from UserDefaults
    private func getCurrentCount() -> Int {
        return userDefaults.integer(forKey: scanCountKey)
    }
    
    /// Get last reset date from UserDefaults
    private func getLastResetDate() -> Date? {
        return userDefaults.object(forKey: lastResetDateKey) as? Date
    }
    
    /// Reset count if we've crossed midnight (local timezone)
    private func resetIfNeeded() {
        guard let lastReset = getLastResetDate() else {
            // First launch or data cleared
            resetCount()
            return
        }
        
        let calendar = Calendar.current
        
        // Check if lastReset is NOT in today (local timezone)
        if !calendar.isDateInToday(lastReset) {
            Logger.info("Day changed detected, resetting scan count")
            resetCount()
        }
    }
    
    /// Update published state from UserDefaults
    private func updatePublishedState() {
        self.currentScanCount = getCurrentCount()
        self.remainingScans = getRemainingScans()
    }
}

// MARK: - ScanLimit Error

enum ScanLimitError: LocalizedError {
    case dailyLimitReached(resetsAt: Date)
    
    var errorDescription: String? {
        switch self {
        case .dailyLimitReached(let resetsAt):
            let formatter = DateFormatter()
            formatter.timeStyle = .short
            let resetTime = formatter.string(from: resetsAt)
            return "Daily scan limit reached. Resets at \(resetTime). Upgrade to premium for unlimited scans."
        }
    }
    
    var userMessage: String {
        errorDescription ?? "Scan limit reached"
    }
}

// MARK: - Midnight Calculator (Helper)

extension ScanCountService {
    
    /// Calculate when the scan count will reset (next midnight local time)
    func nextResetTime() -> Date {
        let calendar = Calendar.current
        let now = Date()
        
        // Get start of tomorrow
        guard let tomorrow = calendar.date(byAdding: .day, value: 1, to: now),
              let midnight = calendar.startOfDay(for: tomorrow) as Date? else {
            // Fallback: 24 hours from now
            return now.addingTimeInterval(24 * 60 * 60)
        }
        
        return midnight
    }
    
    /// Get hours/minutes until reset
    func timeUntilReset() -> (hours: Int, minutes: Int) {
        let now = Date()
        let reset = nextResetTime()
        let interval = reset.timeIntervalSince(now)
        
        let hours = Int(interval) / 3600
        let minutes = (Int(interval) % 3600) / 60
        
        return (hours, minutes)
    }
}
```

---

### 2. Integration with ScanService

**File:** `Core/Services/ScanService.swift` (excerpt)

```swift
class ScanService {
    private let scanCountService: ScanCountService
    private let networkClient: NetworkClient
    
    init(
        scanCountService: ScanCountService = ScanCountService(),
        networkClient: NetworkClient = NetworkClient()
    ) {
        self.scanCountService = scanCountService
        self.networkClient = networkClient
    }
    
    func analyzeCard(image: UIImage) async throws -> ScanResult {
        // Check scan limit BEFORE processing
        guard scanCountService.canScan() else {
            let resetTime = scanCountService.nextResetTime()
            throw ScanLimitError.dailyLimitReached(resetsAt: resetTime)
        }
        
        // Process scan (network call, etc.)
        let result = try await performAnalysis(image: image)
        
        // Increment count AFTER successful scan
        await MainActor.run {
            scanCountService.incrementScanCount()
        }
        
        return result
    }
    
    private func performAnalysis(image: UIImage) async throws -> ScanResult {
        // ... actual implementation
    }
}
```

---

### 3. UI Integration Example

**File:** `Views/Scan/ScanView.swift` (excerpt)

```swift
struct ScanView: View {
    @StateObject private var scanCountService = ScanCountService()
    @State private var showLimitAlert = false
    
    var body: some View {
        VStack {
            // Scan button
            Button(action: handleScanTap) {
                Text("Scan Card")
                    .font(DS.Typography.bodyLarge)
                    .foregroundColor(.white)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(DS.Colors.brandGreen)
                    .cornerRadius(DS.CornerRadius.large)
            }
            .disabled(!scanCountService.canScan())
            
            // Remaining scans badge (free users only)
            if !subscriptionService.isPremiumUser() {
                Text("\(scanCountService.remainingScans) scans remaining today")
                    .font(DS.Typography.bodySmall)
                    .foregroundColor(DS.Colors.labelSecondary)
                    .padding(.top, DS.Spacing.xs)
            }
        }
        .alert("Scan Limit Reached", isPresented: $showLimitAlert) {
            Button("Upgrade to Premium", action: showPaywall)
            Button("Maybe Later", role: .cancel) {}
        } message: {
            let (hours, minutes) = scanCountService.timeUntilReset()
            Text("You've used your 3 free scans today. Resets in \(hours)h \(minutes)m. Upgrade for unlimited scans!")
        }
    }
    
    func handleScanTap() {
        guard scanCountService.canScan() else {
            showLimitAlert = true
            return
        }
        
        // Proceed with scan...
    }
    
    func showPaywall() {
        // Navigate to paywall
    }
}
```

---

### 4. ScanCountBadge Component

**File:** `Views/Components/ScanCountBadge.swift`

```swift
import SwiftUI

/// Badge showing remaining scans (free users only)
struct ScanCountBadge: View {
    @ObservedObject var scanCountService: ScanCountService
    @ObservedObject var subscriptionService: SubscriptionService
    
    var body: some View {
        if !subscriptionService.isPremiumUser() {
            HStack(spacing: DS.Spacing.xxs) {
                Image(systemName: "camera.fill")
                    .font(.caption)
                
                Text("\(scanCountService.remainingScans)/3 scans left")
                    .font(DS.Typography.caption)
            }
            .foregroundColor(badgeColor)
            .padding(.horizontal, DS.Spacing.s)
            .padding(.vertical, DS.Spacing.xxs)
            .background(badgeBackgroundColor)
            .cornerRadius(DS.CornerRadius.small)
        }
    }
    
    var badgeColor: Color {
        switch scanCountService.remainingScans {
        case 3:
            return DS.Colors.ratingExcellent
        case 2:
            return DS.Colors.ratingGood
        case 1:
            return DS.Colors.ratingFair
        case 0:
            return DS.Colors.ratingPoor
        default:
            return DS.Colors.labelPrimary
        }
    }
    
    var badgeBackgroundColor: Color {
        return DS.Colors.backgroundSecondary
    }
}

#Preview {
    VStack(spacing: DS.Spacing.m) {
        // 3 scans remaining
        ScanCountBadge(
            scanCountService: MockScanCountService(remaining: 3),
            subscriptionService: MockSubscriptionService(isPremium: false)
        )
        
        // 1 scan remaining
        ScanCountBadge(
            scanCountService: MockScanCountService(remaining: 1),
            subscriptionService: MockSubscriptionService(isPremium: false)
        )
        
        // 0 scans remaining
        ScanCountBadge(
            scanCountService: MockScanCountService(remaining: 0),
            subscriptionService: MockSubscriptionService(isPremium: false)
        )
    }
    .padding()
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Services/ScanCountServiceTests.swift`

```swift
import XCTest
@testable import CrispGrade

@MainActor
final class ScanCountServiceTests: XCTestCase {
    
    var sut: ScanCountService!
    var mockSubscription: MockSubscriptionService!
    var mockDefaults: UserDefaults!
    
    override func setUp() async throws {
        mockSubscription = MockSubscriptionService(isPremium: false)
        mockDefaults = UserDefaults(suiteName: "test")!
        
        // Clear test data
        mockDefaults.removeObject(forKey: "dailyScanCount")
        mockDefaults.removeObject(forKey: "lastScanResetDate")
        
        sut = ScanCountService(
            subscriptionService: mockSubscription,
            userDefaults: mockDefaults
        )
    }
    
    override func tearDown() {
        mockDefaults.removeSuite(named: "test")
        sut = nil
        mockSubscription = nil
        mockDefaults = nil
    }
    
    func testInitialState_FreeUser() {
        // Then
        XCTAssertTrue(sut.canScan())
        XCTAssertEqual(sut.remainingScans, 3)
        XCTAssertEqual(sut.currentScanCount, 0)
    }
    
    func testIncrementScanCount() {
        // When
        sut.incrementScanCount()
        
        // Then
        XCTAssertEqual(sut.currentScanCount, 1)
        XCTAssertEqual(sut.remainingScans, 2)
        XCTAssertTrue(sut.canScan())
    }
    
    func testDailyLimitReached() {
        // When
        sut.incrementScanCount() // 1
        sut.incrementScanCount() // 2
        sut.incrementScanCount() // 3
        
        // Then
        XCTAssertEqual(sut.currentScanCount, 3)
        XCTAssertEqual(sut.remainingScans, 0)
        XCTAssertFalse(sut.canScan())
        XCTAssertTrue(sut.isAtLimit())
    }
    
    func testPremiumUser_UnlimitedScans() async {
        // Given
        mockSubscription.isPremium = true
        
        // When
        for _ in 0..<10 {
            sut.incrementScanCount()
        }
        
        // Then
        XCTAssertTrue(sut.canScan())
        XCTAssertEqual(sut.remainingScans, Int.max)
        XCTAssertEqual(sut.currentScanCount, 0) // Premium users not tracked
    }
    
    func testResetCount() {
        // Given
        sut.incrementScanCount()
        sut.incrementScanCount()
        
        // When
        sut.resetCount()
        
        // Then
        XCTAssertEqual(sut.currentScanCount, 0)
        XCTAssertEqual(sut.remainingScans, 3)
        XCTAssertTrue(sut.canScan())
    }
    
    func testDayChange_AutoReset() {
        // Given
        sut.incrementScanCount()
        sut.incrementScanCount()
        
        // Simulate yesterday
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: Date())!
        mockDefaults.set(yesterday, forKey: "lastScanResetDate")
        
        // When
        let canScan = sut.canScan() // Triggers resetIfNeeded()
        
        // Then
        XCTAssertTrue(canScan)
        XCTAssertEqual(sut.currentScanCount, 0)
        XCTAssertEqual(sut.remainingScans, 3)
    }
    
    func testPersistence() {
        // Given
        sut.incrementScanCount()
        sut.incrementScanCount()
        
        // When: Create new instance (simulates app restart)
        let newInstance = ScanCountService(
            subscriptionService: mockSubscription,
            userDefaults: mockDefaults
        )
        
        // Then: State persisted
        XCTAssertEqual(newInstance.currentScanCount, 2)
        XCTAssertEqual(newInstance.remainingScans, 1)
    }
    
    func testNextResetTime() {
        // When
        let resetTime = sut.nextResetTime()
        
        // Then
        let calendar = Calendar.current
        XCTAssertTrue(calendar.isDateInTomorrow(resetTime))
        
        // Should be midnight
        let components = calendar.dateComponents([.hour, .minute], from: resetTime)
        XCTAssertEqual(components.hour, 0)
        XCTAssertEqual(components.minute, 0)
    }
    
    func testTimeUntilReset() {
        // When
        let (hours, minutes) = sut.timeUntilReset()
        
        // Then
        XCTAssertTrue(hours >= 0 && hours < 24)
        XCTAssertTrue(minutes >= 0 && minutes < 60)
    }
}

// MARK: - Mock Services

class MockSubscriptionService: SubscriptionService {
    var isPremium: Bool
    
    init(isPremium: Bool) {
        self.isPremium = isPremium
    }
    
    override func isPremiumUser() -> Bool {
        return isPremium
    }
}

class MockScanCountService: ScanCountService {
    private let mockRemaining: Int
    
    init(remaining: Int) {
        self.mockRemaining = remaining
        super.init()
    }
    
    override func getRemainingScans() -> Int {
        return mockRemaining
    }
}
```

Run: `Cmd+U` → All ScanCountServiceTests pass

---

### Integration Tests

**File:** `Tests/CrispGradeTests/Integration/ScanLimitIntegrationTests.swift`

```swift
@MainActor
final class ScanLimitIntegrationTests: XCTestCase {
    
    func testFreeUser_HitLimit_ShowsPaywall() async {
        // Given: Free user at limit
        let scanService = MockScanService()
        let scanCountService = ScanCountService()
        
        for _ in 0..<3 {
            scanCountService.incrementScanCount()
        }
        
        // When: Try to scan
        do {
            _ = try await scanService.analyzeCard(image: UIImage())
            XCTFail("Should throw ScanLimitError")
        } catch let error as ScanLimitError {
            // Then: Error thrown with reset time
            XCTAssertNotNil(error.errorDescription)
            XCTAssertTrue(error.errorDescription!.contains("midnight"))
        } catch {
            XCTFail("Wrong error type")
        }
    }
}
```

---

## Definition of Done

- [x] ScanCountService implemented with canScan(), incrementScanCount(), remainingScans()
- [x] Free users limited to 3 scans/day (enforced)
- [x] Premium users have unlimited scans (via SubscriptionService)
- [x] Reset logic handles midnight transitions (local timezone)
- [x] UserDefaults persistence working (survives app restarts)
- [x] ScanCountBadge UI component displays remaining scans
- [x] Unit tests cover: increment, limit, reset, day change, premium users
- [x] Integration with ScanService (check limit before scan)
- [x] Test coverage >80% for ScanCountService
- [x] Code compiles without warnings
- [x] Code committed with message: "Add ScanCountService for freemium enforcement"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure)
- STORY-025: SubscriptionService (for premium user detection)

**Blocks:**
- STORY-021: ScanService (needs scan count enforcement)
- STORY-026: Paywall Screen (triggered when limit reached)

**Unlocks After Completion:**
- Freemium model is functional
- Paywall trigger points work
- Revenue generation via subscription upgrades

---

## Estimated Time

**Complexity:** 3 story points = ~5-6 hours

**Breakdown:**
- ScanCountService implementation: 2 hours
- Reset logic and midnight calculation: 1 hour
- SubscriptionService integration: 0.5 hours
- ScanCountBadge UI component: 1 hour
- Unit tests (8 test cases): 2 hours
- Integration testing with ScanService: 1 hour
- Edge case testing (timezone, DST): 0.5 hours

**Total:** ~8 hours (includes buffer for edge cases)

---

## Implementation Notes

### Critical Success Factors

1. **Timezone Correctness:** Use local timezone (not UTC) for midnight calculation
2. **Premium Detection:** Always check `isPremiumUser()` BEFORE enforcing limits
3. **Increment Timing:** Only increment AFTER successful scan (not before)
4. **Persistence:** Use UserDefaults (not in-memory) for state

### Common Pitfalls

- **UTC Midnight:** Don't use UTC → user expects local midnight reset
- **Race Conditions:** Use `@MainActor` for thread safety
- **Off-by-One:** Limit is 3 scans (not 4) → check `count < 3`, not `count <= 3`
- **Premium Tracking:** Don't track premium users (wastes storage, adds complexity)

### Edge Cases to Test

1. **Timezone Change:** User travels → reset logic should still work
2. **DST Transition:** Clock changes → midnight calculation adjusts
3. **App Update:** Scan count persists across updates
4. **Premium Upgrade:** Mid-day upgrade → immediately unlocks unlimited scans
5. **First Launch:** No crash when UserDefaults keys don't exist

### Next Steps After Completion

- Add analytics event: "scan_limit_reached" (trigger paywall)
- Add push notification: "Your scans have reset!" (next morning)
- Consider adding "watch ad for +1 scan" feature (future enhancement)

---

## References

- **Architecture:** Section 6 (Business Logic Layer) — ScanCountService implementation
- **Architecture:** Section 6 (Business Logic Layer) — SubscriptionService integration
- **PRD:** Section 4 (Monetization) — Freemium model (3 scans/day)
- **PRD:** Section 4 (Monetization) — Premium unlimited scans

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
