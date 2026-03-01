# STORY-001: Xcode Project Setup & Configuration

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 2 story points  
**Dependencies:** NONE  
**Parallel Status:** ROOT (all other stories depend on this)  
**Phase:** Foundation (Week 1)

---

## User Story

**As a** iOS developer  
**I want** a properly configured Xcode project with SwiftUI  
**So that** I can begin implementing CrispGrade features immediately

---

## Acceptance Criteria

- [ ] AC-001: Xcode project created with iOS deployment target 16.0+
- [ ] AC-002: SwiftUI app lifecycle configured (no SceneDelegate/AppDelegate)
- [ ] AC-003: Git repository initialized with .gitignore for Xcode
- [ ] AC-004: Build schemes configured (Debug, Release, Beta)
- [ ] AC-005: Project structure follows Architecture spec (App/, Views/, ViewModels/, Services/, Models/, etc.)
- [ ] AC-006: Info.plist configured with required permissions (camera, photo library)
- [ ] AC-007: Asset catalog created with placeholder app icon
- [ ] AC-008: Project builds successfully for both Simulator and Device
- [ ] AC-009: SwiftUI previews working
- [ ] AC-010: Bundle identifier set to `com.crispgrade.CrispGrade`

---

## Technical Approach

### 1. Project Creation

**Xcode Setup:**
```
1. Open Xcode → Create New Project
2. Choose iOS → App
3. Product Name: CrispGrade
4. Organization Identifier: com.crispgrade
5. Interface: SwiftUI
6. Language: Swift
7. Storage: Core Data (check box)
8. Include Tests: Yes (Unit Tests + UI Tests)
9. Create Git repository: Yes
```

**Deployment Target:**
- iOS 16.0 minimum (for StoreKit 2, SwiftUI improvements)
- Target devices: iPhone only (iPad supported as universal, but not optimized)

### 2. Project Structure

Create folders (Groups in Xcode):

```
CrispGrade/
├── App/
│   ├── CrispGradeApp.swift          # App entry point
│   └── Config.swift                  # Configuration (placeholder)
├── Views/
│   ├── Home/                         # Home screen views (empty)
│   ├── Scan/                         # Camera + scan views (empty)
│   ├── Results/                      # Results display views (empty)
│   ├── History/                      # History list views (empty)
│   ├── Subscription/                 # Paywall + subscription views (empty)
│   ├── Settings/                     # Settings views (empty)
│   └── Onboarding/                   # Onboarding views (empty)
├── ViewModels/                       # MVVM ViewModels (empty)
├── Services/                         # Business logic services (empty)
├── Models/                           # Data models (empty)
│   └── CoreData/                     # Core Data models (empty)
├── Networking/                       # Network client (empty)
├── Utilities/                        # Helpers and extensions (empty)
│   └── Extensions/                   # Swift extensions (empty)
├── Resources/
│   ├── Assets.xcassets               # Images, colors, app icon
│   ├── CrispGrade.xcdatamodeld       # Core Data model (auto-created)
│   └── Localizable.strings           # Localization strings
└── Tests/
    ├── CrispGradeTests/              # Unit tests
    └── CrispGradeUITests/            # UI tests
```

### 3. Build Schemes

**Debug Scheme:**
- Configuration: Debug
- Optimization: -Onone
- Compiler flags: `-DDEBUG`
- Environment: Development

**Release Scheme:**
- Configuration: Release
- Optimization: -O
- Strip debug symbols: Yes
- Environment: Production

**Beta Scheme (TestFlight):**
- Configuration: Release
- Optimization: -O
- Strip debug symbols: Yes
- Environment: Staging

### 4. Info.plist Configuration

Add required keys:

```xml
<key>NSCameraUsageDescription</key>
<string>CrispGrade needs camera access to scan your sports cards for grading analysis.</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>CrispGrade can import card photos from your library for analysis.</string>

<key>UILaunchStoryboardName</key>
<string>LaunchScreen</string>

<key>CFBundleDisplayName</key>
<string>CrispGrade</string>

<key>CFBundleIdentifier</key>
<string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>

<key>CFBundleVersion</key>
<string>1</string>

<key>CFBundleShortVersionString</key>
<string>1.0.0</string>
```

### 5. .gitignore

Create `.gitignore` for Xcode:

```
# Xcode
*.xcworkspace/xcuserdata/
*.xcodeproj/xcuserdata/
*.xcodeproj/project.xcworkspace/xcuserdata/
DerivedData/
*.moved-aside
*.pbxuser
*.mode1v3
*.mode2v3
*.perspectivev3
*.xccheckout
*.xcscmblueprint

# Build products
build/
*.ipa
*.dSYM.zip
*.dSYM

# CocoaPods (not used, but future-proof)
Pods/

# Swift Package Manager
.swiftpm/
.build/

# macOS
.DS_Store
```

### 6. Initial App Code

**CrispGradeApp.swift:**

```swift
import SwiftUI

@main
struct CrispGradeApp: App {
    // Core Data stack (auto-generated from template)
    let persistenceController = PersistenceController.shared
    
    init() {
        // Future: Config.initialize() for API keys
    }
    
    var body: some Scene {
        WindowGroup {
            ContentView()
                .environment(\.managedObjectContext, persistenceController.container.viewContext)
        }
    }
}
```

**ContentView.swift (Placeholder):**

```swift
import SwiftUI

struct ContentView: View {
    var body: some View {
        Text("CrispGrade")
            .font(.largeTitle)
            .foregroundColor(.green)
    }
}

#Preview {
    ContentView()
}
```

---

## Test Requirements

### Manual Testing

1. **Build Verification:**
   - Build for iOS Simulator (iPhone 14) → Success
   - Build for Physical Device → Success
   - SwiftUI Preview in ContentView → Renders correctly

2. **Project Structure:**
   - All folders created and visible in Xcode
   - No red files (missing references)

3. **Git Integration:**
   - `.git` directory exists
   - Initial commit present
   - `.gitignore` working (DerivedData/ not tracked)

### Automated Testing

**Unit Test Scaffold:**

```swift
import XCTest
@testable import CrispGrade

final class CrispGradeTests: XCTestCase {
    func testProjectSetup() throws {
        // Verify project loads
        XCTAssertNotNil(Bundle.main.bundleIdentifier)
        XCTAssertEqual(Bundle.main.bundleIdentifier, "com.crispgrade.CrispGrade")
    }
}
```

Run: `Cmd+U` (Unit Tests) → All tests pass

---

## Definition of Done

- [x] Xcode project created and opens without errors
- [x] Project structure matches Architecture spec
- [x] Build succeeds for Simulator and Device
- [x] SwiftUI preview renders in ContentView
- [x] Git repository initialized with .gitignore
- [x] Info.plist has camera + photo library permissions
- [x] Unit test scaffold runs successfully
- [x] Bundle identifier: `com.crispgrade.CrispGrade`
- [x] Deployment target: iOS 16.0+
- [x] Code committed to Git with message: "Initial project setup"

---

## Dependencies

**Blocks:** ALL other stories (this is the ROOT dependency)

**Unlocks After Completion:**
- STORY-002: Core Data Schema
- STORY-003: Design System
- STORY-005: NetworkClient
- STORY-006: Config & Keychain
- STORY-007: Logger Utility
- STORY-018: Edge Function Scaffold
- STORY-024: ScanCountService
- STORY-025: SubscriptionService

---

## Estimated Time

**Complexity:** 2 story points = ~2-4 hours

**Breakdown:**
- Xcode project creation: 30 minutes
- Folder structure setup: 30 minutes
- Info.plist configuration: 15 minutes
- Git initialization + .gitignore: 15 minutes
- Build verification (Simulator + Device): 30 minutes
- SwiftUI preview testing: 15 minutes
- Unit test scaffold: 15 minutes
- Documentation + commit: 30 minutes

**Total:** ~3 hours

---

## Implementation Notes

### Critical Success Factors

1. **Deployment Target:** Must be iOS 16.0+ (not 15.0) for StoreKit 2 improvements
2. **Core Data:** Enable during project creation (needed for SavedScan entity)
3. **Bundle Identifier:** Use `com.crispgrade.CrispGrade` exactly (needed for App Store)
4. **Camera Permission:** Info.plist descriptions must be present BEFORE first camera access

### Common Pitfalls

- **Signing Issues:** Use "Automatically manage signing" initially, configure proper certificates later
- **Simulator vs Device:** Test camera permission prompt on DEVICE (simulator has no camera)
- **SwiftUI Previews:** If previews fail, try Cmd+Opt+P (restart previews)

### Next Steps After Completion

Once STORY-001 is DONE, immediately spawn these 7 parallel stories:
1. STORY-003: Design System
2. STORY-005: NetworkClient
3. STORY-006: Config & Keychain
4. STORY-007: Logger Utility
5. STORY-018: Edge Function Scaffold
6. STORY-024: ScanCountService
7. STORY-025: SubscriptionService

---

## References

- **PRD:** Section 11 (Platform Requirements) — iOS 16.0+ minimum
- **Architecture:** Section 2 (iOS Application Architecture) — Project structure
- **UX Spec:** Section 7 (iOS Design Patterns) — SwiftUI components

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
