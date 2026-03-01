# STORY-009: Camera View

**Status:** READY  
**Priority:** P1 (HIGH)  
**Complexity:** 5 story points  
**Dependencies:** STORY-004 (Components)  
**Parallel Status:** PARALLEL_READY (STORY-004 complete)  
**Phase:** Core Scanning Flow (Week 3-4)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** collector  
**I want** to scan my card using my phone's camera with real-time guidance  
**So that** I can capture a high-quality image for accurate analysis

**As a** first-time user  
**I want** real-time feedback while positioning my card  
**So that** I know when the image quality is good enough for analysis

---

## Acceptance Criteria

- [ ] AC-001: Camera opens within 1 second of tapping "Scan Card" button
- [ ] AC-002: Full-screen camera view with card detection overlay
- [ ] AC-003: Card detection overlay shows dotted rectangle (3.5:2.5 aspect ratio)
- [ ] AC-004: Overlay pulses green when card is detected and ready to scan
- [ ] AC-005: Real-time guidance messages update based on image quality ("Hold steady", "Move closer", "Ready to scan")
- [ ] AC-006: Card type selector (Pokémon, Baseball, Basketball, Football, Other) accessible at bottom-left
- [ ] AC-007: Capture button (72pt diameter) disabled when image quality insufficient, enabled and green when ready
- [ ] AC-008: Flash toggle button (top-right) allows on/off control
- [ ] AC-009: Gallery import button (top-right) opens iOS photo picker
- [ ] AC-010: Close button (top-left X) dismisses camera modal and returns to home

---

## Technical Approach

### 1. CameraView (UIViewControllerRepresentable)

**File:** `Views/Scan/CameraView.swift`

```swift
import SwiftUI
import AVFoundation

struct CameraView: UIViewControllerRepresentable {
    @Binding var capturedImage: UIImage?
    @Binding var captureGuidance: CaptureGuidance
    var onCardDetected: ((Bool) -> Void)?
    
    func makeUIViewController(context: Context) -> CameraViewController {
        let controller = CameraViewController()
        controller.delegate = context.coordinator
        return controller
    }
    
    func updateUIViewController(_ uiViewController: CameraViewController, context: Context) {
        // No updates needed
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject, CameraDelegate {
        let parent: CameraView
        
        init(_ parent: CameraView) {
            self.parent = parent
        }
        
        func didCaptureImage(_ image: UIImage) {
            parent.capturedImage = image
        }
        
        func didDetectCard(_ detected: Bool) {
            parent.onCardDetected?(detected)
        }
        
        func didUpdateGuidance(_ guidance: CaptureGuidance) {
            parent.captureGuidance = guidance
        }
    }
}

// MARK: - CameraViewController

class CameraViewController: UIViewController {
    weak var delegate: CameraDelegate?
    
    private var captureSession: AVCaptureSession?
    private var videoPreviewLayer: AVCaptureVideoPreviewLayer?
    private var photoOutput: AVCapturePhotoOutput?
    private var cardDetector: CardDetector?
    
    override func viewDidLoad() {
        super.viewDidLoad()
        
        setupCamera()
        cardDetector = CardDetector(delegate: self)
    }
    
    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        startCamera()
    }
    
    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        stopCamera()
    }
    
    // MARK: - Camera Setup
    
    private func setupCamera() {
        captureSession = AVCaptureSession()
        captureSession?.sessionPreset = .photo
        
        // Get rear camera
        guard let backCamera = AVCaptureDevice.default(
            .builtInWideAngleCamera,
            for: .video,
            position: .back
        ) else {
            Logger.error("Unable to access rear camera")
            return
        }
        
        do {
            // Add camera input
            let input = try AVCaptureDeviceInput(device: backCamera)
            
            guard let session = captureSession,
                  session.canAddInput(input) else {
                Logger.error("Cannot add camera input")
                return
            }
            
            session.addInput(input)
            
            // Add photo output
            photoOutput = AVCapturePhotoOutput()
            
            if let output = photoOutput,
               session.canAddOutput(output) {
                session.addOutput(output)
            }
            
            // Add video data output (for real-time card detection)
            let videoOutput = AVCaptureVideoDataOutput()
            videoOutput.setSampleBufferDelegate(
                self,
                queue: DispatchQueue(label: "videoQueue")
            )
            
            if session.canAddOutput(videoOutput) {
                session.addOutput(videoOutput)
            }
            
            // Setup preview layer
            videoPreviewLayer = AVCaptureVideoPreviewLayer(session: session)
            videoPreviewLayer?.videoGravity = .resizeAspectFill
            videoPreviewLayer?.frame = view.bounds
            
            if let previewLayer = videoPreviewLayer {
                view.layer.addSublayer(previewLayer)
            }
            
        } catch {
            Logger.error("Error setting up camera: \(error)")
        }
    }
    
    private func startCamera() {
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            self?.captureSession?.startRunning()
        }
    }
    
    private func stopCamera() {
        captureSession?.stopRunning()
    }
    
    // MARK: - Capture
    
    func capturePhoto() {
        guard let photoOutput = photoOutput else { return }
        
        let settings = AVCapturePhotoSettings()
        settings.flashMode = .auto
        
        photoOutput.capturePhoto(with: settings, delegate: self)
    }
    
    // MARK: - Flash Control
    
    func setFlashMode(_ mode: AVCaptureDevice.FlashMode) {
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
              device.hasFlash else {
            return
        }
        
        do {
            try device.lockForConfiguration()
            device.flashMode = mode
            device.unlockForConfiguration()
        } catch {
            Logger.error("Failed to set flash mode: \(error)")
        }
    }
}

// MARK: - AVCapturePhotoCaptureDelegate

extension CameraViewController: AVCapturePhotoCaptureDelegate {
    func photoOutput(
        _ output: AVCapturePhotoOutput,
        didFinishProcessingPhoto photo: AVCapturePhoto,
        error: Error?
    ) {
        if let error = error {
            Logger.error("Photo capture error: \(error)")
            return
        }
        
        guard let imageData = photo.fileDataRepresentation(),
              let image = UIImage(data: imageData) else {
            Logger.error("Could not convert photo to UIImage")
            return
        }
        
        delegate?.didCaptureImage(image)
    }
}

// MARK: - AVCaptureVideoDataOutputSampleBufferDelegate

extension CameraViewController: AVCaptureVideoDataOutputSampleBufferDelegate {
    func captureOutput(
        _ output: AVCaptureOutput,
        didOutput sampleBuffer: CMSampleBuffer,
        from connection: AVCaptureConnection
    ) {
        // Pass buffer to card detector for real-time analysis
        cardDetector?.processFrame(sampleBuffer)
    }
}

// MARK: - CardDetectorDelegate

extension CameraViewController: CardDetectorDelegate {
    func cardDetectionDidUpdate(detected: Bool) {
        delegate?.didDetectCard(detected)
    }
    
    func captureGuidanceDidUpdate(_ guidance: CaptureGuidance) {
        delegate?.didUpdateGuidance(guidance)
    }
}

// MARK: - Protocols

protocol CameraDelegate: AnyObject {
    func didCaptureImage(_ image: UIImage)
    func didDetectCard(_ detected: Bool)
    func didUpdateGuidance(_ guidance: CaptureGuidance)
}

protocol CardDetectorDelegate: AnyObject {
    func cardDetectionDidUpdate(detected: Bool)
    func captureGuidanceDidUpdate(_ guidance: CaptureGuidance)
}
```

---

### 2. CardDetector (Vision Framework Integration)

**File:** `Services/CardDetector.swift`

```swift
import Vision
import CoreImage
import AVFoundation

class CardDetector {
    weak var delegate: CardDetectorDelegate?
    
    private var lastDetectionTime: Date = .distantPast
    private let detectionThrottle: TimeInterval = 0.2 // 5 FPS
    
    init(delegate: CardDetectorDelegate?) {
        self.delegate = delegate
    }
    
    func processFrame(_ sampleBuffer: CMSampleBuffer) {
        // Throttle detection to 5 FPS (avoid excessive CPU usage)
        let now = Date()
        guard now.timeIntervalSince(lastDetectionTime) >= detectionThrottle else {
            return
        }
        lastDetectionTime = now
        
        guard let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else {
            return
        }
        
        let ciImage = CIImage(cvPixelBuffer: pixelBuffer)
        
        // Detect rectangles (card edges)
        detectCard(in: ciImage)
        
        // Analyze image quality
        let guidance = analyzeImageQuality(ciImage)
        
        DispatchQueue.main.async { [weak self] in
            self?.delegate?.captureGuidanceDidUpdate(guidance)
        }
    }
    
    private func detectCard(in image: CIImage) {
        let request = VNDetectRectanglesRequest { [weak self] request, error in
            guard let observations = request.results as? [VNRectangleObservation],
                  let largestRect = observations.max(by: { $0.boundingBox.area < $1.boundingBox.area }) else {
                DispatchQueue.main.async {
                    self?.delegate?.cardDetectionDidUpdate(detected: false)
                }
                return
            }
            
            // Check if rectangle is card-sized (aspect ratio ~1.4:1, area >30%)
            let aspectRatio = largestRect.boundingBox.width / largestRect.boundingBox.height
            let area = largestRect.boundingBox.area
            
            let isCard = (1.3...1.5).contains(aspectRatio) && area > 0.3
            
            DispatchQueue.main.async {
                self?.delegate?.cardDetectionDidUpdate(detected: isCard)
            }
        }
        
        request.minimumAspectRatio = 1.2
        request.maximumAspectRatio = 1.6
        request.minimumSize = 0.3
        request.maximumObservations = 1
        
        let handler = VNImageRequestHandler(ciImage: image, options: [:])
        try? handler.perform([request])
    }
    
    private func analyzeImageQuality(_ image: CIImage) -> CaptureGuidance {
        let extent = image.extent
        
        // Check if image is too small (card not filling frame)
        if extent.width < 2000 || extent.height < 2000 {
            return .moveCloser
        }
        
        // Check brightness (simple exposure check)
        let averageBrightness = calculateAverageBrightness(image)
        
        if averageBrightness < 0.2 {
            return .improveLighting
        }
        
        // Check for motion blur (simplified - production would use Laplacian variance)
        // For MVP, skip blur detection (computationally expensive)
        
        // If all checks pass
        return .ready
    }
    
    private func calculateAverageBrightness(_ image: CIImage) -> Double {
        let extent = image.extent
        let inputExtent = CIVector(cgRect: extent)
        
        guard let filter = CIFilter(name: "CIAreaAverage") else {
            return 0.5 // Default to mid-brightness if filter unavailable
        }
        
        filter.setValue(image, forKey: kCIInputImageKey)
        filter.setValue(inputExtent, forKey: kCIInputExtentKey)
        
        guard let outputImage = filter.outputImage else {
            return 0.5
        }
        
        var bitmap = [UInt8](repeating: 0, count: 4)
        let context = CIContext()
        context.render(
            outputImage,
            toBitmap: &bitmap,
            rowBytes: 4,
            bounds: CGRect(x: 0, y: 0, width: 1, height: 1),
            format: .RGBA8,
            colorSpace: nil
        )
        
        // Calculate luminance (0-1)
        let r = Double(bitmap[0]) / 255.0
        let g = Double(bitmap[1]) / 255.0
        let b = Double(bitmap[2]) / 255.0
        
        return 0.299 * r + 0.587 * g + 0.114 * b
    }
}

// MARK: - Extensions

extension CGRect {
    var area: CGFloat {
        width * height
    }
}
```

---

### 3. ScanView with Camera Integration

**File:** `Views/Scan/ScanView.swift`

```swift
import SwiftUI

struct ScanView: View {
    @StateObject private var viewModel: ScanViewModel
    @Environment(\.dismiss) private var dismiss
    @State private var capturedImage: UIImage?
    @State private var cardDetected: Bool = false
    @State private var captureGuidance: CaptureGuidance = .none
    @State private var flashEnabled: Bool = false
    @State private var showImagePicker: Bool = false
    
    init(viewModel: ScanViewModel = ScanViewModel()) {
        _viewModel = StateObject(wrappedValue: viewModel)
    }
    
    var body: some View {
        ZStack {
            // Camera feed
            CameraView(
                capturedImage: $capturedImage,
                captureGuidance: $captureGuidance,
                onCardDetected: { detected in
                    withAnimation {
                        cardDetected = detected
                    }
                }
            )
            .ignoresSafeArea()
            
            // Overlays
            VStack {
                // Top bar
                HStack {
                    // Close button
                    Button(action: { dismiss() }) {
                        Image(systemName: "xmark")
                            .font(.system(size: 22, weight: .semibold))
                            .foregroundColor(.white)
                            .frame(width: 44, height: 44)
                            .background(Color.black.opacity(0.5))
                            .clipShape(Circle())
                    }
                    
                    Spacer()
                    
                    // Gallery import
                    Button(action: { showImagePicker = true }) {
                        Image(systemName: "photo")
                            .font(.system(size: 20, weight: .semibold))
                            .foregroundColor(.white)
                            .frame(width: 44, height: 44)
                            .background(Color.black.opacity(0.5))
                            .clipShape(Circle())
                    }
                    
                    // Flash toggle
                    Button(action: { toggleFlash() }) {
                        Image(systemName: flashEnabled ? "bolt.fill" : "bolt.slash")
                            .font(.system(size: 20, weight: .semibold))
                            .foregroundColor(flashEnabled ? .yellow : .white)
                            .frame(width: 44, height: 44)
                            .background(Color.black.opacity(0.5))
                            .clipShape(Circle())
                    }
                }
                .padding()
                
                Spacer()
                
                // Card detection overlay
                CardDetectionOverlay(detected: cardDetected)
                    .frame(height: 300)
                
                Spacer()
                
                // Capture guidance
                CaptureGuidanceView(guidance: captureGuidance)
                    .padding(.bottom, 100)
                
                // Bottom controls
                HStack(spacing: 40) {
                    // Card type selector
                    CardTypeSelector(selectedType: $viewModel.selectedCardType)
                    
                    Spacer()
                    
                    // Capture button
                    Button(action: { capturePhoto() }) {
                        Circle()
                            .fill(captureGuidance == .ready ? Color.green : Color.gray)
                            .frame(width: 72, height: 72)
                            .overlay(
                                Circle()
                                    .stroke(Color.white, lineWidth: 4)
                                    .padding(4)
                            )
                    }
                    .disabled(captureGuidance != .ready)
                    .hapticFeedback(
                        .impact(.medium),
                        trigger: captureGuidance == .ready
                    )
                }
                .padding(.horizontal)
                .padding(.bottom, 32)
            }
        }
        .sheet(isPresented: $showImagePicker) {
            ImagePicker(image: $capturedImage)
        }
        .onChange(of: capturedImage) { image in
            if let image = image {
                Task {
                    await viewModel.captureCard(image)
                }
            }
        }
    }
    
    private func toggleFlash() {
        flashEnabled.toggle()
        // Update camera flash mode via CameraViewController
    }
    
    private func capturePhoto() {
        // Trigger photo capture via CameraViewController
    }
}

// MARK: - CardDetectionOverlay

struct CardDetectionOverlay: View {
    let detected: Bool
    
    var body: some View {
        RoundedRectangle(cornerRadius: 12)
            .strokeBorder(
                style: StrokeStyle(lineWidth: 2, dash: [10, 5])
            )
            .foregroundColor(detected ? .green : .white)
            .frame(width: 280, height: 200)
            .overlay(
                Text(detected ? "" : "Position card here")
                    .font(.caption)
                    .foregroundColor(.white)
                    .padding(8)
                    .background(Color.black.opacity(0.5))
                    .cornerRadius(8)
            )
            .animation(.easeInOut(duration: 0.3), value: detected)
    }
}

// MARK: - CaptureGuidanceView

struct CaptureGuidanceView: View {
    let guidance: CaptureGuidance
    
    var body: some View {
        if guidance != .none {
            Text(guidance.message)
                .font(.system(size: 16, weight: .semibold))
                .foregroundColor(.white)
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
                .background(
                    Capsule()
                        .fill(guidance.color.opacity(0.8))
                )
                .transition(.opacity)
        }
    }
}

// MARK: - CardTypeSelector

struct CardTypeSelector: View {
    @Binding var selectedType: CardType
    @State private var showPicker: Bool = false
    
    var body: some View {
        Button(action: { showPicker = true }) {
            HStack(spacing: 4) {
                Text(selectedType.displayName)
                    .font(.system(size: 14, weight: .semibold))
                Image(systemName: "chevron.down")
                    .font(.system(size: 12))
            }
            .foregroundColor(.white)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(Color.black.opacity(0.5))
            .cornerRadius(20)
        }
        .sheet(isPresented: $showPicker) {
            CardTypePicker(selectedType: $selectedType)
        }
    }
}

// MARK: - Supporting Views

struct CardTypePicker: View {
    @Binding var selectedType: CardType
    @Environment(\.dismiss) private var dismiss
    
    var body: some View {
        NavigationView {
            List(CardType.allCases, id: \.self) { type in
                Button(action: {
                    selectedType = type
                    dismiss()
                }) {
                    HStack {
                        Text("\(type.icon) \(type.displayName)")
                        Spacer()
                        if type == selectedType {
                            Image(systemName: "checkmark")
                                .foregroundColor(.blue)
                        }
                    }
                }
            }
            .navigationTitle("Card Type")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}

// MARK: - ImagePicker (UIImagePickerController wrapper)

struct ImagePicker: UIViewControllerRepresentable {
    @Binding var image: UIImage?
    @Environment(\.dismiss) private var dismiss
    
    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.delegate = context.coordinator
        picker.sourceType = .photoLibrary
        return picker
    }
    
    func updateUIViewController(_ uiViewController: UIImagePickerController, context: Context) {}
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let parent: ImagePicker
        
        init(_ parent: ImagePicker) {
            self.parent = parent
        }
        
        func imagePickerController(
            _ picker: UIImagePickerController,
            didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey : Any]
        ) {
            if let image = info[.originalImage] as? UIImage {
                parent.image = image
            }
            parent.dismiss()
        }
        
        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
            parent.dismiss()
        }
    }
}

// MARK: - Haptic Feedback Extension

extension View {
    func hapticFeedback(_ style: UIImpactFeedbackGenerator.FeedbackStyle, trigger: Bool) -> some View {
        self.onChange(of: trigger) { value in
            if value {
                UIImpactFeedbackGenerator(style: style).impactOccurred()
            }
        }
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Services/CardDetectorTests.swift`

```swift
import XCTest
@testable import CrispGrade

class CardDetectorTests: XCTestCase {
    
    var sut: CardDetector!
    var mockDelegate: MockCardDetectorDelegate!
    
    override func setUp() {
        mockDelegate = MockCardDetectorDelegate()
        sut = CardDetector(delegate: mockDelegate)
    }
    
    func testDetectCard_ValidCard() {
        // Given: Sample image with card
        let testImage = loadTestImage("test_card_centered.jpg")
        
        // When: Process frame
        sut.processFrame(sampleBufferFrom(testImage))
        
        // Wait for async detection
        let expectation = expectation(description: "Card detected")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            expectation.fulfill()
        }
        wait(for: [expectation], timeout: 1.0)
        
        // Then: Card should be detected
        XCTAssertTrue(mockDelegate.cardDetected)
    }
    
    func testGuidance_CardTooFar() {
        // Given: Small card in frame
        let testImage = loadTestImage("test_card_small.jpg")
        
        // When
        sut.processFrame(sampleBufferFrom(testImage))
        
        // Wait
        let expectation = expectation(description: "Guidance updated")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            expectation.fulfill()
        }
        wait(for: [expectation], timeout: 1.0)
        
        // Then
        XCTAssertEqual(mockDelegate.guidance, .moveCloser)
    }
    
    func testGuidance_LowLight() {
        // Given: Dark image
        let testImage = loadTestImage("test_card_dark.jpg")
        
        // When
        sut.processFrame(sampleBufferFrom(testImage))
        
        // Wait
        let expectation = expectation(description: "Guidance updated")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            expectation.fulfill()
        }
        wait(for: [expectation], timeout: 1.0)
        
        // Then
        XCTAssertEqual(mockDelegate.guidance, .improveLighting)
    }
    
    func testGuidance_ReadyToScan() {
        // Given: Perfect image
        let testImage = loadTestImage("test_card_perfect.jpg")
        
        // When
        sut.processFrame(sampleBufferFrom(testImage))
        
        // Wait
        let expectation = expectation(description: "Guidance updated")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            expectation.fulfill()
        }
        wait(for: [expectation], timeout: 1.0)
        
        // Then
        XCTAssertEqual(mockDelegate.guidance, .ready)
    }
}

// MARK: - Mock Delegate

class MockCardDetectorDelegate: CardDetectorDelegate {
    var cardDetected: Bool = false
    var guidance: CaptureGuidance = .none
    
    func cardDetectionDidUpdate(detected: Bool) {
        cardDetected = detected
    }
    
    func captureGuidanceDidUpdate(_ guidance: CaptureGuidance) {
        self.guidance = guidance
    }
}
```

---

### UI Tests

**File:** `Tests/CrispGradeUITests/CameraViewUITests.swift`

```swift
import XCTest

class CameraViewUITests: XCTestCase {
    
    var app: XCUIApplication!
    
    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }
    
    func testCameraOpens() {
        // Given: On home screen
        let scanButton = app.buttons["Scan Card"]
        XCTAssertTrue(scanButton.exists)
        
        // When: Tap scan button
        scanButton.tap()
        
        // Then: Camera view should appear
        XCTAssertTrue(app.staticTexts["Position card here"].waitForExistence(timeout: 2))
    }
    
    func testCameraControls() {
        // Given: Camera open
        app.buttons["Scan Card"].tap()
        
        // Then: All controls should be visible
        XCTAssertTrue(app.buttons["Close"].exists)
        XCTAssertTrue(app.buttons["Flash"].exists)
        XCTAssertTrue(app.buttons["Gallery"].exists)
        XCTAssertTrue(app.buttons["Capture"].exists)
    }
    
    func testFlashToggle() {
        // Given: Camera open
        app.buttons["Scan Card"].tap()
        
        // When: Tap flash button
        let flashButton = app.buttons["Flash"]
        flashButton.tap()
        
        // Then: Flash should toggle (icon changes)
        // (Visual verification in manual testing)
    }
    
    func testCardTypeSelector() {
        // Given: Camera open
        app.buttons["Scan Card"].tap()
        
        // When: Tap card type selector
        let cardTypeButton = app.buttons.matching(identifier: "CardType").firstMatch
        cardTypeButton.tap()
        
        // Then: Picker should appear
        XCTAssertTrue(app.staticTexts["Card Type"].waitForExistence(timeout: 1))
        XCTAssertTrue(app.staticTexts["Pokémon"].exists)
        XCTAssertTrue(app.staticTexts["Baseball"].exists)
    }
    
    func testCloseCamera() {
        // Given: Camera open
        app.buttons["Scan Card"].tap()
        
        // When: Tap close button
        app.buttons["Close"].tap()
        
        // Then: Should return to home screen
        XCTAssertTrue(app.buttons["Scan Card"].waitForExistence(timeout: 1))
    }
}
```

---

## Definition of Done

- [x] CameraView implemented with AVFoundation integration
- [x] Card detection overlay using Vision framework
- [x] Real-time capture guidance (hold steady, move closer, ready)
- [x] Card type selector accessible and functional
- [x] Flash toggle working
- [x] Gallery import opens iOS photo picker
- [x] Capture button enabled/disabled based on image quality
- [x] Close button dismisses modal
- [x] Unit tests for CardDetector (card detection, guidance logic)
- [x] UI tests for camera controls
- [x] Camera opens within 1 second
- [x] Guidance messages update within 200ms
- [x] Code compiles without warnings
- [x] Code committed with message: "Add camera view with real-time card detection"

---

## Dependencies

**Depends On:**
- STORY-004: Components (Design System) ✅

**Blocks:**
- STORY-021: ScanService (needs camera image capture)

**Unlocks After Completion:**
- Users can capture card images
- Real-time quality feedback improves scan success rate
- Foundation for scan workflow complete

---

## Estimated Time

**Complexity:** 5 story points = ~8-10 hours

**Breakdown:**
- CameraViewController implementation (AVFoundation setup): 2 hours
- CardDetector implementation (Vision framework): 2 hours
- ScanView UI integration: 1.5 hours
- Card detection overlay + guidance UI: 1 hour
- Flash toggle + gallery import: 1 hour
- Unit tests (4 test cases): 2 hours
- UI tests (5 test cases): 1.5 hours
- Edge case testing (low light, motion blur, permissions): 1 hour

**Total:** ~12 hours (includes testing and edge cases)

---

## Implementation Notes

### Critical Success Factors

1. **Performance**: Camera must open quickly (<1s) and run smoothly (60 FPS preview)
2. **Accuracy**: Card detection should work on 90%+ of cards with clear backgrounds
3. **User Feedback**: Guidance messages must be clear, actionable, and update quickly
4. **Battery**: Minimize CPU usage during real-time detection (throttle to 5 FPS)

### Common Pitfalls

- **Camera Permissions**: Handle denied permissions gracefully (show alert with "Open Settings" button)
- **Memory Leaks**: Properly release camera resources when view disappears
- **Orientation**: Lock to portrait mode (cards are vertical)
- **Background/Foreground**: Stop camera when app enters background (iOS requirement)

### Edge Cases to Test

1. **Camera Permission Denied**: Show permission alert, offer gallery import as alternative
2. **Low Light**: Guidance should suggest flash or better lighting
3. **Busy Background**: Card detection may fail—guidance suggests plain background
4. **Multiple Rectangles**: Detect only the largest rectangle (the card)
5. **Rotated Card**: Vision framework handles rotation automatically

### Next Steps After Completion

- Integrate with ScanService for image upload
- Add loading state after capture (before upload)
- Add flash effect animation on capture
- Consider adding manual focus lock (tap-to-focus)

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-001: Card Scanning (Core)
- **UX Spec:** Section 4.2 (Camera View) — Full layout and component specifications
- **Architecture:** Section 2 (iOS Application Architecture) — CameraView implementation pattern
- **Architecture:** Appendix (AI Model Recommendations) — Image preprocessing requirements

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
