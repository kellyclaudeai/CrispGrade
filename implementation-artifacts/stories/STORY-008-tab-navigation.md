# STORY-008: Tab Navigation Structure

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 2 story points  
**Dependencies:** STORY-001 (Xcode Project Setup), STORY-003 (Design System)  
**Parallel Status:** PARALLEL_READY (after STORY-001, STORY-003)  
**Phase:** Foundation (Week 1-2)

---

## User Story

**As a** user  
**I want** to navigate between Scan, History, and Settings screens using tabs  
**So that** I can easily access all major features of the app

---

## Acceptance Criteria

- [ ] AC-001: TabView implemented with 3 tabs: Scan, History, Settings
- [ ] AC-002: Scan tab is the default (appears first when app launches)
- [ ] AC-003: Tab icons use SF Symbols (camera.fill, clock.fill, gearshape.fill)
- [ ] AC-004: Tab labels match UX spec ("Scan", "History", "Settings")
- [ ] AC-005: Active tab uses brand green color (DS.Colors.brandGreen)
- [ ] AC-006: Inactive tabs use label secondary color (DS.Colors.labelSecondary)
- [ ] AC-007: Placeholder views created for each tab (will be replaced in future stories)
- [ ] AC-008: Tab selection state persists across app sessions (if user was on History, relaunch opens History)
- [ ] AC-009: Tabs work in both light and dark mode
- [ ] AC-010: VoiceOver announces tab names correctly

---

## Technical Approach

### 1. TabView Implementation

**File:** `Views/TabNavigationView.swift`

```swift
import SwiftUI

/// Main tab navigation container
struct TabNavigationView: View {
    @AppStorage("selectedTab") private var selectedTab: Tab = .scan
    
    var body: some View {
        TabView(selection: $selectedTab) {
            // MARK: Scan Tab
            ScanPlaceholderView()
                .tabItem {
                    Label("Scan", systemImage: "camera.fill")
                }
                .tag(Tab.scan)
            
            // MARK: History Tab
            HistoryPlaceholderView()
                .tabItem {
                    Label("History", systemImage: "clock.fill")
                }
                .tag(Tab.history)
            
            // MARK: Settings Tab
            SettingsPlaceholderView()
                .tabItem {
                    Label("Settings", systemImage: "gearshape.fill")
                }
                .tag(Tab.settings)
        }
        .accentColor(DS.Colors.brandGreen)
    }
}

// MARK: - Tab Enum

enum Tab: String, CaseIterable {
    case scan
    case history
    case settings
    
    var title: String {
        switch self {
        case .scan: return "Scan"
        case .history: return "History"
        case .settings: return "Settings"
        }
    }
    
    var icon: String {
        switch self {
        case .scan: return "camera.fill"
        case .history: return "clock.fill"
        case .settings: return "gearshape.fill"
        }
    }
}

#Preview {
    TabNavigationView()
}
```

---

### 2. Placeholder Views

**File:** `Views/Scan/ScanPlaceholderView.swift`

```swift
import SwiftUI

/// Placeholder for Scan tab (replaced in STORY-012: Scan Screen)
struct ScanPlaceholderView: View {
    var body: some View {
        NavigationView {
            VStack(spacing: DS.Spacing.l) {
                Image(systemName: "camera.fill")
                    .font(.system(size: 80))
                    .foregroundColor(DS.Colors.brandGreen)
                
                Text("Scan Tab")
                    .font(DS.Typography.title1)
                    .foregroundColor(DS.Colors.labelPrimary)
                
                Text("This is where the camera scan interface will be.")
                    .font(DS.Typography.body)
                    .foregroundColor(DS.Colors.labelSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, DS.Spacing.xl)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(DS.Colors.background)
            .navigationTitle("Scan")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

#Preview {
    ScanPlaceholderView()
}
```

**File:** `Views/History/HistoryPlaceholderView.swift`

```swift
import SwiftUI

/// Placeholder for History tab (replaced in STORY-011: History Screen)
struct HistoryPlaceholderView: View {
    var body: some View {
        NavigationView {
            VStack(spacing: DS.Spacing.l) {
                Image(systemName: "clock.fill")
                    .font(.system(size: 80))
                    .foregroundColor(DS.Colors.brandGreen)
                
                Text("History Tab")
                    .font(DS.Typography.title1)
                    .foregroundColor(DS.Colors.labelPrimary)
                
                Text("This is where past scan results will appear.")
                    .font(DS.Typography.body)
                    .foregroundColor(DS.Colors.labelSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, DS.Spacing.xl)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(DS.Colors.background)
            .navigationTitle("History")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

#Preview {
    HistoryPlaceholderView()
}
```

**File:** `Views/Settings/SettingsPlaceholderView.swift`

```swift
import SwiftUI

/// Placeholder for Settings tab (replaced in STORY-014: Settings Screen)
struct SettingsPlaceholderView: View {
    var body: some View {
        NavigationView {
            VStack(spacing: DS.Spacing.l) {
                Image(systemName: "gearshape.fill")
                    .font(.system(size: 80))
                    .foregroundColor(DS.Colors.brandGreen)
                
                Text("Settings Tab")
                    .font(DS.Typography.title1)
                    .foregroundColor(DS.Colors.labelPrimary)
                
                Text("This is where app settings will appear.")
                    .font(DS.Typography.body)
                    .foregroundColor(DS.Colors.labelSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, DS.Spacing.xl)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(DS.Colors.background)
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

#Preview {
    SettingsPlaceholderView()
}
```

---

### 3. App Integration

**File:** `App/CrispGradeApp.swift` (modification)

```swift
import SwiftUI

@main
struct CrispGradeApp: App {
    let persistenceController = PersistenceController.shared
    
    init() {
        // Clean up old scans for free users
        let isPremium = SubscriptionService().isPremiumUser()
        persistenceController.deleteOldScansIfNeeded(isPremium: isPremium)
    }
    
    var body: some Scene {
        WindowGroup {
            TabNavigationView()
                .environment(\.managedObjectContext, persistenceController.container.viewContext)
        }
    }
}
```

---

### 4. Tab Badge (Optional Enhancement)

**File:** `Views/Components/TabBadge.swift`

```swift
import SwiftUI

/// Badge for tab bar (e.g., "3 scans left" on Scan tab)
struct TabBadgeView: View {
    @ObservedObject var scanCountService: ScanCountService
    
    var body: some View {
        if scanCountService.remainingScans < 3 && scanCountService.remainingScans > 0 {
            Text("\(scanCountService.remainingScans)")
                .font(.caption2)
                .foregroundColor(.white)
                .padding(4)
                .background(DS.Colors.skipRed)
                .clipShape(Circle())
        }
    }
}

// Usage (future):
// .badge(scanCountService.remainingScans < 3 ? "\(scanCountService.remainingScans)" : nil)
```

---

## Test Requirements

### Manual Testing

**Scenario 1: Tab Navigation**
1. Launch app → Scan tab should be selected by default
2. Tap History tab → History placeholder view appears
3. Tap Settings tab → Settings placeholder view appears
4. Tap Scan tab → Scan placeholder view appears

**Scenario 2: Tab Selection Persistence**
1. Navigate to History tab
2. Kill app (swipe up in app switcher)
3. Relaunch app → History tab should still be selected

**Scenario 3: Tab Bar Styling**
1. Verify active tab icon is brand green
2. Verify inactive tab icons are gray
3. Verify tab labels are readable

**Scenario 4: Dark Mode**
1. Enable dark mode → verify tab bar colors adapt correctly
2. Verify placeholder views use dark mode colors

**Scenario 5: VoiceOver**
1. Enable VoiceOver
2. Swipe through tab bar → verify each tab is announced correctly

---

### Unit Tests

**File:** `Tests/CrispGradeTests/Navigation/TabNavigationTests.swift`

```swift
import XCTest
import SwiftUI
@testable import CrispGrade

final class TabNavigationTests: XCTestCase {
    
    func testTabEnumValues() {
        XCTAssertEqual(Tab.scan.title, "Scan")
        XCTAssertEqual(Tab.history.title, "History")
        XCTAssertEqual(Tab.settings.title, "Settings")
        
        XCTAssertEqual(Tab.scan.icon, "camera.fill")
        XCTAssertEqual(Tab.history.icon, "clock.fill")
        XCTAssertEqual(Tab.settings.icon, "gearshape.fill")
    }
    
    func testTabAllCases() {
        let allTabs = Tab.allCases
        XCTAssertEqual(allTabs.count, 3)
        XCTAssertTrue(allTabs.contains(.scan))
        XCTAssertTrue(allTabs.contains(.history))
        XCTAssertTrue(allTabs.contains(.settings))
    }
    
    func testTabRawValues() {
        XCTAssertEqual(Tab.scan.rawValue, "scan")
        XCTAssertEqual(Tab.history.rawValue, "history")
        XCTAssertEqual(Tab.settings.rawValue, "settings")
    }
    
    func testTabNavigationViewCreation() {
        let view = TabNavigationView()
        XCTAssertNotNil(view)
    }
    
    func testPlaceholderViewsCreation() {
        let scanView = ScanPlaceholderView()
        let historyView = HistoryPlaceholderView()
        let settingsView = SettingsPlaceholderView()
        
        XCTAssertNotNil(scanView)
        XCTAssertNotNil(historyView)
        XCTAssertNotNil(settingsView)
    }
}
```

Run: `Cmd+U` → All TabNavigationTests pass

---

### UI Tests (Optional)

**File:** `Tests/CrispGradeUITests/TabNavigationUITests.swift`

```swift
import XCTest

final class TabNavigationUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }
    
    func testTabSwitching() {
        // Given: App launched (Scan tab selected by default)
        XCTAssertTrue(app.staticTexts["Scan Tab"].exists)
        
        // When: Tap History tab
        app.tabBars.buttons["History"].tap()
        
        // Then: History placeholder appears
        XCTAssertTrue(app.staticTexts["History Tab"].exists)
        
        // When: Tap Settings tab
        app.tabBars.buttons["Settings"].tap()
        
        // Then: Settings placeholder appears
        XCTAssertTrue(app.staticTexts["Settings Tab"].exists)
        
        // When: Tap Scan tab
        app.tabBars.buttons["Scan"].tap()
        
        // Then: Scan placeholder appears
        XCTAssertTrue(app.staticTexts["Scan Tab"].exists)
    }
    
    func testDefaultTabSelection() {
        // Given: App launched
        // Then: Scan tab should be selected
        XCTAssertTrue(app.staticTexts["Scan Tab"].exists)
    }
}
```

Run: `Cmd+U` → All TabNavigationUITests pass

---

## Definition of Done

- [x] TabView created with 3 tabs (Scan, History, Settings)
- [x] Tab icons configured with SF Symbols
- [x] Tab labels match UX spec
- [x] Brand green accent color applied to active tab
- [x] Placeholder views created for each tab with NavigationView
- [x] Default tab is Scan
- [x] Tab selection persists using @AppStorage
- [x] Dark mode support verified
- [x] VoiceOver labels configured
- [x] Unit tests cover Tab enum and view creation
- [x] Code compiles without warnings
- [x] Code committed with message: "Add tab navigation structure with placeholders"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure)
- STORY-003: Design System (need brand green color)

**Blocks:**
- STORY-012: Scan Screen (replaces ScanPlaceholderView)
- STORY-011: History Screen (replaces HistoryPlaceholderView)
- STORY-014: Settings Screen (replaces SettingsPlaceholderView)

**Unlocks After Completion:**
- Basic navigation structure for all screens
- Placeholder views for feature development
- Tab-based user flow

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- TabNavigationView implementation: 1 hour
- Placeholder views (3 views): 1 hour
- App integration: 0.5 hours
- @AppStorage persistence: 0.5 hours
- Unit tests: 1 hour
- UI testing (optional): 0.5 hours
- Dark mode verification: 0.5 hours

**Total:** ~5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Default Tab:** Scan tab must be default (tag matching initial @AppStorage value)
2. **Persistence:** Use @AppStorage for tab selection (not @State)
3. **NavigationView:** Each placeholder must have NavigationView for future screen navigation
4. **Accent Color:** Apply `.accentColor()` to TabView (not individual tabs)

### Common Pitfalls

- **Missing NavigationView:** Forgetting NavigationView in placeholders → future screens won't have navigation bar
- **Wrong Persistence:** Using @State instead of @AppStorage → tab selection lost on relaunch
- **Hardcoded Colors:** Using `Color.green` instead of `DS.Colors.brandGreen`
- **Tab Order:** Tab enum cases must match tab order in TabView

### Edge Cases to Test

1. **First Launch:** Default tab should be Scan (not undefined)
2. **Background/Foreground:** Tab selection should persist across app lifecycle events
3. **VoiceOver:** Tab bar should be navigable with VoiceOver swipes
4. **Dynamic Type:** Tab labels should scale with text size

### Next Steps After Completion

- Replace placeholder views with actual screens (STORY-011, 012, 014)
- Add tab badges for scan count or notifications
- Add analytics tracking for tab switches

---

## References

- **UX Spec:** Section 4 (Navigation Patterns) — Tab bar structure
- **UX Spec:** Section 5 (Visual Design System) — Tab icons and colors
- **Architecture:** Section 2 (iOS Application Architecture) — TabView as root navigation
- **Apple Docs:** SwiftUI TabView
- **Apple Docs:** @AppStorage for persistence

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
