# STORY-007: Logger Utility

**Status:** CREATED  
**Priority:** P1 (High)  
**Complexity:** 1 story point  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1)

---

## User Story

**As a** developer  
**I want** a centralized logging utility with severity levels  
**So that** I can debug issues and monitor app behavior in development and production

---

## Acceptance Criteria

- [ ] AC-001: Logger supports levels: debug, info, warning, error
- [ ] AC-002: Logs include timestamp, level, and message
- [ ] AC-003: Debug logs only appear in Debug builds (not Release)
- [ ] AC-004: Error logs always appear (even in Release)
- [ ] AC-005: Clean, readable console output
- [ ] AC-006: Static methods for easy access (Logger.info(), Logger.error(), etc.)

---

## Technical Approach

**File:** `Utilities/Logger.swift`

```swift
import Foundation
import OSLog

enum Logger {
    private static let subsystem = Bundle.main.bundleIdentifier ?? "com.crispgrade.CrispGrade"
    
    // MARK: - Log Levels
    
    static func debug(_ message: String, file: String = #file, function: String = #function, line: Int = #line) {
        #if DEBUG
        log(level: .debug, message: message, file: file, function: function, line: line)
        #endif
    }
    
    static func info(_ message: String, file: String = #file, function: String = #function, line: Int = #line) {
        log(level: .info, message: message, file: file, function: function, line: line)
    }
    
    static func warning(_ message: String, file: String = #file, function: String = #function, line: Int = #line) {
        log(level: .warning, message: message, file: file, function: function, line: line)
    }
    
    static func error(_ message: String, file: String = #file, function: String = #function, line: Int = #line) {
        log(level: .error, message: message, file: file, function: function, line: line)
    }
    
    // MARK: - Internal Implementation
    
    private static func log(level: LogLevel, message: String, file: String, function: String, line: Int) {
        let fileName = (file as NSString).lastPathComponent
        let timestamp = ISO8601DateFormatter().string(from: Date())
        let logMessage = "[\(timestamp)] [\(level.emoji) \(level.rawValue.uppercased())] [\(fileName):\(line)] \(function) - \(message)"
        
        print(logMessage)
        
        // Also log to OSLog for Console.app viewing
        let osLog = OSLog(subsystem: subsystem, category: level.category)
        os_log("%{public}@", log: osLog, type: level.osLogType, message)
    }
    
    private enum LogLevel: String {
        case debug
        case info
        case warning
        case error
        
        var emoji: String {
            switch self {
            case .debug: return "🔍"
            case .info: return "ℹ️"
            case .warning: return "⚠️"
            case .error: return "❌"
            }
        }
        
        var category: String {
            rawValue
        }
        
        var osLogType: OSLogType {
            switch self {
            case .debug: return .debug
            case .info: return .info
            case .warning: return .default
            case .error: return .error
            }
        }
    }
}
```

---

## Usage Examples

```swift
// Debug logging (only in Debug builds)
Logger.debug("Camera session started")

// Info logging
Logger.info("User tapped Scan Card button")

// Warning logging
Logger.warning("Scan count approaching limit: 2/3")

// Error logging (always appears, even in Release)
Logger.error("Failed to upload image: \(error.localizedDescription)")
```

---

## Test Requirements

**Manual Testing:**
1. Add Logger calls in various files
2. Run in Debug → Verify debug logs appear
3. Run in Release → Verify debug logs DO NOT appear
4. Verify error logs appear in both Debug and Release

---

## Definition of Done

- [x] Logger enum implemented with 4 levels
- [x] Debug logs only in Debug builds
- [x] Clean console output with timestamps and emojis
- [x] OSLog integration for Console.app viewing
- [x] Usage examples documented
- [x] Code committed with message: "Add Logger utility"

---

## Dependencies

**Depends On:** STORY-001 (Xcode Project Setup)  
**Blocks:** None (nice-to-have, used throughout codebase)

---

## Estimated Time

**Complexity:** 1 story point = ~1-2 hours

---

**Created:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
