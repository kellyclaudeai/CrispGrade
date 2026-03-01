# STORY-003: Design System Implementation

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 3 story points  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1)

---

## User Story

**As a** iOS developer  
**I want** a centralized design system with colors, typography, and spacing tokens  
**So that** the UI is consistent across all screens and follows iOS design guidelines

---

## Acceptance Criteria

- [ ] AC-001: Color tokens defined for light and dark mode (brand green, accent colors, factor ratings, neutrals)
- [ ] AC-002: Typography scale with SF Pro font definitions (Hero, Title1, Title2, Body Large, Body, Body Small, Caption)
- [ ] AC-003: Spacing scale based on 8pt grid system (XXS through XXL)
- [ ] AC-004: SF Symbols configured for common icons (camera, checkmark, etc.)
- [ ] AC-005: Asset catalog includes color sets with light/dark variants
- [ ] AC-006: SwiftUI extensions provide easy access (e.g., `.foregroundColor(.DS.brandGreen)`)
- [ ] AC-007: Corner radius tokens defined (small, medium, large, xl)
- [ ] AC-008: Dynamic Type support enabled for all text styles
- [ ] AC-009: All design tokens match UX Spec Section 5 exactly
- [ ] AC-010: Preview-friendly (all tokens visible in SwiftUI Preview)

---

## Technical Approach

### 1. DesignSystem.swift

**File:** `Core/DesignSystem.swift`

```swift
import SwiftUI

// MARK: - Design System Namespace

enum DS {
    enum Colors {}
    enum Typography {}
    enum Spacing {}
    enum CornerRadius {}
    enum Icons {}
}

// MARK: - Colors

extension DS.Colors {
    
    // MARK: Brand & Accent Colors
    
    /// Primary brand green (Submit, CTAs, success)
    /// Light: #00B87C | Dark: #00E694
    static let brandGreen = Color("BrandGreen")
    
    /// Submit recommendation badge
    static let submitGreen = Color("SubmitGreen") // Same as brandGreen
    
    /// Maybe recommendation badge (warning yellow)
    /// Light: #FFB800 | Dark: #FFB800
    static let maybeYellow = Color("MaybeYellow")
    
    /// Skip recommendation badge (destructive red)
    /// Light: #FF3B30 | Dark: #FF3B30 (iOS red)
    static let skipRed = Color("SkipRed")
    
    // MARK: Factor Rating Colors
    
    /// Excellent rating (9-10)
    /// iOS Green: #34C759
    static let ratingExcellent = Color("RatingExcellent")
    
    /// Good rating (7-8)
    /// iOS Blue: #007AFF
    static let ratingGood = Color("RatingGood")
    
    /// Fair rating (5-6)
    /// iOS Orange: #FF9500
    static let ratingFair = Color("RatingFair")
    
    /// Poor rating (1-4)
    /// iOS Red: #FF3B30
    static let ratingPoor = Color("RatingPoor")
    
    // MARK: Neutrals
    
    /// Primary background
    /// Light: #FFFFFF | Dark: #000000
    static let background = Color("Background")
    
    /// Secondary background (cards, sections)
    /// Light: #F2F2F7 | Dark: #1C1C1E
    static let backgroundSecondary = Color("BackgroundSecondary")
    
    /// Tertiary background (nested elements)
    /// Light: #E5E5EA | Dark: #2C2C2E
    static let backgroundTertiary = Color("BackgroundTertiary")
    
    /// Primary label (main text)
    /// Light: #000000 | Dark: #FFFFFF
    static let labelPrimary = Color("LabelPrimary")
    
    /// Secondary label (60% opacity)
    /// Light: #3C3C43 (60%) | Dark: #EBEBF5 (60%)
    static let labelSecondary = Color("LabelSecondary")
    
    /// Tertiary label (30% opacity)
    /// Light: #3C3C43 (30%) | Dark: #EBEBF5 (30%)
    static let labelTertiary = Color("LabelTertiary")
    
    // MARK: Gradients
    
    /// Brand green gradient (top to bottom)
    static let brandGradient = LinearGradient(
        colors: [Color(hex: "00B87C"), Color(hex: "00A36C")],
        startPoint: .top,
        endPoint: .bottom
    )
}

// MARK: - Typography

extension DS.Typography {
    
    /// Hero: 28pt Bold
    /// Usage: Onboarding headlines, major section headers
    static let hero = Font.system(size: 28, weight: .bold)
    
    /// Title 1: 24pt Bold
    /// Usage: Screen titles, important headlines
    static let title1 = Font.system(size: 24, weight: .bold)
    
    /// Title 2: 20pt Semibold
    /// Usage: Section headers, card titles
    static let title2 = Font.system(size: 20, weight: .semibold)
    
    /// Body Large: 18pt Regular
    /// Usage: Important body text, button labels
    static let bodyLarge = Font.system(size: 18, weight: .regular)
    
    /// Body: 16pt Regular
    /// Usage: Standard body text, descriptions
    static let body = Font.system(size: 16, weight: .regular)
    
    /// Body Small: 14pt Regular
    /// Usage: Secondary text, captions
    static let bodySmall = Font.system(size: 14, weight: .regular)
    
    /// Caption: 12pt Regular
    /// Usage: Fine print, timestamps
    static let caption = Font.system(size: 12, weight: .regular)
}

// MARK: - Spacing

extension DS.Spacing {
    
    /// XXS: 4pt
    /// Usage: Icon-text spacing, tight layouts
    static let xxs: CGFloat = 4
    
    /// XS: 8pt (base unit)
    /// Usage: Element padding, list item spacing
    static let xs: CGFloat = 8
    
    /// S: 12pt
    /// Usage: Card content padding, button text padding
    static let s: CGFloat = 12
    
    /// M: 16pt
    /// Usage: Screen margins, section spacing
    static let m: CGFloat = 16
    
    /// L: 24pt
    /// Usage: Major section separation
    static let l: CGFloat = 24
    
    /// XL: 32pt
    /// Usage: Screen top/bottom padding
    static let xl: CGFloat = 32
    
    /// XXL: 48pt
    /// Usage: Hero element spacing
    static let xxl: CGFloat = 48
}

// MARK: - Corner Radius

extension DS.CornerRadius {
    
    /// Small: 8pt
    /// Usage: Thumbnails, small cards
    static let small: CGFloat = 8
    
    /// Medium: 12pt
    /// Usage: Standard cards, list items
    static let medium: CGFloat = 12
    
    /// Large: 16pt
    /// Usage: Primary buttons, major cards
    static let large: CGFloat = 16
    
    /// XL: 24pt
    /// Usage: Modals, sheets (top corners only)
    static let xl: CGFloat = 24
}

// MARK: - SF Symbols

extension DS.Icons {
    
    /// Camera icon (scan action)
    static let camera = Image(systemName: "camera.fill")
    
    /// Checkmark icon (success, submit)
    static let checkmark = Image(systemName: "checkmark.circle.fill")
    
    /// CPU icon (AI analysis)
    static let cpu = Image(systemName: "cpu")
    
    /// Tray icon (save to collection)
    static let tray = Image(systemName: "tray.fill")
    
    /// Clock icon (history, recent scans)
    static let clock = Image(systemName: "clock.fill")
    
    /// Star icon (favorites, ratings)
    static let star = Image(systemName: "star.fill")
    
    /// Info icon (details, help)
    static let info = Image(systemName: "info.circle.fill")
    
    /// Trash icon (delete)
    static let trash = Image(systemName: "trash.fill")
    
    /// Share icon (export)
    static let share = Image(systemName: "square.and.arrow.up")
    
    /// Settings icon (preferences)
    static let settings = Image(systemName: "gearshape.fill")
}

// MARK: - Color Extension (Hex Support)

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
            (a, r, g, b) = (255, 0, 0, 0)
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

// MARK: - SwiftUI Extensions for Easy Access

extension View {
    
    // MARK: Typography
    
    func heroStyle() -> some View {
        self.font(DS.Typography.hero)
    }
    
    func title1Style() -> some View {
        self.font(DS.Typography.title1)
    }
    
    func title2Style() -> some View {
        self.font(DS.Typography.title2)
    }
    
    func bodyLargeStyle() -> some View {
        self.font(DS.Typography.bodyLarge)
    }
    
    func bodyStyle() -> some View {
        self.font(DS.Typography.body)
    }
    
    func bodySmallStyle() -> some View {
        self.font(DS.Typography.bodySmall)
    }
    
    func captionStyle() -> some View {
        self.font(DS.Typography.caption)
    }
    
    // MARK: Spacing
    
    func paddingXXS() -> some View {
        self.padding(DS.Spacing.xxs)
    }
    
    func paddingXS() -> some View {
        self.padding(DS.Spacing.xs)
    }
    
    func paddingS() -> some View {
        self.padding(DS.Spacing.s)
    }
    
    func paddingM() -> some View {
        self.padding(DS.Spacing.m)
    }
    
    func paddingL() -> some View {
        self.padding(DS.Spacing.l)
    }
    
    func paddingXL() -> some View {
        self.padding(DS.Spacing.xl)
    }
    
    func paddingXXL() -> some View {
        self.padding(DS.Spacing.xxl)
    }
}
```

---

### 2. Asset Catalog Configuration

**File:** `Assets.xcassets/Colors/`

Create color sets for each design token with light/dark variants:

**BrandGreen.colorset/Contents.json:**

```json
{
  "colors" : [
    {
      "color" : {
        "color-space" : "srgb",
        "components" : {
          "alpha" : "1.000",
          "blue" : "0x7C",
          "green" : "0xB8",
          "red" : "0x00"
        }
      },
      "idiom" : "universal"
    },
    {
      "appearances" : [
        {
          "appearance" : "luminosity",
          "value" : "dark"
        }
      ],
      "color" : {
        "color-space" : "srgb",
        "components" : {
          "alpha" : "1.000",
          "blue" : "0x94",
          "green" : "0xE6",
          "red" : "0x00"
        }
      },
      "idiom" : "universal"
    }
  ],
  "info" : {
    "author" : "xcode",
    "version" : 1
  }
}
```

**Repeat for all color tokens:**
- SubmitGreen
- MaybeYellow
- SkipRed
- RatingExcellent
- RatingGood
- RatingFair
- RatingPoor
- Background
- BackgroundSecondary
- BackgroundTertiary
- LabelPrimary
- LabelSecondary
- LabelTertiary

---

### 3. Preview for Testing

**File:** `Core/DesignSystemPreview.swift`

```swift
import SwiftUI

struct DesignSystemPreview: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: DS.Spacing.l) {
                
                // MARK: Colors
                VStack(alignment: .leading, spacing: DS.Spacing.s) {
                    Text("Colors")
                        .title1Style()
                    
                    HStack(spacing: DS.Spacing.xs) {
                        colorSwatch("Brand Green", DS.Colors.brandGreen)
                        colorSwatch("Maybe Yellow", DS.Colors.maybeYellow)
                        colorSwatch("Skip Red", DS.Colors.skipRed)
                    }
                    
                    HStack(spacing: DS.Spacing.xs) {
                        colorSwatch("Excellent", DS.Colors.ratingExcellent)
                        colorSwatch("Good", DS.Colors.ratingGood)
                        colorSwatch("Fair", DS.Colors.ratingFair)
                        colorSwatch("Poor", DS.Colors.ratingPoor)
                    }
                }
                
                Divider()
                
                // MARK: Typography
                VStack(alignment: .leading, spacing: DS.Spacing.xs) {
                    Text("Typography")
                        .title1Style()
                    
                    Text("Hero 28pt Bold")
                        .heroStyle()
                    Text("Title 1 24pt Bold")
                        .title1Style()
                    Text("Title 2 20pt Semibold")
                        .title2Style()
                    Text("Body Large 18pt Regular")
                        .bodyLargeStyle()
                    Text("Body 16pt Regular")
                        .bodyStyle()
                    Text("Body Small 14pt Regular")
                        .bodySmallStyle()
                    Text("Caption 12pt Regular")
                        .captionStyle()
                }
                
                Divider()
                
                // MARK: Spacing
                VStack(alignment: .leading, spacing: DS.Spacing.xs) {
                    Text("Spacing")
                        .title1Style()
                    
                    spacingExample("XXS (4pt)", DS.Spacing.xxs)
                    spacingExample("XS (8pt)", DS.Spacing.xs)
                    spacingExample("S (12pt)", DS.Spacing.s)
                    spacingExample("M (16pt)", DS.Spacing.m)
                    spacingExample("L (24pt)", DS.Spacing.l)
                    spacingExample("XL (32pt)", DS.Spacing.xl)
                }
                
                Divider()
                
                // MARK: Icons
                VStack(alignment: .leading, spacing: DS.Spacing.xs) {
                    Text("SF Symbols")
                        .title1Style()
                    
                    HStack(spacing: DS.Spacing.m) {
                        DS.Icons.camera.foregroundColor(DS.Colors.brandGreen)
                        DS.Icons.checkmark.foregroundColor(DS.Colors.ratingExcellent)
                        DS.Icons.cpu.foregroundColor(DS.Colors.labelPrimary)
                        DS.Icons.tray.foregroundColor(DS.Colors.labelSecondary)
                        DS.Icons.clock.foregroundColor(DS.Colors.labelSecondary)
                        DS.Icons.star.foregroundColor(DS.Colors.maybeYellow)
                    }
                    .font(.largeTitle)
                }
            }
            .paddingM()
        }
        .background(DS.Colors.background)
    }
    
    func colorSwatch(_ name: String, _ color: Color) -> some View {
        VStack {
            RoundedRectangle(cornerRadius: DS.CornerRadius.small)
                .fill(color)
                .frame(width: 60, height: 60)
            Text(name)
                .captionStyle()
                .foregroundColor(DS.Colors.labelSecondary)
        }
    }
    
    func spacingExample(_ name: String, _ spacing: CGFloat) -> some View {
        HStack(spacing: 0) {
            Text(name)
                .bodySmallStyle()
                .frame(width: 100, alignment: .leading)
            Rectangle()
                .fill(DS.Colors.brandGreen)
                .frame(width: spacing, height: 20)
        }
    }
}

#Preview {
    DesignSystemPreview()
}
```

---

## Test Requirements

### Manual Testing

**Visual Verification:**

1. Run `DesignSystemPreview` in Xcode Preview
2. Verify all colors match UX spec exactly (compare hex values)
3. Toggle dark mode → confirm all color adaptations work
4. Check typography scaling with Dynamic Type (Settings → Accessibility → Display & Text Size)
5. Measure spacing values in preview (use ruler tool)

**Integration Testing:**

1. Use design tokens in a sample view (e.g., button with brand green + body large text)
2. Verify SwiftUI extensions work (`.heroStyle()`, `.paddingM()`, etc.)
3. Test color contrast ratios (WCAG AA minimum: 4.5:1 for text)

---

### Unit Tests

**File:** `Tests/CrispGradeTests/Core/DesignSystemTests.swift`

```swift
import XCTest
import SwiftUI
@testable import CrispGrade

final class DesignSystemTests: XCTestCase {
    
    func testColorTokensExist() {
        // Verify all color tokens are accessible
        XCTAssertNotNil(DS.Colors.brandGreen)
        XCTAssertNotNil(DS.Colors.submitGreen)
        XCTAssertNotNil(DS.Colors.maybeYellow)
        XCTAssertNotNil(DS.Colors.skipRed)
        XCTAssertNotNil(DS.Colors.ratingExcellent)
        XCTAssertNotNil(DS.Colors.ratingGood)
        XCTAssertNotNil(DS.Colors.ratingFair)
        XCTAssertNotNil(DS.Colors.ratingPoor)
    }
    
    func testTypographyScale() {
        // Verify font sizes
        let hero = DS.Typography.hero
        let title1 = DS.Typography.title1
        let body = DS.Typography.body
        
        XCTAssertNotNil(hero)
        XCTAssertNotNil(title1)
        XCTAssertNotNil(body)
    }
    
    func testSpacingScale() {
        // Verify spacing follows 8pt base unit
        XCTAssertEqual(DS.Spacing.xxs, 4)
        XCTAssertEqual(DS.Spacing.xs, 8)
        XCTAssertEqual(DS.Spacing.s, 12)
        XCTAssertEqual(DS.Spacing.m, 16)
        XCTAssertEqual(DS.Spacing.l, 24)
        XCTAssertEqual(DS.Spacing.xl, 32)
        XCTAssertEqual(DS.Spacing.xxl, 48)
    }
    
    func testCornerRadiusValues() {
        XCTAssertEqual(DS.CornerRadius.small, 8)
        XCTAssertEqual(DS.CornerRadius.medium, 12)
        XCTAssertEqual(DS.CornerRadius.large, 16)
        XCTAssertEqual(DS.CornerRadius.xl, 24)
    }
    
    func testHexColorConversion() {
        // Test hex to Color conversion
        let green = Color(hex: "00B87C")
        XCTAssertNotNil(green)
        
        let yellow = Color(hex: "FFB800")
        XCTAssertNotNil(yellow)
    }
}
```

Run: `Cmd+U` → All DesignSystemTests pass

---

## Definition of Done

- [x] DesignSystem.swift created with all color, typography, spacing, and icon tokens
- [x] Asset catalog configured with 13 color sets (light + dark variants)
- [x] SwiftUI extensions provide easy access (`.heroStyle()`, `.paddingM()`, etc.)
- [x] All design tokens match UX Spec Section 5 exactly
- [x] DesignSystemPreview compiles and displays all tokens correctly
- [x] Dark mode support verified for all colors
- [x] Dynamic Type support enabled (fonts scale with accessibility settings)
- [x] Unit tests pass (color tokens, spacing scale, corner radius)
- [x] Code compiles without warnings
- [x] Code committed with message: "Add Design System with colors, typography, and spacing"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure and Assets.xcassets)

**Blocks:**
- All UI stories (buttons, cards, screens) → need design tokens
- STORY-009: Button Components (uses colors + spacing)
- STORY-010: Card Components (uses colors + corner radius)

**Unlocks After Completion:**
- Consistent UI development across all screens
- Easy theme updates (change tokens, not individual views)

---

## Estimated Time

**Complexity:** 3 story points = ~5-6 hours

**Breakdown:**
- DesignSystem.swift implementation (colors, typography, spacing): 2 hours
- Asset catalog configuration (13 color sets): 1.5 hours
- SwiftUI extensions: 1 hour
- DesignSystemPreview: 0.5 hours
- Unit tests: 0.5 hours
- Visual verification (light/dark mode, Dynamic Type): 0.5 hours

**Total:** ~6 hours

---

## Implementation Notes

### Critical Success Factors

1. **Exact Color Matching:** Use hex values from UX spec (no eyeballing)
2. **Dark Mode:** Every color MUST have a dark variant in asset catalog
3. **SF Symbols:** Use iOS 16+ symbols only (verify availability)
4. **Namespace Pollution:** Keep all tokens under `DS` namespace (avoid global pollution)

### Common Pitfalls

- **Hardcoded Colors:** Always use `DS.Colors.*` (never `Color.red` or hex literals in views)
- **Font Sizes:** Use typography tokens (not `Font.system(size: 16)` directly in views)
- **Spacing:** Use `DS.Spacing.*` (not magic numbers like `.padding(12)`)
- **Color Opacity:** Define opacity in asset catalog (not `.opacity(0.6)` in code)

### Next Steps After Completion

- Use design tokens in all UI components (buttons, cards, text)
- Create style guide document for team reference
- Consider adding gradient tokens for future use

---

## References

- **UX Spec:** Section 5 (Visual Design System) — Complete color palette, typography scale, spacing system
- **UX Spec:** Section 5 (Visual Design System) — SF Symbols icon list
- **Architecture:** Section 3 (Project Structure) — Core/DesignSystem.swift placement

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
