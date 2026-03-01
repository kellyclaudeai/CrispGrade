# STORY-006: Config & Keychain Service

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 2 story points  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1)

---

## User Story

**As a** iOS developer  
**I want** secure configuration management with Keychain storage  
**So that** API keys and environment settings are protected and easily configurable across Debug/Release/Beta builds

---

## Acceptance Criteria

- [ ] AC-001: Config.swift provides static access to Supabase URL and anon key
- [ ] AC-002: KeychainService.swift securely stores and retrieves sensitive strings
- [ ] AC-003: Support Debug, Release, and Beta environment configurations
- [ ] AC-004: Automatic initialization on first app launch
- [ ] AC-005: Keychain storage uses iOS Security framework (not UserDefaults)
- [ ] AC-006: Config values never hardcoded in code (read from Keychain)
- [ ] AC-007: Environment-specific values configurable via Xcode build schemes
- [ ] AC-008: Keychain errors handled gracefully (return nil on failure)
- [ ] AC-009: Thread-safe (multiple reads don't cause race conditions)
- [ ] AC-010: Unit tests cover save, get, delete, and update operations

---

## Technical Approach

### 1. KeychainService

**File:** `Core/Services/KeychainService.swift`

```swift
import Security
import Foundation

/// Secure storage for sensitive configuration values using iOS Keychain
class KeychainService {
    
    // MARK: - Key Definitions
    
    enum Key: String {
        case supabaseURL
        case supabaseAnonKey
        
        var account: String {
            return "com.crispgrade.\(self.rawValue)"
        }
    }
    
    // MARK: - Public API
    
    /// Save a string value to Keychain
    /// - Parameters:
    ///   - value: String to store
    ///   - key: Key identifier
    /// - Returns: True if save succeeded, false otherwise
    @discardableResult
    static func save(_ value: String, for key: Key) -> Bool {
        guard let data = value.data(using: .utf8) else {
            Logger.error("Failed to encode string for key: \(key.rawValue)")
            return false
        }
        
        // Delete existing item first (to avoid duplicate errors)
        delete(key)
        
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.account,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
        ]
        
        let status = SecItemAdd(query as CFDictionary, nil)
        
        if status == errSecSuccess {
            Logger.info("Saved value to Keychain for key: \(key.rawValue)")
            return true
        } else {
            Logger.error("Failed to save to Keychain: \(status)")
            return false
        }
    }
    
    /// Retrieve a string value from Keychain
    /// - Parameter key: Key identifier
    /// - Returns: String value if found, nil otherwise
    static func get(_ key: Key) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        guard status == errSecSuccess,
              let data = result as? Data,
              let string = String(data: data, encoding: .utf8) else {
            if status != errSecItemNotFound {
                Logger.error("Failed to read from Keychain: \(status)")
            }
            return nil
        }
        
        return string
    }
    
    /// Delete a value from Keychain
    /// - Parameter key: Key identifier
    /// - Returns: True if deletion succeeded or item didn't exist, false on error
    @discardableResult
    static func delete(_ key: Key) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.account
        ]
        
        let status = SecItemDelete(query as CFDictionary)
        
        // Success if deleted or item didn't exist
        if status == errSecSuccess || status == errSecItemNotFound {
            return true
        } else {
            Logger.error("Failed to delete from Keychain: \(status)")
            return false
        }
    }
    
    /// Update an existing Keychain value
    /// - Parameters:
    ///   - value: New string value
    ///   - key: Key identifier
    /// - Returns: True if update succeeded, false otherwise
    @discardableResult
    static func update(_ value: String, for key: Key) -> Bool {
        guard let data = value.data(using: .utf8) else {
            return false
        }
        
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.account
        ]
        
        let attributes: [String: Any] = [
            kSecValueData as String: data
        ]
        
        let status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        
        // If item doesn't exist, create it
        if status == errSecItemNotFound {
            return save(value, for: key)
        }
        
        return status == errSecSuccess
    }
    
    /// Delete all CrispGrade keychain items (for testing/reset)
    static func deleteAll() {
        for key in [Key.supabaseURL, Key.supabaseAnonKey] {
            delete(key)
        }
        Logger.info("Deleted all Keychain items")
    }
}
```

---

### 2. Config.swift

**File:** `Core/Config.swift`

```swift
import Foundation

/// Centralized configuration for environment-specific settings
struct Config {
    
    // MARK: - Environment Detection
    
    enum Environment {
        case debug
        case beta
        case release
        
        static var current: Environment {
            #if DEBUG
            return .debug
            #elseif BETA
            return .beta
            #else
            return .release
            #endif
        }
    }
    
    // MARK: - Supabase Configuration
    
    /// Supabase project URL
    static var supabaseURL: String {
        if let url = KeychainService.get(.supabaseURL), !url.isEmpty {
            return url
        }
        
        // Fallback for testing (never commit real URLs!)
        Logger.warning("Supabase URL not found in Keychain")
        return ""
    }
    
    /// Supabase anonymous API key
    static var supabaseAnonKey: String {
        if let key = KeychainService.get(.supabaseAnonKey), !key.isEmpty {
            return key
        }
        
        Logger.warning("Supabase anon key not found in Keychain")
        return ""
    }
    
    // MARK: - Environment-Specific Settings
    
    /// API timeout (seconds)
    static var apiTimeout: TimeInterval {
        switch Environment.current {
        case .debug:
            return 60 // Longer timeout for debugging
        case .beta, .release:
            return 30
        }
    }
    
    /// Enable verbose logging
    static var verboseLogging: Bool {
        return Environment.current == .debug
    }
    
    /// Maximum image upload size (bytes)
    static var maxImageSize: Int {
        return 10 * 1024 * 1024 // 10 MB
    }
    
    /// Supabase storage bucket name
    static var storageBucket: String {
        return "card-images"
    }
    
    // MARK: - App Information
    
    /// App version (from Info.plist)
    static var appVersion: String {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0"
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "1"
        return "\(version) (\(build))"
    }
    
    /// App bundle identifier
    static var bundleIdentifier: String {
        return Bundle.main.bundleIdentifier ?? "com.crispgrade.app"
    }
    
    // MARK: - Initialization
    
    /// Initialize configuration on first launch
    /// Call this in App.init() before any other code runs
    static func initialize() {
        // Check if already initialized
        if KeychainService.get(.supabaseURL) != nil {
            Logger.info("Config already initialized")
            return
        }
        
        // Set default values (replace with your actual values)
        let defaultURL = getDefaultSupabaseURL()
        let defaultKey = getDefaultSupabaseKey()
        
        if !defaultURL.isEmpty {
            KeychainService.save(defaultURL, for: .supabaseURL)
            Logger.info("Initialized Supabase URL")
        }
        
        if !defaultKey.isEmpty {
            KeychainService.save(defaultKey, for: .supabaseAnonKey)
            Logger.info("Initialized Supabase anon key")
        }
    }
    
    /// Reset configuration (delete all keys)
    /// Useful for testing and debugging
    static func reset() {
        KeychainService.deleteAll()
        Logger.info("Config reset complete")
    }
    
    // MARK: - Private Helpers
    
    /// Get default Supabase URL from environment or build config
    private static func getDefaultSupabaseURL() -> String {
        // Option 1: Read from Info.plist
        if let url = Bundle.main.object(forInfoDictionaryKey: "SupabaseURL") as? String {
            return url
        }
        
        // Option 2: Environment-specific hardcoded values (for initial setup only)
        switch Environment.current {
        case .debug:
            return "https://your-project.supabase.co" // TODO: Replace with actual URL
        case .beta:
            return "https://your-project-beta.supabase.co" // TODO: Replace with beta URL
        case .release:
            return "https://your-project.supabase.co" // TODO: Replace with production URL
        }
    }
    
    /// Get default Supabase anon key from environment or build config
    private static func getDefaultSupabaseKey() -> String {
        // Option 1: Read from Info.plist
        if let key = Bundle.main.object(forInfoDictionaryKey: "SupabaseAnonKey") as? String {
            return key
        }
        
        // Option 2: Read from .xcconfig file (recommended for team projects)
        // Create Debug.xcconfig, Beta.xcconfig, Release.xcconfig with:
        // SUPABASE_ANON_KEY = your_key_here
        // Then reference in Info.plist: $(SUPABASE_ANON_KEY)
        
        // Option 3: Return empty (force manual configuration)
        return ""
    }
}
```

---

### 3. App Initialization

**File:** `CrispGradeApp.swift`

```swift
import SwiftUI

@main
struct CrispGradeApp: App {
    
    init() {
        // Initialize configuration before any other code runs
        Config.initialize()
        
        // Log environment info
        Logger.info("CrispGrade \(Config.appVersion) starting in \(Config.Environment.current) mode")
        Logger.info("Supabase URL configured: \(!Config.supabaseURL.isEmpty)")
    }
    
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
```

---

### 4. Configuration Setup Guide

**File:** `CONFIGURATION.md` (root of project)

```markdown
# CrispGrade Configuration Guide

## Initial Setup

### 1. Supabase Configuration

Add your Supabase project details to the app:

**Option A: Info.plist (Quick Start)**

1. Open `Info.plist`
2. Add keys:
   - `SupabaseURL` = `https://your-project.supabase.co`
   - `SupabaseAnonKey` = `your_anon_key_here`

**Option B: Xcode Build Configurations (Recommended)**

1. Create `.xcconfig` files:
   - `Debug.xcconfig`
   - `Beta.xcconfig`
   - `Release.xcconfig`

2. Add to each:
   ```
   SUPABASE_URL = https://your-project.supabase.co
   SUPABASE_ANON_KEY = your_anon_key_here
   ```

3. In Info.plist:
   - `SupabaseURL` = `$(SUPABASE_URL)`
   - `SupabaseAnonKey` = `$(SUPABASE_ANON_KEY)`

4. Set build configurations in Xcode:
   - Project → Info → Configurations
   - Assign each config file to its scheme

### 2. Verify Configuration

Run the app in Debug mode and check logs:

```
✅ Config already initialized
✅ Supabase URL configured: true
```

### 3. Security Notes

- **Never commit** `.xcconfig` files with real keys to version control
- Add to `.gitignore`: `*.xcconfig`
- Share template files (with placeholder values) for team members
- Keychain storage is encrypted and survives app updates

## Changing Configuration

### Update Supabase URL

```swift
KeychainService.update("https://new-url.supabase.co", for: .supabaseURL)
```

### Reset All Configuration

```swift
Config.reset() // Deletes all Keychain values
```

## Troubleshooting

**Issue:** "Supabase URL not found in Keychain"

- Config.initialize() not called in App.init()
- Check Info.plist for correct keys
- Verify .xcconfig files are assigned to build schemes

**Issue:** API calls failing with 401 Unauthorized

- Anon key is incorrect or expired
- Update key in Keychain: `KeychainService.update(newKey, for: .supabaseAnonKey)`
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Core/KeychainServiceTests.swift`

```swift
import XCTest
@testable import CrispGrade

final class KeychainServiceTests: XCTestCase {
    
    override func setUp() {
        super.setUp()
        // Clean slate for each test
        KeychainService.deleteAll()
    }
    
    override func tearDown() {
        KeychainService.deleteAll()
        super.tearDown()
    }
    
    func testSaveAndGet() {
        // Given
        let testValue = "https://test.supabase.co"
        
        // When
        let saveResult = KeychainService.save(testValue, for: .supabaseURL)
        let retrievedValue = KeychainService.get(.supabaseURL)
        
        // Then
        XCTAssertTrue(saveResult)
        XCTAssertEqual(retrievedValue, testValue)
    }
    
    func testGetNonExistentKey() {
        // When
        let value = KeychainService.get(.supabaseURL)
        
        // Then
        XCTAssertNil(value)
    }
    
    func testUpdate() {
        // Given
        KeychainService.save("old_value", for: .supabaseAnonKey)
        
        // When
        let updateResult = KeychainService.update("new_value", for: .supabaseAnonKey)
        let retrievedValue = KeychainService.get(.supabaseAnonKey)
        
        // Then
        XCTAssertTrue(updateResult)
        XCTAssertEqual(retrievedValue, "new_value")
    }
    
    func testDelete() {
        // Given
        KeychainService.save("test_value", for: .supabaseURL)
        
        // When
        let deleteResult = KeychainService.delete(.supabaseURL)
        let retrievedValue = KeychainService.get(.supabaseURL)
        
        // Then
        XCTAssertTrue(deleteResult)
        XCTAssertNil(retrievedValue)
    }
    
    func testDeleteAll() {
        // Given
        KeychainService.save("url", for: .supabaseURL)
        KeychainService.save("key", for: .supabaseAnonKey)
        
        // When
        KeychainService.deleteAll()
        
        // Then
        XCTAssertNil(KeychainService.get(.supabaseURL))
        XCTAssertNil(KeychainService.get(.supabaseAnonKey))
    }
    
    func testSaveEmptyString() {
        // When
        let result = KeychainService.save("", for: .supabaseURL)
        let value = KeychainService.get(.supabaseURL)
        
        // Then
        XCTAssertTrue(result)
        XCTAssertEqual(value, "")
    }
}
```

**File:** `Tests/CrispGradeTests/Core/ConfigTests.swift`

```swift
import XCTest
@testable import CrispGrade

final class ConfigTests: XCTestCase {
    
    override func setUp() {
        super.setUp()
        KeychainService.deleteAll()
    }
    
    override func tearDown() {
        KeychainService.deleteAll()
        super.tearDown()
    }
    
    func testSupabaseURLFromKeychain() {
        // Given
        let testURL = "https://test.supabase.co"
        KeychainService.save(testURL, for: .supabaseURL)
        
        // When
        let url = Config.supabaseURL
        
        // Then
        XCTAssertEqual(url, testURL)
    }
    
    func testSupabaseAnonKeyFromKeychain() {
        // Given
        let testKey = "test_anon_key_12345"
        KeychainService.save(testKey, for: .supabaseAnonKey)
        
        // When
        let key = Config.supabaseAnonKey
        
        // Then
        XCTAssertEqual(key, testKey)
    }
    
    func testAppVersion() {
        // When
        let version = Config.appVersion
        
        // Then
        XCTAssertFalse(version.isEmpty)
        XCTAssertTrue(version.contains("(")) // Format: "1.0 (1)"
    }
    
    func testEnvironmentDetection() {
        // When
        let env = Config.Environment.current
        
        // Then
        #if DEBUG
        XCTAssertEqual(env, .debug)
        #else
        XCTAssertEqual(env, .release)
        #endif
    }
    
    func testAPITimeoutByEnvironment() {
        // When
        let timeout = Config.apiTimeout
        
        // Then
        #if DEBUG
        XCTAssertEqual(timeout, 60)
        #else
        XCTAssertEqual(timeout, 30)
        #endif
    }
    
    func testConfigReset() {
        // Given
        KeychainService.save("test_url", for: .supabaseURL)
        KeychainService.save("test_key", for: .supabaseAnonKey)
        
        // When
        Config.reset()
        
        // Then
        XCTAssertNil(KeychainService.get(.supabaseURL))
        XCTAssertNil(KeychainService.get(.supabaseAnonKey))
    }
}
```

Run: `Cmd+U` → All tests pass

---

## Definition of Done

- [x] KeychainService.swift implemented with save, get, delete, update methods
- [x] Config.swift provides static access to Supabase URL and anon key
- [x] Support for Debug, Release, Beta environments
- [x] Config.initialize() called in App.init()
- [x] Keychain uses iOS Security framework (not UserDefaults)
- [x] CONFIGURATION.md guide created for team setup
- [x] Unit tests cover all Keychain operations (80%+ coverage)
- [x] Config tests verify environment detection and value retrieval
- [x] Code compiles without warnings
- [x] Code committed with message: "Add Config and KeychainService for secure configuration"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need project structure and Info.plist)

**Blocks:**
- STORY-005: NetworkClient (needs Config for API keys)
- STORY-013: Image Upload (needs Config for Supabase URL)
- STORY-021: ScanService (needs Config for Edge Function endpoint)

**Unlocks After Completion:**
- All networking and API integration stories can proceed
- Environment-specific builds (Debug/Beta/Release) are configurable

---

## Estimated Time

**Complexity:** 2 story points = ~3-4 hours

**Breakdown:**
- KeychainService.swift implementation: 1.5 hours
- Config.swift implementation: 1 hour
- App initialization integration: 0.5 hours
- CONFIGURATION.md guide: 0.5 hours
- Unit tests (Keychain + Config): 1.5 hours
- Testing with real Keychain on device: 0.5 hours

**Total:** ~5 hours (buffer for Keychain quirks)

---

## Implementation Notes

### Critical Success Factors

1. **Security First:** Never log actual API keys (only log "configured: true/false")
2. **Error Handling:** Keychain operations can fail (device locked, storage full) → always handle gracefully
3. **First Launch:** Config.initialize() must run before any API calls
4. **Environment Separation:** Debug/Beta/Release should use different Supabase projects if possible

### Common Pitfalls

- **Simulator Keychain:** Keychain persists between app launches in Simulator (unlike UserDefaults reset)
- **Device Keychain:** Keychain survives app uninstall/reinstall (by design) → test deleteAll() carefully
- **Thread Safety:** Keychain operations are thread-safe, but batch operations (deleteAll) need care
- **Empty Strings:** Keychain can store empty strings → check `!value.isEmpty` in Config

### Next Steps After Completion

- Add Keychain keys to `.gitignore` if using .xcconfig approach
- Share CONFIGURATION.md with team for setup instructions
- Test on physical device (Keychain behaves differently than Simulator)

---

## References

- **Architecture:** Section 9 (Security & Privacy) — Keychain storage implementation
- **Architecture:** Section 9 (Security & Privacy) — Config.swift specification
- **PRD:** Section 7 (API Contracts) — Supabase project configuration

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
