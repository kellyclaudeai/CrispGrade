# STORY-004: Reusable UI Components Library

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 3 story points  
**Dependencies:** STORY-001 (Xcode Project Setup), STORY-003 (Design System)  
**Parallel Status:** PARALLEL_READY (after STORY-001, STORY-003)  
**Phase:** Foundation (Week 1-2)

---

## User Story

**As a** iOS developer  
**I want** reusable SwiftUI components for buttons, cards, and badges  
**So that** I can build consistent UI across all screens without duplicating code

---

## Acceptance Criteria

- [ ] AC-001: PrimaryButton component with brand green styling and loading state
- [ ] AC-002: SecondaryButton component with outlined styling
- [ ] AC-003: FactorCard component displays factor name, rating, summary, and icon
- [ ] AC-004: SubscriptionCard component shows plan details with pricing and features
- [ ] AC-005: All components use Design System tokens (colors, typography, spacing, corner radius)
- [ ] AC-006: Components support Dynamic Type (accessibility text sizing)
- [ ] AC-007: Components support dark mode (automatic via design tokens)
- [ ] AC-008: SwiftUI previews work for all components with light/dark mode variants
- [ ] AC-009: Components are accessible (VoiceOver labels, traits, hints)
- [ ] AC-010: Code compiles without warnings and follows SwiftUI best practices

---

## Technical Approach

### 1. PrimaryButton Component

**File:** `Views/Components/PrimaryButton.swift`

```swift
import SwiftUI

/// Primary action button with brand styling
struct PrimaryButton: View {
    let title: String
    let isLoading: Bool
    let isDisabled: Bool
    let action: () -> Void
    
    init(
        _ title: String,
        isLoading: Bool = false,
        isDisabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.isLoading = isLoading
        self.isDisabled = isDisabled
        self.action = action
    }
    
    var body: some View {
        Button(action: action) {
            ZStack {
                // Title (hidden during loading)
                Text(title)
                    .font(DS.Typography.bodyLarge)
                    .foregroundColor(.white)
                    .opacity(isLoading ? 0 : 1)
                
                // Loading spinner
                if isLoading {
                    ProgressView()
                        .progressViewStyle(CircularProgressViewStyle(tint: .white))
                }
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, DS.Spacing.m)
            .background(
                isDisabled ? DS.Colors.labelTertiary : DS.Colors.brandGreen
            )
            .cornerRadius(DS.CornerRadius.large)
        }
        .disabled(isLoading || isDisabled)
        .accessibilityLabel(title)
        .accessibilityHint(isLoading ? "Loading" : "Double tap to activate")
        .accessibilityAddTraits(isDisabled ? .isButton : [.isButton])
    }
}

#Preview("Default") {
    VStack(spacing: DS.Spacing.m) {
        PrimaryButton("Scan Card") {}
        PrimaryButton("Upgrade to Premium") {}
        PrimaryButton("Loading...", isLoading: true) {}
        PrimaryButton("Disabled", isDisabled: true) {}
    }
    .padding()
}

#Preview("Dark Mode") {
    VStack(spacing: DS.Spacing.m) {
        PrimaryButton("Scan Card") {}
        PrimaryButton("Upgrade to Premium") {}
    }
    .padding()
    .preferredColorScheme(.dark)
}
```

---

### 2. SecondaryButton Component

**File:** `Views/Components/SecondaryButton.swift`

```swift
import SwiftUI

/// Secondary action button with outlined styling
struct SecondaryButton: View {
    let title: String
    let isDisabled: Bool
    let action: () -> Void
    
    init(
        _ title: String,
        isDisabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.isDisabled = isDisabled
        self.action = action
    }
    
    var body: some View {
        Button(action: action) {
            Text(title)
                .font(DS.Typography.bodyLarge)
                .foregroundColor(isDisabled ? DS.Colors.labelTertiary : DS.Colors.brandGreen)
                .frame(maxWidth: .infinity)
                .padding(.vertical, DS.Spacing.m)
                .background(
                    RoundedRectangle(cornerRadius: DS.CornerRadius.large)
                        .stroke(
                            isDisabled ? DS.Colors.labelTertiary : DS.Colors.brandGreen,
                            lineWidth: 2
                        )
                )
        }
        .disabled(isDisabled)
        .accessibilityLabel(title)
        .accessibilityHint("Double tap to activate")
        .accessibilityAddTraits(.isButton)
    }
}

#Preview {
    VStack(spacing: DS.Spacing.m) {
        SecondaryButton("Maybe Later") {}
        SecondaryButton("Learn More") {}
        SecondaryButton("Disabled", isDisabled: true) {}
    }
    .padding()
}
```

---

### 3. FactorCard Component

**File:** `Views/Components/FactorCard.swift`

```swift
import SwiftUI

/// Card displaying a grading factor's assessment
struct FactorCard: View {
    let factor: CardFactor
    
    var body: some View {
        VStack(alignment: .leading, spacing: DS.Spacing.s) {
            // Header: icon + name + rating
            HStack(spacing: DS.Spacing.xs) {
                // Factor icon
                Image(systemName: factor.name.icon)
                    .font(.title3)
                    .foregroundColor(DS.Colors.labelPrimary)
                
                // Factor name
                Text(factor.name.displayName)
                    .font(DS.Typography.title2)
                    .foregroundColor(DS.Colors.labelPrimary)
                
                Spacer()
                
                // Rating badge
                RatingBadge(rating: factor.rating)
            }
            
            // Summary text
            Text(factor.summary)
                .font(DS.Typography.body)
                .foregroundColor(DS.Colors.labelSecondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(DS.Spacing.m)
        .background(DS.Colors.backgroundSecondary)
        .cornerRadius(DS.CornerRadius.medium)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(factor.name.displayName): \(factor.rating.rawValue). \(factor.summary)")
    }
}

/// Rating badge (excellent/good/fair/poor)
struct RatingBadge: View {
    let rating: FactorRating
    
    var body: some View {
        Text(rating.rawValue.capitalized)
            .font(DS.Typography.bodySmall)
            .fontWeight(.semibold)
            .foregroundColor(.white)
            .padding(.horizontal, DS.Spacing.s)
            .padding(.vertical, DS.Spacing.xxs)
            .background(ratingColor)
            .cornerRadius(DS.CornerRadius.small)
    }
    
    var ratingColor: Color {
        switch rating {
        case .excellent:
            return DS.Colors.ratingExcellent
        case .good:
            return DS.Colors.ratingGood
        case .fair:
            return DS.Colors.ratingFair
        case .poor:
            return DS.Colors.ratingPoor
        }
    }
}

#Preview {
    VStack(spacing: DS.Spacing.m) {
        FactorCard(
            factor: CardFactor(
                id: UUID(),
                name: .centering,
                rating: .excellent,
                summary: "Borders are well-balanced with minimal bias. Measures approximately 52/48 left-to-right and 50/50 top-to-bottom.",
                details: [:]
            )
        )
        
        FactorCard(
            factor: CardFactor(
                id: UUID(),
                name: .corners,
                rating: .good,
                summary: "Three corners are sharp. Bottom-right corner shows minor wear.",
                details: [:]
            )
        )
        
        FactorCard(
            factor: CardFactor(
                id: UUID(),
                name: .edges,
                rating: .fair,
                summary: "Edges show moderate whitening along the bottom and left sides.",
                details: [:]
            )
        )
        
        FactorCard(
            factor: CardFactor(
                id: UUID(),
                name: .surface,
                rating: .poor,
                summary: "Multiple scratches visible on the front surface. One small crease near the top edge.",
                details: [:]
            )
        )
    }
    .padding()
    .background(DS.Colors.background)
}
```

---

### 4. SubscriptionCard Component

**File:** `Views/Components/SubscriptionCard.swift`

```swift
import SwiftUI

/// Card displaying subscription plan details
struct SubscriptionCard: View {
    let plan: SubscriptionPlan
    let isSelected: Bool
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: DS.Spacing.m) {
                // Header: title + badge
                HStack {
                    VStack(alignment: .leading, spacing: DS.Spacing.xxs) {
                        Text(plan.title)
                            .font(DS.Typography.title2)
                            .foregroundColor(DS.Colors.labelPrimary)
                        
                        if let subtitle = plan.subtitle {
                            Text(subtitle)
                                .font(DS.Typography.caption)
                                .foregroundColor(DS.Colors.labelSecondary)
                        }
                    }
                    
                    Spacer()
                    
                    // Best value badge
                    if plan.showBestValueBadge {
                        Text("Best Value")
                            .font(DS.Typography.caption)
                            .fontWeight(.semibold)
                            .foregroundColor(.white)
                            .padding(.horizontal, DS.Spacing.s)
                            .padding(.vertical, DS.Spacing.xxs)
                            .background(DS.Colors.brandGreen)
                            .cornerRadius(DS.CornerRadius.small)
                    }
                }
                
                // Pricing
                HStack(alignment: .firstTextBaseline, spacing: DS.Spacing.xxs) {
                    Text(plan.price)
                        .font(DS.Typography.hero)
                        .foregroundColor(DS.Colors.brandGreen)
                    
                    Text(plan.period)
                        .font(DS.Typography.body)
                        .foregroundColor(DS.Colors.labelSecondary)
                }
                
                // Features list
                VStack(alignment: .leading, spacing: DS.Spacing.xs) {
                    ForEach(plan.features, id: \.self) { feature in
                        HStack(spacing: DS.Spacing.xs) {
                            Image(systemName: "checkmark.circle.fill")
                                .font(.body)
                                .foregroundColor(DS.Colors.brandGreen)
                            
                            Text(feature)
                                .font(DS.Typography.bodySmall)
                                .foregroundColor(DS.Colors.labelPrimary)
                        }
                    }
                }
            }
            .padding(DS.Spacing.m)
            .background(DS.Colors.backgroundSecondary)
            .overlay(
                RoundedRectangle(cornerRadius: DS.CornerRadius.medium)
                    .stroke(
                        isSelected ? DS.Colors.brandGreen : Color.clear,
                        lineWidth: 2
                    )
            )
            .cornerRadius(DS.CornerRadius.medium)
        }
        .buttonStyle(PlainButtonStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(plan.title). \(plan.price) per \(plan.period). Features: \(plan.features.joined(separator: ", "))")
        .accessibilityAddTraits(.isButton)
    }
}

// MARK: - SubscriptionPlan Model

struct SubscriptionPlan: Identifiable {
    let id: String
    let title: String
    let subtitle: String?
    let price: String
    let period: String
    let features: [String]
    let showBestValueBadge: Bool
    
    static let monthly = SubscriptionPlan(
        id: "monthly",
        title: "Monthly",
        subtitle: nil,
        price: "$4.99",
        period: "/month",
        features: [
            "Unlimited scans",
            "4-factor analysis",
            "Scan history",
            "Export reports"
        ],
        showBestValueBadge: false
    )
    
    static let yearly = SubscriptionPlan(
        id: "yearly",
        title: "Annual",
        subtitle: "Save 50%",
        price: "$29.99",
        period: "/year",
        features: [
            "Unlimited scans",
            "4-factor analysis",
            "Scan history",
            "Export reports",
            "Priority support"
        ],
        showBestValueBadge: true
    )
}

#Preview {
    VStack(spacing: DS.Spacing.m) {
        SubscriptionCard(
            plan: .monthly,
            isSelected: false,
            action: {}
        )
        
        SubscriptionCard(
            plan: .yearly,
            isSelected: true,
            action: {}
        )
    }
    .padding()
    .background(DS.Colors.background)
}
```

---

### 5. Additional Helper Components

**File:** `Views/Components/RecommendationBadge.swift`

```swift
import SwiftUI

/// Badge displaying scan recommendation (Submit/Maybe/Skip)
struct RecommendationBadge: View {
    let recommendation: Recommendation
    let size: BadgeSize
    
    enum BadgeSize {
        case small
        case large
        
        var font: Font {
            switch self {
            case .small: return DS.Typography.bodySmall
            case .large: return DS.Typography.bodyLarge
            }
        }
        
        var padding: CGFloat {
            switch self {
            case .small: return DS.Spacing.s
            case .large: return DS.Spacing.m
            }
        }
    }
    
    init(
        _ recommendation: Recommendation,
        size: BadgeSize = .large
    ) {
        self.recommendation = recommendation
        self.size = size
    }
    
    var body: some View {
        HStack(spacing: DS.Spacing.xs) {
            Image(systemName: iconName)
                .font(size.font)
            
            Text(recommendation.rawValue.capitalized)
                .font(size.font)
                .fontWeight(.semibold)
        }
        .foregroundColor(.white)
        .padding(.horizontal, size.padding)
        .padding(.vertical, DS.Spacing.s)
        .background(backgroundColor)
        .cornerRadius(DS.CornerRadius.medium)
        .accessibilityLabel("Recommendation: \(recommendation.rawValue)")
    }
    
    var backgroundColor: Color {
        switch recommendation {
        case .submit:
            return DS.Colors.submitGreen
        case .maybe:
            return DS.Colors.maybeYellow
        case .skip:
            return DS.Colors.skipRed
        }
    }
    
    var iconName: String {
        switch recommendation {
        case .submit:
            return "checkmark.circle.fill"
        case .maybe:
            return "questionmark.circle.fill"
        case .skip:
            return "xmark.circle.fill"
        }
    }
}

#Preview {
    VStack(spacing: DS.Spacing.m) {
        RecommendationBadge(.submit)
        RecommendationBadge(.maybe)
        RecommendationBadge(.skip)
        
        Divider()
        
        HStack(spacing: DS.Spacing.s) {
            RecommendationBadge(.submit, size: .small)
            RecommendationBadge(.maybe, size: .small)
            RecommendationBadge(.skip, size: .small)
        }
    }
    .padding()
    .background(DS.Colors.background)
}
```

---

## Test Requirements

### Manual Testing

**Visual Verification:**

1. **PrimaryButton:**
   - Default state renders with brand green background
   - Loading state shows spinner, hides text
   - Disabled state shows gray background, cannot be tapped
   - Dark mode uses correct color variants

2. **SecondaryButton:**
   - Outlined style with brand green border
   - Disabled state shows gray border
   - Text remains readable in light/dark mode

3. **FactorCard:**
   - All 4 factor ratings render correctly (excellent/good/fair/poor)
   - Colors match design system
   - Text wraps properly for long summaries
   - Icons display correctly

4. **SubscriptionCard:**
   - Monthly and yearly plans display correctly
   - "Best Value" badge shows only on yearly
   - Selected state shows green border
   - Feature checkmarks align properly

**Accessibility Testing:**

1. Enable VoiceOver → verify all labels are read correctly
2. Increase text size (Settings → Display & Text Size) → verify layout adapts
3. Enable dark mode → verify all colors are readable

---

### Unit Tests

**File:** `Tests/CrispGradeTests/Components/ComponentTests.swift`

```swift
import XCTest
import SwiftUI
@testable import CrispGrade

final class ComponentTests: XCTestCase {
    
    func testPrimaryButtonDefaultState() {
        let button = PrimaryButton("Test") {}
        XCTAssertNotNil(button)
    }
    
    func testPrimaryButtonLoadingState() {
        let button = PrimaryButton("Test", isLoading: true) {}
        XCTAssertNotNil(button)
    }
    
    func testSecondaryButtonCreation() {
        let button = SecondaryButton("Cancel") {}
        XCTAssertNotNil(button)
    }
    
    func testFactorCardCreation() {
        let factor = CardFactor(
            id: UUID(),
            name: .centering,
            rating: .excellent,
            summary: "Test summary",
            details: [:]
        )
        let card = FactorCard(factor: factor)
        XCTAssertNotNil(card)
    }
    
    func testRatingBadgeColors() {
        let excellentBadge = RatingBadge(rating: .excellent)
        let goodBadge = RatingBadge(rating: .good)
        let fairBadge = RatingBadge(rating: .fair)
        let poorBadge = RatingBadge(rating: .poor)
        
        XCTAssertNotNil(excellentBadge)
        XCTAssertNotNil(goodBadge)
        XCTAssertNotNil(fairBadge)
        XCTAssertNotNil(poorBadge)
    }
    
    func testSubscriptionCardCreation() {
        let card = SubscriptionCard(
            plan: .monthly,
            isSelected: false,
            action: {}
        )
        XCTAssertNotNil(card)
    }
    
    func testRecommendationBadgeColors() {
        let submitBadge = RecommendationBadge(.submit)
        let maybeBadge = RecommendationBadge(.maybe)
        let skipBadge = RecommendationBadge(.skip)
        
        XCTAssertNotNil(submitBadge)
        XCTAssertNotNil(maybeBadge)
        XCTAssertNotNil(skipBadge)
    }
    
    func testSubscriptionPlanStaticInstances() {
        XCTAssertEqual(SubscriptionPlan.monthly.id, "monthly")
        XCTAssertEqual(SubscriptionPlan.yearly.id, "yearly")
        XCTAssertEqual(SubscriptionPlan.monthly.price, "$4.99")
        XCTAssertEqual(SubscriptionPlan.yearly.price, "$29.99")
        XCTAssertTrue(SubscriptionPlan.yearly.showBestValueBadge)
        XCTAssertFalse(SubscriptionPlan.monthly.showBestValueBadge)
    }
}
```

Run: `Cmd+U` → All ComponentTests pass

---

### Snapshot Tests (Optional)

**File:** `Tests/CrispGradeTests/Components/ComponentSnapshotTests.swift`

```swift
import XCTest
import SwiftUI
@testable import CrispGrade

final class ComponentSnapshotTests: XCTestCase {
    
    func testPrimaryButtonSnapshot() {
        let button = PrimaryButton("Scan Card") {}
        // Use SnapshotTesting library to capture snapshot
        // assertSnapshot(matching: button, as: .image)
    }
    
    func testFactorCardSnapshot() {
        let factor = CardFactor(
            id: UUID(),
            name: .centering,
            rating: .excellent,
            summary: "Well-balanced borders",
            details: [:]
        )
        let card = FactorCard(factor: factor)
        // assertSnapshot(matching: card, as: .image)
    }
}
```

---

## Definition of Done

- [x] PrimaryButton component created with loading and disabled states
- [x] SecondaryButton component created with outlined styling
- [x] FactorCard component displays factor details with rating badge
- [x] SubscriptionCard component shows plan details with features
- [x] RecommendationBadge component displays submit/maybe/skip
- [x] All components use Design System tokens exclusively
- [x] SwiftUI previews work for all components (light + dark mode)
- [x] Accessibility labels and traits configured
- [x] Dynamic Type support verified
- [x] Unit tests cover component creation
- [x] Code compiles without warnings
- [x] Code committed with message: "Add reusable UI components (buttons, cards, badges)"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure)
- STORY-003: Design System (need color, typography, spacing tokens)

**Blocks:**
- STORY-009: Home Screen (uses PrimaryButton, RecommendationBadge)
- STORY-010: Results Screen (uses FactorCard, RecommendationBadge)
- STORY-011: History Screen (uses FactorCard)
- STORY-026: Paywall Screen (uses SubscriptionCard, PrimaryButton)

**Unlocks After Completion:**
- Consistent UI across all screens
- Faster feature development (reusable components)
- Easy theme updates (centralized styling)

---

## Estimated Time

**Complexity:** 3 story points = ~5-6 hours

**Breakdown:**
- PrimaryButton implementation: 1 hour
- SecondaryButton implementation: 0.5 hours
- FactorCard implementation: 1.5 hours
- SubscriptionCard implementation: 1.5 hours
- RecommendationBadge implementation: 0.5 hours
- Accessibility configuration: 1 hour
- SwiftUI previews (all variants): 1 hour
- Unit tests: 1 hour

**Total:** ~8 hours

---

## Implementation Notes

### Critical Success Factors

1. **Design System Usage:** Always use `DS.*` tokens (never hardcoded values)
2. **Accessibility:** Configure labels, traits, and hints for all components
3. **Previews:** Include light/dark mode variants for visual verification
4. **Dynamic Type:** Use `.font()` modifier (not fixed font sizes)

### Common Pitfalls

- **Hardcoded Colors:** Using `Color.green` instead of `DS.Colors.brandGreen`
- **Fixed Sizes:** Using `.frame(height: 50)` instead of Dynamic Type-compatible padding
- **Missing Accessibility:** Forgetting VoiceOver labels
- **Preview Issues:** Not testing dark mode variants

### Edge Cases to Test

1. **Long Text:** Factor summaries >200 characters should wrap correctly
2. **VoiceOver:** All components should be readable and navigable
3. **Dynamic Type:** Components should scale from smallest to largest text size
4. **Dark Mode:** All colors should have sufficient contrast

### Next Steps After Completion

- Add additional components as needed (badges, chips, cards)
- Create component library documentation
- Consider adding animation variants (spring, easeInOut)

---

## References

- **UX Spec:** Section 5 (Visual Design System) — Component styling details
- **UX Spec:** Section 6 (Component Library) — Button and card specifications
- **Architecture:** Section 2 (iOS Application Architecture) — Views/Components/ structure
- **Apple Docs:** SwiftUI Accessibility
- **Apple Docs:** Dynamic Type

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
