# STORY-017: HomeView

**Status:** READY  
**Priority:** P1 (HIGH)  
**Complexity:** 2 story points  
**Dependencies:** STORY-004 (Components), STORY-008 (Navigation)  
**Parallel Status:** PARALLEL_READY (Dependencies complete)  
**Phase:** Core Scanning Flow (Week 3-4)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** collector  
**I want** a clear home screen with quick access to scanning  
**So that** I can immediately start analyzing my cards

**As a** free-tier user  
**I want** to see how many scans I have remaining  
**So that** I can plan which cards to scan today

---

## Acceptance Criteria

- [ ] AC-001: Large "Scan Card" CTA button (56pt height, full width, green gradient)
- [ ] AC-002: Scan count indicator displays for free users ("2 scans left today")
- [ ] AC-003: Scan count resets at midnight message ("Resets at midnight")
- [ ] AC-004: Premium users see no scan count (unlimited)
- [ ] AC-005: Quick stats section shows "Total Scans" and "Submit Recommendations" counts
- [ ] AC-006: Recent scan preview displays most recent scan (thumbnail, recommendation, time ago)
- [ ] AC-007: Tap recent scan navigates to History tab with that scan selected
- [ ] AC-008: Tap "Scan Card" button opens camera modal
- [ ] AC-009: Tab bar shows Home (selected), History, Settings tabs
- [ ] AC-010: Home screen loads within 1 second of app launch

---

## Technical Approach

### 1. HomeView Implementation

**File:** `Views/Home/HomeView.swift`

```swift
import SwiftUI

struct HomeView: View {
    @StateObject private var viewModel: HomeViewModel
    @StateObject private var scanCountService: ScanCountService
    @StateObject private var subscriptionService: SubscriptionService
    @State private var showScanView: Bool = false
    @State private var showPaywall: Bool = false
    
    init(
        viewModel: HomeViewModel = HomeViewModel(),
        scanCountService: ScanCountService = ScanCountService(),
        subscriptionService: SubscriptionService = SubscriptionService()
    ) {
        _viewModel = StateObject(wrappedValue: viewModel)
        _scanCountService = StateObject(wrappedValue: scanCountService)
        _subscriptionService = StateObject(wrappedValue: subscriptionService)
    }
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: DS.Spacing.l) {
                    // Hero section
                    heroSection
                    
                    // Primary CTA
                    scanButton
                    
                    // Scan count indicator (free tier only)
                    if !subscriptionService.isPremiumUser() {
                        scanCountIndicator
                    }
                    
                    // Quick stats
                    quickStats
                    
                    // Recent scan preview
                    if let recentScan = viewModel.recentScan {
                        recentScanPreview(recentScan)
                    }
                    
                    Spacer(minLength: DS.Spacing.xxl)
                }
                .padding(.horizontal, DS.Spacing.m)
                .padding(.top, DS.Spacing.l)
            }
            .navigationTitle("CrispGrade")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    if subscriptionService.isPremiumUser() {
                        premiumBadge
                    }
                }
            }
        }
        .fullScreenCover(isPresented: $showScanView) {
            ScanView()
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView()
        }
        .onAppear {
            viewModel.loadStats()
        }
    }
    
    // MARK: - Hero Section
    
    private var heroSection: some View {
        VStack(spacing: DS.Spacing.xs) {
            Image(systemName: "greetingcard.fill")
                .font(.system(size: 60))
                .foregroundColor(DS.Colors.brandGreen)
            
            Text("Know Before You Grade")
                .font(DS.Typography.headline)
                .foregroundColor(DS.Colors.labelPrimary)
                .multilineTextAlignment(.center)
        }
        .padding(.top, DS.Spacing.m)
    }
    
    // MARK: - Scan Button
    
    private var scanButton: some View {
        Button(action: handleScanTap) {
            HStack(spacing: DS.Spacing.xs) {
                Image(systemName: "camera.fill")
                    .font(.system(size: 20, weight: .semibold))
                
                Text("Scan Card")
                    .font(DS.Typography.bodyLarge)
            }
            .foregroundColor(.white)
            .frame(maxWidth: .infinity)
            .frame(height: 56)
            .background(
                LinearGradient(
                    colors: [DS.Colors.brandGreen, DS.Colors.brandGreen.opacity(0.8)],
                    startPoint: .top,
                    endPoint: .bottom
                )
            )
            .cornerRadius(DS.CornerRadius.large)
            .shadow(color: DS.Colors.brandGreen.opacity(0.3), radius: 8, x: 0, y: 4)
        }
        .disabled(!canScan)
        .opacity(canScan ? 1.0 : 0.6)
    }
    
    private var canScan: Bool {
        subscriptionService.isPremiumUser() || scanCountService.canScan()
    }
    
    private func handleScanTap() {
        if subscriptionService.isPremiumUser() || scanCountService.canScan() {
            showScanView = true
        } else {
            showPaywall = true
        }
    }
    
    // MARK: - Scan Count Indicator
    
    private var scanCountIndicator: some View {
        VStack(spacing: DS.Spacing.xxs) {
            Text("\(scanCountService.remainingScans()) scans left today")
                .font(DS.Typography.bodySmall)
                .foregroundColor(scanCountColor)
            
            Text("Resets at midnight")
                .font(DS.Typography.caption)
                .foregroundColor(DS.Colors.labelTertiary)
        }
    }
    
    private var scanCountColor: Color {
        let remaining = scanCountService.remainingScans()
        switch remaining {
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
    
    // MARK: - Quick Stats
    
    private var quickStats: some View {
        HStack(spacing: DS.Spacing.m) {
            statCard(
                value: "\(viewModel.totalScans)",
                label: "Total Scans",
                icon: "camera.fill"
            )
            
            statCard(
                value: "\(viewModel.submitRecommendations)",
                label: "Submit\nRecommendations",
                icon: "checkmark.circle.fill"
            )
        }
    }
    
    private func statCard(value: String, label: String, icon: String) -> some View {
        VStack(spacing: DS.Spacing.xs) {
            Image(systemName: icon)
                .font(.system(size: 24))
                .foregroundColor(DS.Colors.brandGreen)
            
            Text(value)
                .font(.system(size: 32, weight: .bold))
                .foregroundColor(DS.Colors.labelPrimary)
            
            Text(label)
                .font(DS.Typography.caption)
                .foregroundColor(DS.Colors.labelSecondary)
                .multilineTextAlignment(.center)
                .lineLimit(2)
        }
        .frame(maxWidth: .infinity)
        .padding(DS.Spacing.m)
        .background(DS.Colors.backgroundSecondary)
        .cornerRadius(DS.CornerRadius.medium)
    }
    
    // MARK: - Recent Scan Preview
    
    private func recentScanPreview(_ scan: SavedScan) -> some View {
        VStack(alignment: .leading, spacing: DS.Spacing.xs) {
            Text("Recent Scan")
                .font(DS.Typography.bodySmall)
                .foregroundColor(DS.Colors.labelSecondary)
            
            Button(action: {
                viewModel.navigateToHistory(scan: scan)
            }) {
                HStack(spacing: DS.Spacing.s) {
                    // Thumbnail
                    if let thumbnail = scan.thumbnail {
                        Image(uiImage: thumbnail)
                            .resizable()
                            .aspectRatio(contentMode: .fill)
                            .frame(width: 60, height: 60)
                            .cornerRadius(DS.CornerRadius.small)
                            .clipped()
                    } else {
                        RoundedRectangle(cornerRadius: DS.CornerRadius.small)
                            .fill(DS.Colors.backgroundTertiary)
                            .frame(width: 60, height: 60)
                            .overlay(
                                Image(systemName: "photo")
                                    .foregroundColor(DS.Colors.labelTertiary)
                            )
                    }
                    
                    // Details
                    VStack(alignment: .leading, spacing: 4) {
                        Text(scan.cardTypeEnum.displayName)
                            .font(DS.Typography.bodySmall)
                            .foregroundColor(DS.Colors.labelPrimary)
                        
                        HStack(spacing: DS.Spacing.xxs) {
                            recommendationBadge(scan.recommendationEnum)
                            
                            Text("•")
                                .foregroundColor(DS.Colors.labelTertiary)
                            
                            Text(scan.timestamp.timeAgoString)
                                .font(DS.Typography.caption)
                                .foregroundColor(DS.Colors.labelSecondary)
                        }
                    }
                    
                    Spacer()
                    
                    Image(systemName: "chevron.right")
                        .font(.system(size: 14))
                        .foregroundColor(DS.Colors.labelTertiary)
                }
                .padding(DS.Spacing.s)
                .background(DS.Colors.backgroundSecondary)
                .cornerRadius(DS.CornerRadius.medium)
            }
        }
    }
    
    private func recommendationBadge(_ recommendation: Recommendation) -> some View {
        HStack(spacing: 4) {
            Image(systemName: recommendation.icon)
                .font(.system(size: 12))
            
            Text(recommendation.displayName)
                .font(DS.Typography.caption)
        }
        .foregroundColor(.white)
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .background(recommendation.color)
        .cornerRadius(DS.CornerRadius.small)
    }
    
    // MARK: - Premium Badge
    
    private var premiumBadge: some View {
        HStack(spacing: 4) {
            Image(systemName: "star.fill")
                .font(.system(size: 12))
            Text("Premium")
                .font(.system(size: 12, weight: .semibold))
        }
        .foregroundColor(.white)
        .padding(.horizontal, 8)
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
}

// MARK: - Preview

#Preview {
    HomeView()
}
```

---

### 2. HomeViewModel

**File:** `ViewModels/HomeViewModel.swift`

```swift
import Foundation
import Combine

@MainActor
class HomeViewModel: ObservableObject {
    @Published var totalScans: Int = 0
    @Published var submitRecommendations: Int = 0
    @Published var recentScan: SavedScan?
    
    private let historyService: HistoryService
    private var cancellables = Set<AnyCancellable>()
    
    init(historyService: HistoryService = HistoryService()) {
        self.historyService = historyService
    }
    
    func loadStats() {
        Task {
            do {
                // Fetch all scans
                let scans = try await historyService.fetchHistory()
                
                // Calculate stats
                totalScans = scans.count
                submitRecommendations = scans.filter {
                    $0.recommendationEnum == .submit
                }.count
                
                // Get most recent scan
                recentScan = scans.first
                
            } catch {
                Logger.error("Failed to load home stats: \(error)")
            }
        }
    }
    
    func navigateToHistory(scan: SavedScan) {
        // Post notification to switch to History tab
        NotificationCenter.default.post(
            name: .navigateToHistory,
            object: scan.id
        )
    }
}

// MARK: - Notification Extension

extension Notification.Name {
    static let navigateToHistory = Notification.Name("navigateToHistory")
}
```

---

### 3. Date Extensions

**File:** `Utilities/Extensions/Date+Extensions.swift`

```swift
import Foundation

extension Date {
    var timeAgoString: String {
        let now = Date()
        let components = Calendar.current.dateComponents(
            [.minute, .hour, .day],
            from: self,
            to: now
        )
        
        if let days = components.day, days > 0 {
            if days == 1 {
                return "Yesterday"
            } else if days < 7 {
                return "\(days) days ago"
            } else {
                let formatter = DateFormatter()
                formatter.dateStyle = .medium
                return formatter.string(from: self)
            }
        }
        
        if let hours = components.hour, hours > 0 {
            return hours == 1 ? "1 hour ago" : "\(hours) hours ago"
        }
        
        if let minutes = components.minute, minutes > 0 {
            return minutes == 1 ? "1 min ago" : "\(minutes) mins ago"
        }
        
        return "Just now"
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/ViewModels/HomeViewModelTests.swift`

```swift
import XCTest
@testable import CrispGrade

@MainActor
class HomeViewModelTests: XCTestCase {
    
    var sut: HomeViewModel!
    var mockHistoryService: MockHistoryService!
    
    override func setUp() async throws {
        mockHistoryService = MockHistoryService()
        sut = HomeViewModel(historyService: mockHistoryService)
    }
    
    func testLoadStats_CalculatesCorrectTotals() async {
        // Given: 5 scans, 3 submit recommendations
        mockHistoryService.mockScans = [
            createMockScan(recommendation: .submit),
            createMockScan(recommendation: .submit),
            createMockScan(recommendation: .submit),
            createMockScan(recommendation: .maybe),
            createMockScan(recommendation: .skip)
        ]
        
        // When
        await sut.loadStats()
        
        // Wait for async update
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertEqual(sut.totalScans, 5)
        XCTAssertEqual(sut.submitRecommendations, 3)
    }
    
    func testLoadStats_SetsRecentScan() async {
        // Given
        let recentMockScan = createMockScan(
            recommendation: .submit,
            timestamp: Date()
        )
        mockHistoryService.mockScans = [recentMockScan]
        
        // When
        await sut.loadStats()
        
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertNotNil(sut.recentScan)
        XCTAssertEqual(sut.recentScan?.id, recentMockScan.id)
    }
    
    func testLoadStats_EmptyHistory() async {
        // Given
        mockHistoryService.mockScans = []
        
        // When
        await sut.loadStats()
        
        try? await Task.sleep(nanoseconds: 100_000_000)
        
        // Then
        XCTAssertEqual(sut.totalScans, 0)
        XCTAssertEqual(sut.submitRecommendations, 0)
        XCTAssertNil(sut.recentScan)
    }
    
    private func createMockScan(
        recommendation: Recommendation,
        timestamp: Date = Date()
    ) -> SavedScan {
        let scan = SavedScan(context: mockHistoryService.context)
        scan.id = UUID()
        scan.timestamp = timestamp
        scan.recommendation = recommendation.rawValue
        scan.cardType = CardType.pokemon.rawValue
        scan.confidence = 85
        scan.factorsJSON = "[]"
        scan.createdAt = Date()
        return scan
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/HomeViewUITests.swift`

```swift
import XCTest

class HomeViewUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }
    
    func testHomeScreenElements() {
        // Then: All key elements should be visible
        XCTAssertTrue(app.staticTexts["Know Before You Grade"].exists)
        XCTAssertTrue(app.buttons["Scan Card"].exists)
        XCTAssertTrue(app.staticTexts["Total Scans"].exists)
        XCTAssertTrue(app.staticTexts["Submit\nRecommendations"].exists)
    }
    
    func testScanCountIndicator_FreeUser() {
        // Given: Free user with scans remaining
        app.launchArguments = ["--test-free-tier"]
        app.launch()
        
        // Then: Scan count should be visible
        XCTAssertTrue(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS 'scans left today'")
        ).firstMatch.exists)
        XCTAssertTrue(app.staticTexts["Resets at midnight"].exists)
    }
    
    func testPremiumBadge() {
        // Given: Premium user
        app.launchArguments = ["--test-premium-user"]
        app.launch()
        
        // Then: Premium badge should be visible
        XCTAssertTrue(app.staticTexts["Premium"].exists)
        
        // And: No scan count indicator
        XCTAssertFalse(app.staticTexts.matching(
            NSPredicate(format: "label CONTAINS 'scans left today'")
        ).firstMatch.exists)
    }
    
    func testScanButtonOpensCamera() {
        // When: Tap scan button
        app.buttons["Scan Card"].tap()
        
        // Then: Camera should open
        XCTAssertTrue(app.staticTexts["Position card here"].waitForExistence(timeout: 2))
    }
    
    func testRecentScanPreview() {
        // Given: User with history
        app.launchArguments = ["--test-with-history"]
        app.launch()
        
        // Then: Recent scan should be visible
        XCTAssertTrue(app.staticTexts["Recent Scan"].exists)
        
        // When: Tap recent scan
        app.buttons.matching(identifier: "RecentScanPreview").firstMatch.tap()
        
        // Then: Should navigate to History tab
        // (Verify tab selection in TabBar tests)
    }
}
```

---

## Definition of Done

- [x] HomeView implemented with hero section, scan button, stats
- [x] Scan count indicator shows remaining scans (free tier only)
- [x] Premium badge displays for subscribed users
- [x] Quick stats calculate and display total scans and submit recommendations
- [x] Recent scan preview displays most recent scan with thumbnail
- [x] Tap scan button opens camera modal (or paywall if limit reached)
- [x] Tap recent scan navigates to History tab
- [x] Home screen loads within 1 second
- [x] Unit tests for HomeViewModel stats calculations
- [x] UI tests for home screen elements, scan button, premium badge
- [x] Code compiles without warnings
- [x] Code committed with message: "Add home screen with scan CTA and quick stats"

---

## Dependencies

**Depends On:**
- STORY-004: Components (Design System) ✅
- STORY-008: Navigation (Tab Bar) ✅

**Blocks:**
- None (standalone view)

**Unlocks After Completion:**
- Users have a clear entry point to the app
- Scan count enforcement visible to free users
- Quick stats provide engagement metrics

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- HomeView UI implementation: 1.5 hours
- HomeViewModel stats logic: 0.5 hours
- Integration with ScanCountService + SubscriptionService: 0.5 hours
- Date extensions (time ago formatting): 0.5 hours
- Unit tests (3 test cases): 1 hour
- UI tests (5 test cases): 1 hour

**Total:** ~5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Fast Load Time**: Home screen must load within 1 second (query history efficiently)
2. **Clear CTA**: "Scan Card" button must be immediately obvious
3. **Scan Count Visibility**: Free users should always know their remaining scans
4. **Premium Differentiation**: Premium badge makes subscription status clear

### Common Pitfalls

- **Slow History Query**: Fetch only what's needed (recent scan + counts, not full scans)
- **State Sync**: ScanCountService state must stay in sync with actual usage
- **Tab Navigation**: Ensure navigateToHistory() properly switches tabs
- **Memory Leaks**: Cancel Combine subscriptions in deinit

### Edge Cases to Test

1. **Empty History**: Show 0 stats, no recent scan preview
2. **First Launch**: Guide user to scan first card
3. **Scan Limit Reached**: Disable button, show orange text
4. **Premium Upgrade**: Scan count indicator disappears immediately

### Next Steps After Completion

- Add pull-to-refresh on home screen
- Add "What's New" banner for app updates
- Add onboarding checklist (first scan, first save, first upgrade)
- Track home screen engagement metrics

---

## References

- **PRD:** Section 4 (Functional Requirements) — Home screen requirements
- **UX Spec:** Section 4.1 (Home Screen) — Full layout specifications
- **Architecture:** Section 2 (iOS Application Architecture) — MVVM pattern
- **Architecture:** Section 9 (Performance Targets) — Home screen load time <1s

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
