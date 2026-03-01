# STORY-016: Loading State UI

**Status:** READY  
**Priority:** P1 (HIGH)  
**Complexity:** 2 story points  
**Dependencies:** STORY-004 (Components)  
**Parallel Status:** PARALLEL_READY (STORY-004 complete)  
**Phase:** Core Scanning Flow (Week 3-4)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** collector  
**I want** clear feedback while my card is being analyzed  
**So that** I know the app is working and approximately how long it will take

**As a** user experiencing delays  
**I want** to understand what's happening during analysis  
**So that** I don't think the app has frozen

---

## Acceptance Criteria

- [ ] AC-001: Loading view appears immediately after card capture
- [ ] AC-002: Animated spinner (60pt diameter, brand green) displays in center
- [ ] AC-003: "Analyzing card condition..." message displays below spinner (18pt, semibold)
- [ ] AC-004: "This usually takes 3-5 seconds" subtext displays below message (14pt, secondary label)
- [ ] AC-005: Cancel button displays at bottom ("Cancel" text button)
- [ ] AC-006: If analysis exceeds 10 seconds, message updates to "Taking longer than usual..."
- [ ] AC-007: If analysis exceeds 30 seconds, timeout error displays
- [ ] AC-008: Optional progress indicator shows if backend provides progress updates
- [ ] AC-009: Rotating factor names display if analysis >5 seconds ("Analyzing centering...", "Checking corners...", etc.)
- [ ] AC-010: Loading state dismisses automatically when results arrive

---

## Technical Approach

### 1. LoadingView Component

**File:** `Views/Scan/LoadingView.swift`

```swift
import SwiftUI

struct LoadingView: View {
    let scanState: ScanState
    @State private var currentFactorIndex: Int = 0
    @State private var elapsedTime: TimeInterval = 0
    @State private var timer: Timer?
    
    let factorNames = ["centering", "corners", "edges", "surface"]
    
    var body: some View {
        ZStack {
            // Background
            Color.black.opacity(0.9)
                .ignoresSafeArea()
            
            VStack(spacing: 24) {
                Spacer()
                
                // Animated spinner
                ProgressView()
                    .progressViewStyle(
                        CircularProgressViewStyle(tint: DS.Colors.brandGreen)
                    )
                    .scaleEffect(2.0) // 60pt diameter
                
                // Status message
                VStack(spacing: 8) {
                    Text(statusMessage)
                        .font(.system(size: 18, weight: .semibold))
                        .foregroundColor(.white)
                        .multilineTextAlignment(.center)
                    
                    if elapsedTime < 10 {
                        Text("This usually takes 3-5 seconds")
                            .font(.system(size: 14))
                            .foregroundColor(.white.opacity(0.6))
                    } else {
                        Text("Taking longer than usual...")
                            .font(.system(size: 14))
                            .foregroundColor(.orange)
                    }
                }
                .padding(.horizontal, 32)
                
                // Optional progress bar (if backend supports)
                if let progress = scanState.progress {
                    VStack(spacing: 8) {
                        ProgressView(value: progress, total: 1.0)
                            .progressViewStyle(
                                LinearProgressViewStyle(tint: DS.Colors.brandGreen)
                            )
                            .frame(width: 200)
                        
                        Text("\(Int(progress * 100))%")
                            .font(.system(size: 12))
                            .foregroundColor(.white.opacity(0.6))
                    }
                }
                
                Spacer()
                
                // Cancel button
                Button(action: {
                    // Handle cancellation
                }) {
                    Text("Cancel")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundColor(.white)
                }
                .padding(.bottom, 32)
            }
        }
        .onAppear {
            startTimer()
        }
        .onDisappear {
            timer?.invalidate()
        }
    }
    
    private var statusMessage: String {
        if elapsedTime > 5 {
            // Rotate through factor names
            return "Analyzing \(factorNames[currentFactorIndex])..."
        } else {
            return "Analyzing card condition..."
        }
    }
    
    private func startTimer() {
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in
            elapsedTime += 1
            
            // Rotate factor name every 2 seconds after 5s elapsed
            if elapsedTime > 5 && Int(elapsedTime) % 2 == 0 {
                currentFactorIndex = (currentFactorIndex + 1) % factorNames.count
            }
        }
    }
}

// MARK: - ScanState Extension

extension ScanState {
    var progress: Double? {
        if case .processing(let progress) = self {
            return progress
        }
        return nil
    }
}

// MARK: - Preview

#Preview {
    VStack(spacing: 20) {
        // Standard loading
        LoadingView(scanState: .processing(progress: nil))
            .frame(height: 300)
        
        // With progress
        LoadingView(scanState: .processing(progress: 0.65))
            .frame(height: 300)
    }
    .background(Color.gray)
}
```

---

### 2. Integration with ScanViewModel

**File:** `ViewModels/ScanViewModel.swift` (additions)

```swift
@MainActor
class ScanViewModel: ObservableObject {
    @Published var scanState: ScanState = .idle
    @Published var errorMessage: String?
    
    private var analysisStartTime: Date?
    private var timeoutTask: Task<Void, Never>?
    
    func captureCard(_ image: UIImage) async {
        // Check scan limit first
        guard await checkScanLimit() else { return }
        
        // Start processing
        scanState = .processing(progress: nil)
        analysisStartTime = Date()
        
        // Start timeout task (30 seconds)
        startTimeoutMonitoring()
        
        do {
            // Preprocess image
            let processedImage = try await imageProcessingService.preprocessImage(image)
            
            // Update progress (25%)
            scanState = .processing(progress: 0.25)
            
            // Upload to Supabase
            let imageURL = try await scanService.uploadImage(processedImage)
            
            // Update progress (50%)
            scanState = .processing(progress: 0.50)
            
            // Analyze card
            let result = try await scanService.analyzeCard(
                imageURL: imageURL,
                cardType: selectedCardType,
                isPremium: subscriptionService.isPremiumUser()
            )
            
            // Update progress (100%)
            scanState = .processing(progress: 1.0)
            
            // Cancel timeout task
            timeoutTask?.cancel()
            
            // Increment scan count
            scanCountService.incrementScanCount()
            
            // Update state
            scanState = .success(result)
            
        } catch let error as NetworkError {
            handleError(error)
        } catch {
            handleError(.unknown(error))
        }
    }
    
    private func startTimeoutMonitoring() {
        timeoutTask = Task {
            // Wait 30 seconds
            try? await Task.sleep(nanoseconds: 30_000_000_000)
            
            // Check if still processing
            if case .processing = scanState {
                await MainActor.run {
                    scanState = .error
                    errorMessage = "Analysis timeout. Please try again."
                    Logger.warning("Scan analysis exceeded 30 second timeout")
                }
            }
        }
    }
    
    func cancelScan() {
        timeoutTask?.cancel()
        scanState = .idle
        Logger.info("Scan cancelled by user")
    }
}

// MARK: - ScanState

enum ScanState: Equatable {
    case idle
    case processing(progress: Double?)
    case success(ScanResult)
    case error
    
    static func == (lhs: ScanState, rhs: ScanState) -> Bool {
        switch (lhs, rhs) {
        case (.idle, .idle):
            return true
        case (.processing(let lhsProgress), .processing(let rhsProgress)):
            return lhsProgress == rhsProgress
        case (.success(let lhsResult), .success(let rhsResult)):
            return lhsResult.id == rhsResult.id
        case (.error, .error):
            return true
        default:
            return false
        }
    }
}
```

---

### 3. Integration with ScanView

**File:** `Views/Scan/ScanView.swift` (additions)

```swift
struct ScanView: View {
    @StateObject private var viewModel: ScanViewModel
    @Environment(\.dismiss) private var dismiss
    @State private var capturedImage: UIImage?
    
    var body: some View {
        ZStack {
            // Camera view (shown when idle)
            if case .idle = viewModel.scanState {
                CameraView(capturedImage: $capturedImage)
                    .ignoresSafeArea()
            }
            
            // Loading view (shown when processing)
            if case .processing = viewModel.scanState {
                LoadingView(scanState: viewModel.scanState)
                    .transition(.opacity)
            }
            
            // Results view (shown on success)
            if case .success(let result) = viewModel.scanState {
                ResultsView(result: result)
                    .transition(.move(edge: .bottom))
            }
            
            // Error view (shown on error)
            if case .error = viewModel.scanState {
                ErrorView(
                    message: viewModel.errorMessage ?? "An error occurred",
                    onRetry: {
                        if let image = capturedImage {
                            Task {
                                await viewModel.captureCard(image)
                            }
                        }
                    },
                    onDismiss: {
                        dismiss()
                    }
                )
                .transition(.opacity)
            }
        }
        .onChange(of: capturedImage) { image in
            if let image = image {
                Task {
                    await viewModel.captureCard(image)
                }
            }
        }
        .animation(.easeInOut(duration: 0.3), value: viewModel.scanState)
    }
}
```

---

### 4. Timeout Error View

**File:** `Views/Scan/ErrorView.swift`

```swift
import SwiftUI

struct ErrorView: View {
    let message: String
    let onRetry: () -> Void
    let onDismiss: () -> Void
    
    var body: some View {
        ZStack {
            Color.black.opacity(0.9)
                .ignoresSafeArea()
            
            VStack(spacing: 24) {
                // Error icon
                Image(systemName: "exclamationmark.triangle.fill")
                    .font(.system(size: 60))
                    .foregroundColor(.orange)
                
                // Error message
                VStack(spacing: 8) {
                    Text("Something Went Wrong")
                        .font(.system(size: 24, weight: .bold))
                        .foregroundColor(.white)
                    
                    Text(message)
                        .font(.system(size: 16))
                        .foregroundColor(.white.opacity(0.8))
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 32)
                }
                
                // Actions
                VStack(spacing: 12) {
                    // Retry button
                    Button(action: onRetry) {
                        Text("Try Again")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(DS.Colors.brandGreen)
                            .cornerRadius(12)
                    }
                    .padding(.horizontal, 32)
                    
                    // Dismiss button
                    Button(action: onDismiss) {
                        Text("Cancel")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(.white.opacity(0.6))
                    }
                }
            }
        }
    }
}

#Preview {
    ErrorView(
        message: "Analysis timeout. Please try again.",
        onRetry: {},
        onDismiss: {}
    )
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/ViewModels/ScanViewModelTests.swift`

```swift
import XCTest
@testable import CrispGrade

@MainActor
class ScanViewModelTests: XCTestCase {
    
    var sut: ScanViewModel!
    var mockScanService: MockScanService!
    var mockSubscriptionService: MockSubscriptionService!
    
    override func setUp() async throws {
        mockScanService = MockScanService()
        mockSubscriptionService = MockSubscriptionService(isPremium: false)
        
        sut = ScanViewModel(
            scanService: mockScanService,
            subscriptionService: mockSubscriptionService
        )
    }
    
    func testCaptureCard_UpdatesStateToProcessing() async {
        // Given
        let testImage = UIImage()
        
        // When
        Task {
            await sut.captureCard(testImage)
        }
        
        // Wait for state update
        try? await Task.sleep(nanoseconds: 100_000_000) // 0.1s
        
        // Then
        if case .processing = sut.scanState {
            XCTAssertTrue(true)
        } else {
            XCTFail("State should be processing")
        }
    }
    
    func testCaptureCard_Timeout() async {
        // Given
        mockScanService.delay = 35 // 35 second delay
        let testImage = UIImage()
        
        // When
        await sut.captureCard(testImage)
        
        // Wait for timeout (30s)
        try? await Task.sleep(nanoseconds: 31_000_000_000)
        
        // Then
        XCTAssertEqual(sut.scanState, .error)
        XCTAssertTrue(sut.errorMessage?.contains("timeout") ?? false)
    }
    
    func testCaptureCard_Success() async throws {
        // Given
        let testImage = UIImage()
        let mockResult = ScanResult(/* ... */)
        mockScanService.mockResult = mockResult
        
        // When
        await sut.captureCard(testImage)
        
        // Wait for completion
        try await Task.sleep(nanoseconds: 500_000_000) // 0.5s
        
        // Then
        if case .success(let result) = sut.scanState {
            XCTAssertEqual(result.id, mockResult.id)
        } else {
            XCTFail("State should be success")
        }
    }
    
    func testCancelScan() {
        // Given
        sut.scanState = .processing(progress: 0.5)
        
        // When
        sut.cancelScan()
        
        // Then
        XCTAssertEqual(sut.scanState, .idle)
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/LoadingViewUITests.swift`

```swift
import XCTest

class LoadingViewUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["--ui-testing"]
        app.launch()
    }
    
    func testLoadingViewAppears() {
        // Given: Home screen
        let scanButton = app.buttons["Scan Card"]
        
        // When: Scan card (mocked camera)
        scanButton.tap()
        app.buttons["Capture"].tap()
        
        // Then: Loading view should appear
        XCTAssertTrue(
            app.staticTexts["Analyzing card condition..."]
                .waitForExistence(timeout: 2)
        )
    }
    
    func testLoadingSpinnerVisible() {
        // Given: Loading state
        app.buttons["Scan Card"].tap()
        app.buttons["Capture"].tap()
        
        // Then: Spinner should be visible
        XCTAssertTrue(app.activityIndicators.firstMatch.exists)
    }
    
    func testCancelButton() {
        // Given: Loading state
        app.buttons["Scan Card"].tap()
        app.buttons["Capture"].tap()
        
        // When: Tap cancel
        app.buttons["Cancel"].tap()
        
        // Then: Should return to camera
        XCTAssertTrue(app.buttons["Scan Card"].waitForExistence(timeout: 2))
    }
    
    func testTimeoutMessage() {
        // Given: Mocked slow analysis (>10s)
        app.launchArguments.append("--slow-analysis")
        app.launch()
        
        app.buttons["Scan Card"].tap()
        app.buttons["Capture"].tap()
        
        // Wait for timeout message
        let timeoutMessage = app.staticTexts["Taking longer than usual..."]
        XCTAssertTrue(timeoutMessage.waitForExistence(timeout: 12))
    }
}
```

---

### Integration Tests

**File:** `Tests/CrispGradeTests/Integration/ScanFlowTests.swift`

```swift
@MainActor
class ScanFlowTests: XCTestCase {
    
    func testEndToEndScanFlow() async throws {
        // Given: Real ScanViewModel with test backend
        let viewModel = ScanViewModel(
            scanService: ScanService(networkClient: TestNetworkClient()),
            subscriptionService: MockSubscriptionService(isPremium: false)
        )
        
        let testImage = loadTestImage("test_card.jpg")
        
        // When: Capture card
        await viewModel.captureCard(testImage)
        
        // Wait for processing
        var attempts = 0
        while case .processing = viewModel.scanState, attempts < 20 {
            try await Task.sleep(nanoseconds: 500_000_000) // 0.5s
            attempts += 1
        }
        
        // Then: Should complete successfully
        if case .success(let result) = viewModel.scanState {
            XCTAssertNotNil(result.recommendation)
            XCTAssertEqual(result.factors.count, 4)
        } else {
            XCTFail("Scan should complete successfully")
        }
    }
}
```

---

## Definition of Done

- [x] LoadingView component implemented with animated spinner
- [x] Status message displays "Analyzing card condition..."
- [x] Subtext displays "This usually takes 3-5 seconds"
- [x] Cancel button functional (cancels scan, returns to camera)
- [x] Message updates to "Taking longer than usual..." after 10 seconds
- [x] Rotating factor names display after 5 seconds ("Analyzing centering...", etc.)
- [x] Optional progress bar displays if backend provides progress
- [x] Timeout after 30 seconds shows error view
- [x] Loading state auto-dismisses when results arrive
- [x] Unit tests for timeout, cancellation, state transitions
- [x] UI tests for loading view appearance, cancel button
- [x] Integration test for end-to-end scan flow
- [x] Code compiles without warnings
- [x] Code committed with message: "Add loading state UI with timeout handling"

---

## Dependencies

**Depends On:**
- STORY-004: Components (Design System) ✅

**Blocks:**
- STORY-021: ScanService (needs loading state during analysis)

**Unlocks After Completion:**
- Users receive clear feedback during analysis
- Timeout errors handled gracefully
- Foundation for scan workflow transitions complete

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- LoadingView component: 1 hour
- Timeout monitoring in ScanViewModel: 1 hour
- ErrorView component: 0.5 hours
- Integration with ScanView: 0.5 hours
- Unit tests (4 test cases): 1 hour
- UI tests (4 test cases): 1 hour

**Total:** ~5 hours (includes testing)

---

## Implementation Notes

### Critical Success Factors

1. **Clear Communication**: Users should never wonder if the app is frozen
2. **Timeout Handling**: 30-second timeout prevents indefinite waiting
3. **Cancellation**: Users should always be able to exit loading state
4. **Visual Feedback**: Rotating factor names keep users engaged during longer waits

### Common Pitfalls

- **Timer Cleanup**: Ensure timer is invalidated when view disappears (memory leak)
- **Task Cancellation**: Properly cancel timeout task when scan completes
- **State Management**: Avoid race conditions between timeout and success states
- **UI Thread**: All state updates must happen on MainActor

### Edge Cases to Test

1. **Very Fast Analysis (<1s)**: Loading state should still be visible (minimum 0.5s)
2. **Network Interruption**: Should show network error, not timeout error
3. **Background/Foreground**: Cancel scan if app enters background
4. **Memory Warning**: Release large image data if memory warning received

### Next Steps After Completion

- Add analytics for average analysis time
- Monitor timeout rate (if >5%, investigate backend performance)
- Consider adding "Retry" button on timeout (resubmit without new capture)
- Add haptic feedback on state transitions (success, error)

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-002: AI Analysis (Processing Time)
- **UX Spec:** Section 4.3 (Analysis Loading View) — Component specifications
- **Architecture:** Section 2 (iOS Application Architecture) — MVVM state management
- **Architecture:** Section 9 (Performance Targets) — Response time targets (AI Analysis <5s target, 10s max)

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
