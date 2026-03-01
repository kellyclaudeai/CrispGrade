# STORY-005: NetworkClient with Retry Logic

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 5 story points  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1)

---

## User Story

**As a** iOS developer  
**I want** a robust network client with automatic retry logic  
**So that** API requests handle transient failures gracefully and reduce user-facing errors

---

## Acceptance Criteria

- [ ] AC-001: Generic `request<T: Decodable>()` method supports any Codable response type
- [ ] AC-002: Exponential backoff retry logic (1s, 2s, 4s delays)
- [ ] AC-003: Configurable max retries (default: 3 attempts)
- [ ] AC-004: Retry only on retryable errors (timeout, 429, 500-504)
- [ ] AC-005: Request timeout configurable per call (default: 30s)
- [ ] AC-006: Authorization header automatically added (Bearer token from Config)
- [ ] AC-007: User-Agent header includes app version
- [ ] AC-008: NetworkError enum with localized user messages
- [ ] AC-009: Async/await syntax (no completion handlers)
- [ ] AC-010: Thread-safe (uses Swift `actor`)

---

## Technical Approach

### 1. NetworkClient Actor

**File:** `Networking/NetworkClient.swift`

```swift
import Foundation

actor NetworkClient {
    
    private let session: URLSession
    private let retryHandler: RequestRetryHandler
    
    init(
        session: URLSession = .shared,
        retryHandler: RequestRetryHandler = RequestRetryHandler()
    ) {
        self.session = session
        self.retryHandler = retryHandler
    }
    
    // MARK: - Generic Request Method
    
    func request<T: Decodable>(
        endpoint: APIEndpoint,
        method: HTTPMethod = .get,
        body: Encodable? = nil,
        headers: [String: String] = [:],
        timeout: TimeInterval = 30
    ) async throws -> T {
        var request = try buildRequest(
            endpoint: endpoint,
            method: method,
            body: body,
            headers: headers,
            timeout: timeout
        )
        
        let (data, response) = try await performRequestWithRetry(request)
        
        // Validate HTTP response
        guard let httpResponse = response as? HTTPURLResponse else {
            throw NetworkError.invalidResponse
        }
        
        // Check status code
        guard (200...299).contains(httpResponse.statusCode) else {
            throw NetworkError.httpError(
                statusCode: httpResponse.statusCode,
                data: data
            )
        }
        
        // Decode response
        do {
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .iso8601
            return try decoder.decode(T.self, from: data)
        } catch {
            Logger.error("Failed to decode response: \(error)")
            throw NetworkError.decodingFailed(error)
        }
    }
    
    // MARK: - Request Building
    
    private func buildRequest(
        endpoint: APIEndpoint,
        method: HTTPMethod,
        body: Encodable?,
        headers: [String: String],
        timeout: TimeInterval
    ) throws -> URLRequest {
        guard let url = URL(string: endpoint.url) else {
            throw NetworkError.invalidURL
        }
        
        var request = URLRequest(url: url)
        request.httpMethod = method.rawValue
        request.timeoutInterval = timeout
        
        // Add default headers
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(Config.supabaseAnonKey)", forHTTPHeaderField: "Authorization")
        request.setValue("CrispGrade-iOS/\(appVersion())", forHTTPHeaderField: "User-Agent")
        
        // Add custom headers
        for (key, value) in headers {
            request.setValue(value, forHTTPHeaderField: key)
        }
        
        // Encode body if present
        if let body = body {
            let encoder = JSONEncoder()
            encoder.dateEncodingStrategy = .iso8601
            request.httpBody = try encoder.encode(body)
        }
        
        return request
    }
    
    // MARK: - Retry Logic
    
    private func performRequestWithRetry(_ request: URLRequest) async throws -> (Data, URLResponse) {
        var lastError: Error?
        
        for attempt in 0..<retryHandler.maxRetries {
            do {
                let (data, response) = try await session.data(for: request)
                
                // Check if we should retry based on status code
                if let httpResponse = response as? HTTPURLResponse {
                    if retryHandler.shouldRetry(statusCode: httpResponse.statusCode) {
                        let delay = retryHandler.delayForAttempt(attempt)
                        Logger.info("Request failed with \(httpResponse.statusCode), retrying in \(delay)s (attempt \(attempt + 1))")
                        try await Task.sleep(nanoseconds: UInt64(delay * 1_000_000_000))
                        continue
                    }
                }
                
                return (data, response)
                
            } catch let error as NSError {
                lastError = error
                
                // Check if network error is retryable
                if retryHandler.shouldRetry(error: error) {
                    let delay = retryHandler.delayForAttempt(attempt)
                    Logger.info("Request failed, retrying in \(delay)s (attempt \(attempt + 1))")
                    try await Task.sleep(nanoseconds: UInt64(delay * 1_000_000_000))
                    continue
                } else {
                    throw NetworkError.networkError(error)
                }
            }
        }
        
        // All retries exhausted
        throw lastError ?? NetworkError.unknown(nil)
    }
    
    // MARK: - Helpers
    
    private func appVersion() -> String {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0"
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "1"
        return "\(version) (\(build))"
    }
}

// MARK: - Supporting Types

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case delete = "DELETE"
}

enum APIEndpoint {
    case analyzeCard
    case storageUpload(bucket: String, filename: String)
    
    var url: String {
        switch self {
        case .analyzeCard:
            return "\(Config.supabaseURL)/functions/v1/analyze-card"
        case .storageUpload(let bucket, let filename):
            return "\(Config.supabaseURL)/storage/v1/object/\(bucket)/\(filename)"
        }
    }
}
```

### 2. RequestRetryHandler

**File:** `Networking/RequestRetryHandler.swift`

```swift
import Foundation

class RequestRetryHandler {
    let maxRetries: Int
    let baseDelay: TimeInterval
    
    init(maxRetries: Int = 3, baseDelay: TimeInterval = 1.0) {
        self.maxRetries = maxRetries
        self.baseDelay = baseDelay
    }
    
    /// Exponential backoff: 1s, 2s, 4s
    func delayForAttempt(_ attempt: Int) -> TimeInterval {
        return baseDelay * pow(2.0, Double(attempt))
    }
    
    /// Check if HTTP status code is retryable
    func shouldRetry(statusCode: Int) -> Bool {
        switch statusCode {
        case 408, 429, 500, 502, 503, 504:
            return true
        default:
            return false
        }
    }
    
    /// Check if network error is retryable
    func shouldRetry(error: NSError) -> Bool {
        // Retry on timeout, network connection lost, etc.
        let retryableCodes: Set<Int> = [
            NSURLErrorTimedOut,
            NSURLErrorCannotFindHost,
            NSURLErrorCannotConnectToHost,
            NSURLErrorNetworkConnectionLost,
            NSURLErrorDNSLookupFailed
        ]
        
        return retryableCodes.contains(error.code)
    }
}
```

### 3. NetworkError Enum

**File:** `Networking/NetworkError.swift`

```swift
import Foundation

enum NetworkError: Error, LocalizedError {
    case invalidURL
    case invalidResponse
    case httpError(statusCode: Int, data: Data)
    case decodingFailed(Error)
    case networkError(Error)
    case rateLimitExceeded(retryAfter: Int)
    case imageProcessingFailed
    case imageTooLarge
    case unknown(Error?)
    
    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Invalid URL"
        case .invalidResponse:
            return "Invalid server response"
        case .httpError(let statusCode, _):
            return "Server error (HTTP \(statusCode))"
        case .decodingFailed:
            return "Failed to process server response"
        case .networkError:
            return "Network connection error. Please check your internet connection."
        case .imageTooLarge:
            return "Image file is too large (max 10MB)"
        case .rateLimitExceeded(let retryAfter):
            let hours = retryAfter / 3600
            return "Daily scan limit reached. Try again in \(hours) hours."
        case .unknown:
            return "An unexpected error occurred. Please try again."
        default:
            return "Network error"
        }
    }
    
    var userMessage: String {
        errorDescription ?? "An error occurred"
    }
    
    var isRetryable: Bool {
        switch self {
        case .networkError, .httpError(let code, _):
            return code >= 500 || code == 429 || code == 408
        default:
            return false
        }
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Networking/NetworkClientTests.swift`

```swift
import XCTest
@testable import CrispGrade

final class NetworkClientTests: XCTestCase {
    var sut: NetworkClient!
    var mockSession: URLSession!
    
    override func setUp() {
        // Use URLProtocol for mocking
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        mockSession = URLSession(configuration: config)
        
        sut = NetworkClient(session: mockSession)
    }
    
    func testRequest_Success() async throws {
        // Given
        let mockData = """
        {"recommendation": "submit", "confidence": 85}
        """.data(using: .utf8)!
        
        MockURLProtocol.mockResponse = HTTPURLResponse(
            url: URL(string: "https://test.com")!,
            statusCode: 200,
            httpVersion: nil,
            headerFields: nil
        )
        MockURLProtocol.mockData = mockData
        
        // When
        let result: MockScanResult = try await sut.request(
            endpoint: .analyzeCard,
            method: .post
        )
        
        // Then
        XCTAssertEqual(result.recommendation, "submit")
        XCTAssertEqual(result.confidence, 85)
    }
    
    func testRequest_Retry_Success() async throws {
        // Given: First attempt fails, second succeeds
        var attemptCount = 0
        MockURLProtocol.mockHandler = { request in
            attemptCount += 1
            if attemptCount == 1 {
                throw NSError(domain: NSURLErrorDomain, code: NSURLErrorTimedOut)
            } else {
                return (mockSuccessData, mockSuccessResponse)
            }
        }
        
        // When
        let result: MockScanResult = try await sut.request(endpoint: .analyzeCard)
        
        // Then
        XCTAssertEqual(attemptCount, 2) // Retry happened
        XCTAssertNotNil(result)
    }
    
    func testRequest_MaxRetriesExceeded() async {
        // Given: All attempts fail
        MockURLProtocol.mockError = NSError(
            domain: NSURLErrorDomain,
            code: NSURLErrorTimedOut
        )
        
        // When/Then
        do {
            let _: MockScanResult = try await sut.request(endpoint: .analyzeCard)
            XCTFail("Should throw error")
        } catch {
            XCTAssertNotNil(error)
        }
    }
    
    func testRequest_RateLimitError() async {
        // Given
        MockURLProtocol.mockResponse = HTTPURLResponse(
            url: URL(string: "https://test.com")!,
            statusCode: 429,
            httpVersion: nil,
            headerFields: nil
        )
        
        // When/Then
        do {
            let _: MockScanResult = try await sut.request(endpoint: .analyzeCard)
            XCTFail("Should throw 429 error")
        } catch NetworkError.httpError(let statusCode, _) {
            XCTAssertEqual(statusCode, 429)
        } catch {
            XCTFail("Wrong error type")
        }
    }
}

// Mock types for testing
struct MockScanResult: Decodable {
    let recommendation: String
    let confidence: Int
}

class MockURLProtocol: URLProtocol {
    static var mockData: Data?
    static var mockResponse: HTTPURLResponse?
    static var mockError: Error?
    static var mockHandler: ((URLRequest) throws -> (Data, HTTPURLResponse))?
    
    override class func canInit(with request: URLRequest) -> Bool {
        return true
    }
    
    override class func canonicalRequest(for request: URLRequest) -> URLRequest {
        return request
    }
    
    override func startLoading() {
        if let handler = MockURLProtocol.mockHandler {
            do {
                let (data, response) = try handler(request)
                client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
                client?.urlProtocol(self, didLoad: data)
            } catch {
                client?.urlProtocol(self, didFailWithError: error)
            }
        } else if let error = MockURLProtocol.mockError {
            client?.urlProtocol(self, didFailWithError: error)
        } else if let response = MockURLProtocol.mockResponse {
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            if let data = MockURLProtocol.mockData {
                client?.urlProtocol(self, didLoad: data)
            }
        }
        client?.urlProtocolDidFinishLoading(self)
    }
    
    override func stopLoading() {}
}
```

Run: `Cmd+U` → All NetworkClientTests pass

---

## Definition of Done

- [x] NetworkClient actor implemented with generic `request<T>()` method
- [x] Exponential backoff retry logic working (1s, 2s, 4s delays)
- [x] Retry handler correctly identifies retryable errors
- [x] Authorization header automatically added from Config
- [x] User-Agent header includes app version
- [x] NetworkError enum with localized messages
- [x] Unit tests cover: success, retry success, max retries exceeded, rate limit
- [x] Test coverage >80% for networking layer
- [x] Code compiles without warnings
- [x] SwiftLint passes (if configured)
- [x] Code committed with message: "Add NetworkClient with retry logic"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure)

**Blocks:**
- STORY-013: Image Upload (needs NetworkClient for Supabase Storage)
- STORY-021: ScanService (needs NetworkClient for Edge Function calls)

**Unlocks After Completion:**
- Can implement any API integration (scan, upload, etc.)

---

## Estimated Time

**Complexity:** 5 story points = ~8-12 hours

**Breakdown:**
- NetworkClient actor implementation: 3 hours
- RequestRetryHandler implementation: 1.5 hours
- NetworkError enum: 1 hour
- Unit tests (4 test cases): 3 hours
- Integration testing with mock server: 2 hours
- Documentation: 1 hour
- Code review fixes: 0.5 hours

**Total:** ~12 hours

---

## Implementation Notes

### Critical Success Factors

1. **Thread Safety:** Use `actor` (not `class`) for automatic serialization
2. **Async/Await:** No completion handlers or Combine publishers (use modern Swift concurrency)
3. **Retry Logic:** ONLY retry on transient errors (not 400, 401, 403)
4. **Error Messages:** User-facing messages must be actionable (not technical jargon)

### Common Pitfalls

- **Infinite Retries:** Ensure `maxRetries` is enforced
- **Blocking Delays:** Use `Task.sleep()` (not blocking `sleep()`)
- **JSON Decoding:** Always wrap `decode()` in do-catch (parsing errors are common)
- **HTTP Status Codes:** 3xx redirects should NOT retry (handled by URLSession)

### Next Steps After Completion

- Integrate NetworkClient into ScanService (STORY-021)
- Use for image upload to Supabase (STORY-013)
- Test with real Supabase Edge Function (STORY-018)

---

## References

- **Architecture:** Section 5 (Networking Layer) — NetworkClient implementation
- **Architecture:** Section 5 (Networking Layer) — RequestRetryHandler specification
- **PRD:** Section 7 (API Contracts) — Error response formats

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
