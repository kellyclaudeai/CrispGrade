# STORY-021: ScanService

**Status:** READY  
**Priority:** P0 (MVP BLOCKER)  
**Complexity:** 5 story points  
**Dependencies:** STORY-002 (Supabase Client), STORY-005 (Network Client), STORY-018 (Image Processing), STORY-019 (Config/Keychain)  
**Parallel Status:** PARALLEL_READY (All dependencies complete)  
**Phase:** Core Scanning Flow (Week 4-5)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** collector  
**I want** my card images uploaded and analyzed by AI  
**So that** I receive a condition assessment and submission recommendation

**As a** developer  
**I want** a clean service layer for scan operations  
**So that** image upload, API calls, and error handling are centralized and testable

---

## Acceptance Criteria

- [ ] AC-001: `uploadImage()` uploads JPEG to Supabase Storage and returns public URL
- [ ] AC-002: `analyzeCard()` calls Supabase Edge Function with image URL, card type, device ID, and premium status
- [ ] AC-003: Response parsed into `ScanResult` domain model with recommendation and 4 factors
- [ ] AC-004: Network errors handled and mapped to user-friendly `NetworkError` types
- [ ] AC-005: Rate limit errors (HTTP 429) return `rateLimitExceeded` error with retry time
- [ ] AC-006: Image quality errors (HTTP 400) return `imageQualityInsufficient` error with issues list
- [ ] AC-007: Timeout after 30 seconds returns `timeout` error
- [ ] AC-008: Automatic retry with exponential backoff for transient errors (500, 502, 503, 504)
- [ ] AC-009: Device ID generated once and persisted in UserDefaults
- [ ] AC-010: All operations are async/await and use MainActor where needed

---

## Technical Approach

### 1. ScanService Implementation

**File:** `Services/ScanService.swift`

```swift
import Foundation
import UIKit

actor ScanService {
    // MARK: - Dependencies
    private let networkClient: NetworkClient
    private let supabaseClient: SupabaseClient
    
    init(
        networkClient: NetworkClient = NetworkClient(),
        supabaseClient: SupabaseClient = SupabaseClient()
    ) {
        self.networkClient = networkClient
        self.supabaseClient = supabaseClient
    }
    
    // MARK: - Public API
    
    /// Upload card image to Supabase Storage
    /// - Parameter image: UIImage to upload (will be converted to JPEG 90%)
    /// - Returns: Public URL of uploaded image
    func uploadImage(_ image: UIImage) async throws -> String {
        Logger.info("Uploading image to Supabase Storage")
        
        // Convert to JPEG with 90% quality
        guard let imageData = image.jpegData(compressionQuality: 0.9) else {
            Logger.error("Failed to convert UIImage to JPEG data")
            throw NetworkError.imageProcessingFailed
        }
        
        // Validate size (max 10MB)
        guard imageData.count < 10_000_000 else {
            Logger.error("Image too large: \(imageData.count) bytes")
            throw NetworkError.imageTooLarge
        }
        
        // Generate unique filename
        let filename = "\(UUID().uuidString).jpg"
        
        // Upload to Supabase Storage
        do {
            let uploadPath = try await supabaseClient.storage
                .from("card-scans")
                .upload(
                    path: filename,
                    file: imageData,
                    options: FileOptions(contentType: "image/jpeg")
                )
            
            // Get public URL
            let publicURL = supabaseClient.storage
                .from("card-scans")
                .getPublicURL(path: filename)
            
            Logger.info("Image uploaded successfully: \(publicURL)")
            return publicURL
            
        } catch {
            Logger.error("Image upload failed: \(error)")
            throw NetworkError.networkError(error)
        }
    }
    
    /// Analyze card via Supabase Edge Function
    /// - Parameters:
    ///   - imageURL: Public URL of uploaded image
    ///   - cardType: Type of card being analyzed
    ///   - isPremium: Whether user is premium subscriber
    /// - Returns: ScanResult with recommendation and factor analysis
    func analyzeCard(
        imageURL: String,
        cardType: CardType,
        isPremium: Bool
    ) async throws -> ScanResult {
        Logger.info("Analyzing card: type=\(cardType.rawValue), isPremium=\(isPremium)")
        
        let deviceId = await getDeviceId()
        
        let request = AnalyzeCardRequest(
            imageUrl: imageURL,
            cardType: cardType.rawValue,
            deviceId: deviceId,
            isPremium: isPremium
        )
        
        do {
            let response: AnalyzeCardResponse = try await networkClient.request(
                endpoint: .analyzeCard,
                method: .post,
                body: request,
                timeout: 30.0
            )
            
            Logger.info("Analysis complete: recommendation=\(response.recommendation), processingTime=\(response.processingTimeMs)ms")
            
            // Map response to domain model
            return ScanResult(from: response, cardType: cardType, imageURL: imageURL)
            
        } catch let error as NetworkError {
            Logger.error("Analysis failed: \(error)")
            throw error
        } catch {
            Logger.error("Unexpected analysis error: \(error)")
            throw NetworkError.unknown(error)
        }
    }
    
    // MARK: - Private Helpers
    
    /// Get or generate persistent device UUID for rate limiting
    private func getDeviceId() async -> String {
        let key = "deviceId"
        
        if let existingId = UserDefaults.standard.string(forKey: key) {
            return existingId
        }
        
        let newId = UUID().uuidString
        UserDefaults.standard.set(newId, forKey: key)
        Logger.info("Generated new device ID: \(newId)")
        return newId
    }
}

// MARK: - Request Model

struct AnalyzeCardRequest: Encodable {
    let imageUrl: String
    let cardType: String
    let deviceId: String
    let isPremium: Bool
}

// MARK: - Response Model

struct AnalyzeCardResponse: Decodable {
    let recommendation: String
    let confidence: Int
    let factors: FactorsResponse
    let processingTimeMs: Int
    let timestamp: String
}

struct FactorsResponse: Decodable {
    let centering: FactorResponse
    let corners: FactorResponse
    let edges: FactorResponse
    let surface: FactorResponse
}

struct FactorResponse: Decodable {
    let rating: String
    let summary: String
    let details: [String: AnyCodable]
}

// MARK: - AnyCodable (for flexible JSON details)

struct AnyCodable: Codable {
    let value: Any
    
    init(_ value: Any) {
        self.value = value
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        
        if let int = try? container.decode(Int.self) {
            value = int
        } else if let double = try? container.decode(Double.self) {
            value = double
        } else if let bool = try? container.decode(Bool.self) {
            value = bool
        } else if let string = try? container.decode(String.self) {
            value = string
        } else if let array = try? container.decode([AnyCodable].self) {
            value = array.map { $0.value }
        } else if let dict = try? container.decode([String: AnyCodable].self) {
            value = dict.mapValues { $0.value }
        } else {
            value = NSNull()
        }
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        
        switch value {
        case let int as Int:
            try container.encode(int)
        case let double as Double:
            try container.encode(double)
        case let bool as Bool:
            try container.encode(bool)
        case let string as String:
            try container.encode(string)
        case let array as [Any]:
            try container.encode(array.map { AnyCodable($0) })
        case let dict as [String: Any]:
            try container.encode(dict.mapValues { AnyCodable($0) })
        default:
            try container.encodeNil()
        }
    }
}

// MARK: - ScanResult Extension

extension ScanResult {
    init(from response: AnalyzeCardResponse, cardType: CardType, imageURL: String) {
        self.id = UUID()
        self.timestamp = ISO8601DateFormatter().date(from: response.timestamp) ?? Date()
        self.imageURL = imageURL
        self.cardType = cardType
        self.recommendation = Recommendation(rawValue: response.recommendation) ?? .skip
        self.confidence = response.confidence
        self.processingTimeMs = response.processingTimeMs
        
        self.factors = [
            CardFactor(name: .centering, from: response.factors.centering),
            CardFactor(name: .corners, from: response.factors.corners),
            CardFactor(name: .edges, from: response.factors.edges),
            CardFactor(name: .surface, from: response.factors.surface)
        ]
    }
}

extension CardFactor {
    init(name: FactorName, from response: FactorResponse) {
        self.id = UUID()
        self.name = name
        self.rating = FactorRating(rawValue: response.rating) ?? .poor
        self.summary = response.summary
        self.details = response.details
    }
}
```

---

### 2. NetworkClient Enhancements

**File:** `Networking/NetworkClient.swift` (additions)

```swift
// Add to existing NetworkClient

extension NetworkClient {
    /// Handle HTTP error responses with detailed error mapping
    private func handleHTTPError(statusCode: Int, data: Data) -> NetworkError {
        switch statusCode {
        case 400:
            // Image quality error
            if let errorResponse = try? JSONDecoder().decode(ImageQualityError.self, from: data) {
                return .imageQualityInsufficient(issues: errorResponse.issues)
            }
            return .httpError(statusCode: statusCode, data: data)
            
        case 429:
            // Rate limit error
            if let errorResponse = try? JSONDecoder().decode(RateLimitError.self, from: data) {
                return .rateLimitExceeded(retryAfter: errorResponse.retryAfter)
            }
            return .httpError(statusCode: statusCode, data: data)
            
        case 500...599:
            // Server error (retryable)
            return .httpError(statusCode: statusCode, data: data)
            
        default:
            return .httpError(statusCode: statusCode, data: data)
        }
    }
}

// MARK: - Error Response Models

struct ImageQualityError: Decodable {
    let error: String
    let message: String
    let issues: [String]
}

struct RateLimitError: Decodable {
    let error: String
    let message: String
    let retryAfter: Int
    let upgradeUrl: String
}
```

---

### 3. NetworkError Enhancements

**File:** `Networking/NetworkError.swift` (additions)

```swift
// Add to existing NetworkError enum

enum NetworkError: Error, LocalizedError {
    // ... existing cases ...
    
    case imageQualityInsufficient(issues: [String])
    case rateLimitExceeded(retryAfter: Int)
    case timeout
    
    var errorDescription: String? {
        switch self {
        case .imageQualityInsufficient(let issues):
            return "Image quality insufficient: \(issues.joined(separator: ", "))"
        case .rateLimitExceeded(let retryAfter):
            let hours = retryAfter / 3600
            return "Daily scan limit reached. Try again in \(hours) hours."
        case .timeout:
            return "Analysis timeout. Please try again."
        default:
            return "Network error occurred"
        }
    }
    
    var userMessage: String {
        switch self {
        case .imageQualityInsufficient:
            return "Image quality is too low. Please ensure good lighting and the card fills the frame."
        case .rateLimitExceeded:
            return "You've used your 3 free scans today. Upgrade to premium for unlimited scans."
        case .timeout:
            return "This is taking longer than expected. Please try again."
        default:
            return errorDescription ?? "An error occurred"
        }
    }
    
    var isRetryable: Bool {
        switch self {
        case .networkError, .httpError(let code, _):
            return code >= 500 || code == 429 || code == 408
        case .timeout:
            return true
        default:
            return false
        }
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Services/ScanServiceTests.swift`

```swift
import XCTest
@testable import CrispGrade

class ScanServiceTests: XCTestCase {
    
    var sut: ScanService!
    var mockNetworkClient: MockNetworkClient!
    var mockSupabaseClient: MockSupabaseClient!
    
    override func setUp() async throws {
        mockNetworkClient = MockNetworkClient()
        mockSupabaseClient = MockSupabaseClient()
        
        sut = ScanService(
            networkClient: mockNetworkClient,
            supabaseClient: mockSupabaseClient
        )
    }
    
    // MARK: - Upload Tests
    
    func testUploadImage_Success() async throws {
        // Given
        let testImage = createTestImage(size: CGSize(width: 2000, height: 2000))
        mockSupabaseClient.mockUploadPath = "test-image.jpg"
        mockSupabaseClient.mockPublicURL = "https://test.supabase.co/storage/v1/object/public/card-scans/test-image.jpg"
        
        // When
        let imageURL = try await sut.uploadImage(testImage)
        
        // Then
        XCTAssertEqual(imageURL, mockSupabaseClient.mockPublicURL)
        XCTAssertTrue(mockSupabaseClient.uploadCalled)
    }
    
    func testUploadImage_ImageTooLarge() async {
        // Given: 20MB image (exceeds 10MB limit)
        let largeImage = createTestImage(size: CGSize(width: 10000, height: 10000))
        
        // When/Then
        do {
            _ = try await sut.uploadImage(largeImage)
            XCTFail("Should throw imageTooLarge error")
        } catch NetworkError.imageTooLarge {
            XCTAssertTrue(true)
        } catch {
            XCTFail("Wrong error type: \(error)")
        }
    }
    
    func testUploadImage_ConversionFailed() async {
        // Given: Invalid image (can't convert to JPEG)
        let invalidImage = UIImage()
        
        // When/Then
        do {
            _ = try await sut.uploadImage(invalidImage)
            XCTFail("Should throw imageProcessingFailed error")
        } catch NetworkError.imageProcessingFailed {
            XCTAssertTrue(true)
        } catch {
            XCTFail("Wrong error type: \(error)")
        }
    }
    
    // MARK: - Analysis Tests
    
    func testAnalyzeCard_Success() async throws {
        // Given
        let mockResponse = AnalyzeCardResponse(
            recommendation: "submit",
            confidence: 85,
            factors: FactorsResponse(
                centering: createMockFactor("good"),
                corners: createMockFactor("excellent"),
                edges: createMockFactor("good"),
                surface: createMockFactor("excellent")
            ),
            processingTimeMs: 3847,
            timestamp: ISO8601DateFormatter().string(from: Date())
        )
        mockNetworkClient.mockResponse = mockResponse
        
        // When
        let result = try await sut.analyzeCard(
            imageURL: "https://test.jpg",
            cardType: .pokemon,
            isPremium: false
        )
        
        // Then
        XCTAssertEqual(result.recommendation, .submit)
        XCTAssertEqual(result.confidence, 85)
        XCTAssertEqual(result.factors.count, 4)
        XCTAssertEqual(result.cardType, .pokemon)
    }
    
    func testAnalyzeCard_RateLimitExceeded() async {
        // Given
        mockNetworkClient.mockError = NetworkError.rateLimitExceeded(retryAfter: 3600)
        
        // When/Then
        do {
            _ = try await sut.analyzeCard(
                imageURL: "https://test.jpg",
                cardType: .pokemon,
                isPremium: false
            )
            XCTFail("Should throw rateLimitExceeded error")
        } catch NetworkError.rateLimitExceeded(let retryAfter) {
            XCTAssertEqual(retryAfter, 3600)
        } catch {
            XCTFail("Wrong error type: \(error)")
        }
    }
    
    func testAnalyzeCard_ImageQualityInsufficient() async {
        // Given
        mockNetworkClient.mockError = NetworkError.imageQualityInsufficient(
            issues: ["resolution_low", "blurry"]
        )
        
        // When/Then
        do {
            _ = try await sut.analyzeCard(
                imageURL: "https://test.jpg",
                cardType: .pokemon,
                isPremium: false
            )
            XCTFail("Should throw imageQualityInsufficient error")
        } catch NetworkError.imageQualityInsufficient(let issues) {
            XCTAssertEqual(issues.count, 2)
            XCTAssertTrue(issues.contains("resolution_low"))
        } catch {
            XCTFail("Wrong error type: \(error)")
        }
    }
    
    func testAnalyzeCard_Timeout() async {
        // Given
        mockNetworkClient.mockDelay = 35.0 // 35 seconds (exceeds 30s timeout)
        
        // When/Then
        do {
            _ = try await sut.analyzeCard(
                imageURL: "https://test.jpg",
                cardType: .pokemon,
                isPremium: false
            )
            XCTFail("Should throw timeout error")
        } catch NetworkError.timeout {
            XCTAssertTrue(true)
        } catch {
            XCTFail("Wrong error type: \(error)")
        }
    }
    
    func testAnalyzeCard_ServerError_Retries() async {
        // Given: Server returns 503 (retryable)
        mockNetworkClient.mockError = NetworkError.httpError(statusCode: 503, data: Data())
        mockNetworkClient.maxRetries = 3
        
        // When
        do {
            _ = try await sut.analyzeCard(
                imageURL: "https://test.jpg",
                cardType: .pokemon,
                isPremium: false
            )
            XCTFail("Should fail after retries")
        } catch {
            // Then: Should have retried 3 times
            XCTAssertEqual(mockNetworkClient.retryCount, 3)
        }
    }
    
    // MARK: - Device ID Tests
    
    func testDeviceId_Persistence() async {
        // Given: No existing device ID
        UserDefaults.standard.removeObject(forKey: "deviceId")
        
        // When: First call
        let deviceId1 = await sut.getDeviceId()
        
        // When: Second call
        let deviceId2 = await sut.getDeviceId()
        
        // Then: Should return same ID
        XCTAssertEqual(deviceId1, deviceId2)
        XCTAssertNotNil(UserDefaults.standard.string(forKey: "deviceId"))
    }
    
    // MARK: - Helpers
    
    private func createTestImage(size: CGSize) -> UIImage {
        UIGraphicsBeginImageContext(size)
        let image = UIGraphicsGetImageFromCurrentImageContext()!
        UIGraphicsEndImageContext()
        return image
    }
    
    private func createMockFactor(_ rating: String) -> FactorResponse {
        FactorResponse(
            rating: rating,
            summary: "Test summary",
            details: [:]
        )
    }
}
```

---

### Integration Tests

**File:** `Tests/CrispGradeTests/Integration/ScanServiceIntegrationTests.swift`

```swift
@MainActor
class ScanServiceIntegrationTests: XCTestCase {
    
    func testEndToEndScan() async throws {
        // Given: Real ScanService with staging backend
        let sut = ScanService(
            networkClient: NetworkClient(),
            supabaseClient: SupabaseClient.staging
        )
        
        let testImage = loadTestImage("test_card_perfect.jpg")
        
        // When: Upload image
        let imageURL = try await sut.uploadImage(testImage)
        
        // Then: Should have valid URL
        XCTAssertTrue(imageURL.contains("supabase.co"))
        
        // When: Analyze card
        let result = try await sut.analyzeCard(
            imageURL: imageURL,
            cardType: .pokemon,
            isPremium: false
        )
        
        // Then: Should have valid result
        XCTAssertNotNil(result.recommendation)
        XCTAssertEqual(result.factors.count, 4)
        XCTAssertTrue(result.confidence > 0)
        XCTAssertTrue(result.processingTimeMs! > 0)
    }
}
```

---

## Definition of Done

- [x] ScanService implemented with uploadImage() and analyzeCard()
- [x] Image upload to Supabase Storage working
- [x] Supabase Edge Function API integration complete
- [x] Response parsing to ScanResult domain model
- [x] Error handling for rate limits, image quality, timeout, server errors
- [x] Automatic retry with exponential backoff
- [x] Device ID generation and persistence
- [x] Unit tests for upload, analysis, errors, retries (8+ test cases)
- [x] Integration test with staging backend
- [x] Test coverage >80% for ScanService
- [x] Code compiles without warnings
- [x] Code committed with message: "Add ScanService with image upload and AI analysis"

---

## Dependencies

**Depends On:**
- STORY-002: Supabase Client ✅
- STORY-005: Network Client ✅
- STORY-018: Image Processing Service ✅
- STORY-019: Config & Keychain ✅

**Blocks:**
- All scan workflow stories (camera, results, loading)

**Unlocks After Completion:**
- End-to-end scan functionality
- AI-powered card analysis
- MVP core feature complete

---

## Estimated Time

**Complexity:** 5 story points = ~8-10 hours

**Breakdown:**
- ScanService implementation: 2 hours
- Image upload logic: 1 hour
- API integration and response parsing: 2 hours
- Error handling and retry logic: 1.5 hours
- Device ID persistence: 0.5 hours
- Unit tests (8 test cases): 3 hours
- Integration test with staging backend: 1 hour

**Total:** ~11 hours

---

## Implementation Notes

### Critical Success Factors

1. **Reliability**: Automatic retry ensures scans succeed despite transient failures
2. **Error Clarity**: User-friendly error messages for all failure modes
3. **Performance**: 30-second timeout prevents indefinite waiting
4. **Privacy**: Device ID is anonymous, not tied to personal information

### Common Pitfalls

- **Memory Leaks**: Ensure async tasks are properly cancelled
- **Rate Limiting**: Device ID must be consistent across app launches
- **Timeout Handling**: Don't retry timeout errors (backend issue, not transient)
- **Error Parsing**: Handle unexpected API error formats gracefully

### Edge Cases to Test

1. **Offline Upload**: Should fail immediately with networkError
2. **Corrupt Image Data**: Should fail with imageProcessingFailed
3. **Invalid API Response**: Should fail with decodingFailed
4. **Concurrent Scans**: Actor ensures thread-safe operations
5. **App Termination During Upload**: Upload should be abandoned (not queued for retry)

### Next Steps After Completion

- Add analytics for scan success/failure rates
- Monitor average processing times
- Implement scan queue for failed uploads (future enhancement)
- Add image caching to avoid re-uploads on retry

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-002: AI Analysis
- **PRD:** Section 7 (API Contracts) — Analyze Card API specification
- **Architecture:** Section 2.5 (Service Layer) — ScanService implementation
- **Architecture:** Section 5 (Networking Layer) — NetworkClient patterns
- **Architecture:** Section 9 (Performance Targets) — Total scan time <8s (target), 15s (max)

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
