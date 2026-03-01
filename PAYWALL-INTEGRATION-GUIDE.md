# PaywallView Integration Guide

Quick reference for integrating the PaywallView into the CrispGrade app.

---

## 1. Add Files to Xcode (Required First Step)

**Files to Add:**
- `CrispGrade/ViewModels/PaywallViewModel.swift`
- `CrispGrade/Views/Subscription/PaywallView.swift`

**Steps:**
1. Open `CrispGrade.xcodeproj` in Xcode
2. Drag files from Finder into their respective folders in Project Navigator
3. Ensure "CrispGrade" target is checked
4. Ensure "Copy items if needed" is UNCHECKED
5. Build to verify: `⌘ + B`

---

## 2. Usage Examples

### Basic Paywall Display

```swift
import SwiftUI

struct ScanView: View {
    @State private var showPaywall = false
    
    var body: some View {
        Button("Scan Card") {
            // Check if user has scans remaining
            if scanLimitReached {
                showPaywall = true
            } else {
                performScan()
            }
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(trigger: .scanLimit)
        }
    }
}
```

### Paywall in Settings

```swift
struct SettingsView: View {
    @State private var showPaywall = false
    
    var body: some View {
        List {
            Section {
                Button("Upgrade to Premium") {
                    showPaywall = true
                }
            }
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(trigger: .settings)
        }
    }
}
```

### Feature-Gated Paywall

```swift
struct ExportButton: View {
    @State private var showPaywall = false
    let isPremium: Bool
    
    var body: some View {
        Button("Export Report") {
            if isPremium {
                exportReport()
            } else {
                showPaywall = true
            }
        }
        .sheet(isPresented: $showPaywall) {
            PaywallView(trigger: .exportReport)
        }
    }
}
```

---

## 3. Paywall Triggers

| Trigger | Use Case | Message |
|---------|----------|---------|
| `.scanLimit` | Daily scan limit reached | "You've used your 3 free scans today..." |
| `.batchMode` | Attempting batch scan | "Batch mode is a premium feature..." |
| `.exportReport` | Attempting report export | "Export reports is a premium feature..." |
| `.settings` | Manual upgrade from settings | Generic upgrade message |

---

## 4. Integration Points

### Where to Add Paywall Triggers:

1. **ScanView** - Show when daily limit (3 scans) reached
2. **BatchScanButton** - Show when non-premium user taps batch mode
3. **ExportButton** - Show when non-premium user tries to export
4. **SettingsView** - Show in subscription/premium section

---

## 5. Checking Premium Status

```swift
import SwiftUI

@MainActor
class SomeViewModel: ObservableObject {
    private let subscriptionService = SubscriptionService()
    
    var isPremiumUser: Bool {
        subscriptionService.isPremiumUser()
    }
    
    func checkFeatureAccess() -> Bool {
        return isPremiumUser
    }
}
```

---

## 6. Handling Successful Purchases

The PaywallView automatically dismisses after successful purchase or restore. No additional handling needed in parent views:

```swift
// ✅ This is all you need
.sheet(isPresented: $showPaywall) {
    PaywallView(trigger: .scanLimit)
}

// PaywallView handles:
// - Purchase flow
// - Success detection
// - Auto-dismissal
// - Error messages
```

---

## 7. Testing

### Simulator Testing (StoreKit Configuration)

1. Create StoreKit Configuration file (if not exists):
   - File → New → File → StoreKit Configuration File
   - Add products:
     - `com.crispgrade.monthly` - $4.99/month
     - `com.crispgrade.annual` - $29.99/year

2. Set StoreKit file in scheme:
   - Product → Scheme → Edit Scheme
   - Run → Options → StoreKit Configuration
   - Select your .storekit file

3. Test purchase flow:
   - Launch app
   - Trigger paywall
   - Select plan
   - Tap "Start Premium"
   - Approve in StoreKit dialog

### Sandbox Testing (Real Device)

1. Create sandbox tester in App Store Connect
2. Sign out of App Store on device
3. Build and run from Xcode
4. When prompted, sign in with sandbox account
5. Test purchase flow

---

## 8. Customization

### Changing Product IDs

If your product IDs differ:

```swift
// In PaywallViewModel.swift, update:
extension Product {
    var isAnnual: Bool {
        id == "com.yourapp.annual"  // Change this
    }
}
```

### Customizing Pricing Display

Monthly equivalent is calculated in `Product.monthlyEquivalent`:

```swift
// In PaywallViewModel.swift
var monthlyEquivalent: String? {
    guard isAnnual else { return nil }
    // Calculation: annual price ÷ 12
    // Update if needed
}
```

### Customizing Features List

In `PaywallView.swift`, update `featuresSection`:

```swift
private var featuresSection: some View {
    VStack(alignment: .leading, spacing: DS.Spacing.s) {
        FeatureRow(icon: "checkmark.circle.fill", text: "Your custom feature 1")
        FeatureRow(icon: "checkmark.circle.fill", text: "Your custom feature 2")
        // Add more features
    }
}
```

---

## 9. Analytics Integration (Future)

Add analytics tracking for conversion funnel:

```swift
// When paywall appears
Analytics.track("paywall_shown", properties: [
    "trigger": trigger.rawValue
])

// When user selects plan
Analytics.track("plan_selected", properties: [
    "plan": product.id,
    "price": product.displayPrice
])

// When purchase succeeds
Analytics.track("purchase_completed", properties: [
    "plan": product.id,
    "revenue": product.price
])
```

---

## 10. Troubleshooting

### Paywall doesn't appear
- Check `showPaywall` state is set to `true`
- Verify `.sheet(isPresented:)` is attached to view
- Check view hierarchy (sheet must be on active view)

### Products don't load
- Verify product IDs match App Store Connect
- Check StoreKit configuration file (simulator)
- Ensure network connection (device)
- Check SubscriptionService initialization

### Purchase fails
- Check StoreKit configuration in simulator
- Verify sandbox account signed in (device)
- Check SubscriptionService error logs
- Verify App Store Connect product setup

### Build errors
- Ensure files are added to Xcode project
- Verify "CrispGrade" target is checked
- Clean build folder: `⌘ + Shift + K`
- Rebuild: `⌘ + B`

---

## 11. Files Reference

| File | Lines | Purpose |
|------|-------|---------|
| `PaywallViewModel.swift` | 152 | Business logic, purchase handling |
| `PaywallView.swift` | 335 | UI, plan cards, features |

**Total:** 487 lines

---

## Questions?

Refer to:
- **Implementation Details:** `STORY-026-IMPLEMENTATION.md`
- **Story Specification:** `implementation-artifacts/stories/STORY-026-paywallview.md`
- **SubscriptionService:** `CrispGrade/Services/SubscriptionService.swift`

---

**Last Updated:** 2026-02-28
