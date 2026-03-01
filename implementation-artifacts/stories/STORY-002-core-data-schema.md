# STORY-002: Core Data Schema Implementation

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 3 story points  
**Dependencies:** STORY-001 (Xcode Project Setup)  
**Parallel Status:** PARALLEL_READY (after STORY-001)  
**Phase:** Foundation (Week 1-2)

---

## User Story

**As a** iOS developer  
**I want** a Core Data schema for persisting scan history  
**So that** users can view their past scans and results offline

---

## Acceptance Criteria

- [ ] AC-001: SavedScan Core Data entity defined with all required attributes (id, timestamp, cardType, recommendation, confidence, imageData, factorsJSON, createdAt)
- [ ] AC-002: Indexes created for timestamp (descending), recommendation, and cardType for query performance
- [ ] AC-003: NSManagedObject subclass generated (SavedScan.swift) with type-safe properties
- [ ] AC-004: Relationships configured (none for v1, but extensible for future features)
- [ ] AC-005: Data model version set to "CrispGrade 1.0" for future migrations
- [ ] AC-006: PersistenceController singleton created with preview support
- [ ] AC-007: CRUD operations work (create, read, update, delete) in preview
- [ ] AC-008: Auto-deletion logic scaffold added for free tier (30-day limit)
- [ ] AC-009: Data model compiles and loads in Xcode without errors
- [ ] AC-010: Migration strategy documented for future schema changes

---

## Technical Approach

### 1. Core Data Model Configuration

**File:** `Resources/CrispGrade.xcdatamodeld`

Create `SavedScan` entity in Core Data model editor:

**Entity:** SavedScan

**Attributes:**

| Attribute | Type | Optional | Default | Index | Description |
|-----------|------|----------|---------|-------|-------------|
| `id` | UUID | No | - | - | Unique identifier (primary key) |
| `timestamp` | Date | No | - | Yes (DESC) | When scan was performed |
| `cardType` | String | No | - | Yes | Card type enum raw value |
| `recommendation` | String | No | - | Yes | Recommendation enum raw value |
| `confidence` | Int16 | No | 0 | - | Confidence score 0-100 |
| `imageData` | Binary Data | Yes | - | - | Compressed thumbnail (max 500KB) |
| `factorsJSON` | String | No | "{}" | - | JSON-encoded CardFactor array |
| `createdAt` | Date | No | - | - | Record creation timestamp |

**Indexes:**
1. `timestamp` (descending) → for chronological list
2. `recommendation` → for filtering by submit/maybe/skip
3. `cardType` → for filtering by card type

**Validation Rules:**
- `confidence` range: 0-100
- `imageData` max size: 500KB (enforced in app logic, not Core Data)
- `factorsJSON` must be valid JSON string

---

### 2. NSManagedObject Subclass

**File:** `Models/CoreData/SavedScan+CoreDataClass.swift`

```swift
import Foundation
import CoreData

@objc(SavedScan)
public class SavedScan: NSManagedObject, Identifiable {
    
    // MARK: - Computed Properties
    
    /// Decode factors from JSON string
    var factors: [CardFactor] {
        get {
            guard let data = factorsJSON?.data(using: .utf8),
                  let decoded = try? JSONDecoder().decode([CardFactor].self, from: data) else {
                return []
            }
            return decoded
        }
        set {
            if let encoded = try? JSONEncoder().encode(newValue),
               let jsonString = String(data: encoded, encoding: .utf8) {
                factorsJSON = jsonString
            }
        }
    }
    
    /// Convert to ScanResult model
    func toScanResult() -> ScanResult {
        return ScanResult(
            id: id ?? UUID(),
            timestamp: timestamp ?? Date(),
            imageURL: nil, // Not stored locally
            cardType: CardType(rawValue: cardType ?? "other") ?? .other,
            recommendation: Recommendation(rawValue: recommendation ?? "skip") ?? .skip,
            confidence: Int(confidence),
            factors: factors,
            processingTimeMs: nil
        )
    }
    
    /// Create from ScanResult
    static func from(
        _ result: ScanResult,
        imageData: Data?,
        in context: NSManagedObjectContext
    ) -> SavedScan {
        let saved = SavedScan(context: context)
        saved.id = result.id
        saved.timestamp = result.timestamp
        saved.cardType = result.cardType.rawValue
        saved.recommendation = result.recommendation.rawValue
        saved.confidence = Int16(result.confidence)
        saved.imageData = imageData
        saved.factors = result.factors
        saved.createdAt = Date()
        return saved
    }
}
```

**File:** `Models/CoreData/SavedScan+CoreDataProperties.swift`

```swift
import Foundation
import CoreData

extension SavedScan {
    
    @nonobjc public class func fetchRequest() -> NSFetchRequest<SavedScan> {
        return NSFetchRequest<SavedScan>(entityName: "SavedScan")
    }
    
    @NSManaged public var id: UUID?
    @NSManaged public var timestamp: Date?
    @NSManaged public var cardType: String?
    @NSManaged public var recommendation: String?
    @NSManaged public var confidence: Int16
    @NSManaged public var imageData: Data?
    @NSManaged public var factorsJSON: String?
    @NSManaged public var createdAt: Date?
}

extension SavedScan : Identifiable {
    // Identifiable conformance provided by @objc(SavedScan)
}
```

---

### 3. PersistenceController

**File:** `Core/Persistence/PersistenceController.swift`

```swift
import CoreData

struct PersistenceController {
    
    // MARK: - Singleton
    
    static let shared = PersistenceController()
    
    // MARK: - Preview Support
    
    /// In-memory store for SwiftUI previews
    static var preview: PersistenceController = {
        let result = PersistenceController(inMemory: true)
        let viewContext = result.container.viewContext
        
        // Create 5 sample scans for preview
        for i in 0..<5 {
            let scan = SavedScan(context: viewContext)
            scan.id = UUID()
            scan.timestamp = Date().addingTimeInterval(TimeInterval(-i * 3600 * 24)) // i days ago
            scan.cardType = ["pokemon", "baseball", "basketball"][i % 3]
            scan.recommendation = ["submit", "maybe", "skip"][i % 3]
            scan.confidence = Int16([85, 70, 45][i % 3])
            scan.factorsJSON = """
            [{
                "id": "\(UUID().uuidString)",
                "name": "centering",
                "rating": "excellent",
                "summary": "Well-balanced borders",
                "details": {}
            }]
            """
            scan.createdAt = Date()
        }
        
        do {
            try viewContext.save()
        } catch {
            let nsError = error as NSError
            fatalError("Unresolved error in preview: \(nsError), \(nsError.userInfo)")
        }
        
        return result
    }()
    
    // MARK: - Core Data Stack
    
    let container: NSPersistentContainer
    
    init(inMemory: Bool = false) {
        container = NSPersistentContainer(name: "CrispGrade")
        
        if inMemory {
            container.persistentStoreDescriptions.first?.url = URL(fileURLWithPath: "/dev/null")
        }
        
        // Enable persistent history tracking for future CloudKit sync
        container.persistentStoreDescriptions.first?.setOption(
            true as NSNumber,
            forKey: NSPersistentHistoryTrackingKey
        )
        
        container.loadPersistentStores { storeDescription, error in
            if let error = error as NSError? {
                // Replace this with proper error handling in production
                Logger.error("Core Data store failed to load: \(error), \(error.userInfo)")
                fatalError("Unresolved error \(error), \(error.userInfo)")
            } else {
                Logger.info("Core Data store loaded: \(storeDescription)")
            }
        }
        
        // Enable automatic merging of changes from parent context
        container.viewContext.automaticallyMergesChangesFromParent = true
        container.viewContext.mergePolicy = NSMergeByPropertyObjectTrumpMergePolicy
    }
    
    // MARK: - Save Context
    
    func saveContext() {
        let context = container.viewContext
        if context.hasChanges {
            do {
                try context.save()
                Logger.info("Core Data context saved successfully")
            } catch {
                let nsError = error as NSError
                Logger.error("Failed to save Core Data context: \(nsError), \(nsError.userInfo)")
                // In production, handle this error properly (show alert, retry, etc.)
            }
        }
    }
    
    // MARK: - Background Context
    
    /// Create a background context for performing heavy operations off the main thread
    func newBackgroundContext() -> NSManagedObjectContext {
        let context = container.newBackgroundContext()
        context.mergePolicy = NSMergeByPropertyObjectTrumpMergePolicy
        return context
    }
}

// MARK: - Auto-Deletion Logic (Free Tier)

extension PersistenceController {
    
    /// Delete scans older than 30 days for free users
    /// Called on app launch
    func deleteOldScansIfNeeded(isPremium: Bool) {
        guard !isPremium else {
            Logger.info("Premium user, skipping auto-deletion")
            return
        }
        
        let context = newBackgroundContext()
        context.perform {
            let fetchRequest: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
            
            // Delete scans older than 30 days
            let thirtyDaysAgo = Calendar.current.date(byAdding: .day, value: -30, to: Date())!
            fetchRequest.predicate = NSPredicate(format: "timestamp < %@", thirtyDaysAgo as NSDate)
            
            do {
                let oldScans = try context.fetch(fetchRequest)
                
                if oldScans.isEmpty {
                    Logger.info("No old scans to delete")
                    return
                }
                
                Logger.info("Deleting \(oldScans.count) scans older than 30 days")
                
                for scan in oldScans {
                    context.delete(scan)
                }
                
                try context.save()
                
                Logger.info("Auto-deletion completed: \(oldScans.count) scans removed")
                
            } catch {
                Logger.error("Failed to delete old scans: \(error)")
            }
        }
    }
}
```

---

### 4. Integration with App

**File:** `App/CrispGradeApp.swift` (modification)

```swift
import SwiftUI

@main
struct CrispGradeApp: App {
    let persistenceController = PersistenceController.shared
    
    init() {
        // Check subscription status and clean up old scans
        let isPremium = SubscriptionService().isPremiumUser()
        persistenceController.deleteOldScansIfNeeded(isPremium: isPremium)
    }
    
    var body: some Scene {
        WindowGroup {
            ContentView()
                .environment(\.managedObjectContext, persistenceController.container.viewContext)
        }
    }
}
```

---

### 5. Fetch Request Examples

**File:** `Models/CoreData/SavedScan+Queries.swift`

```swift
import CoreData

extension SavedScan {
    
    // MARK: - Fetch Requests
    
    /// Fetch all scans, sorted by timestamp (newest first)
    static func fetchAll() -> NSFetchRequest<SavedScan> {
        let request: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
        request.sortDescriptors = [NSSortDescriptor(keyPath: \SavedScan.timestamp, ascending: false)]
        return request
    }
    
    /// Fetch scans by recommendation
    static func fetchByRecommendation(_ recommendation: Recommendation) -> NSFetchRequest<SavedScan> {
        let request: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
        request.predicate = NSPredicate(format: "recommendation == %@", recommendation.rawValue)
        request.sortDescriptors = [NSSortDescriptor(keyPath: \SavedScan.timestamp, ascending: false)]
        return request
    }
    
    /// Fetch scans by card type
    static func fetchByCardType(_ cardType: CardType) -> NSFetchRequest<SavedScan> {
        let request: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
        request.predicate = NSPredicate(format: "cardType == %@", cardType.rawValue)
        request.sortDescriptors = [NSSortDescriptor(keyPath: \SavedScan.timestamp, ascending: false)]
        return request
    }
    
    /// Fetch scans from last N days
    static func fetchRecent(days: Int) -> NSFetchRequest<SavedScan> {
        let request: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
        let startDate = Calendar.current.date(byAdding: .day, value: -days, to: Date())!
        request.predicate = NSPredicate(format: "timestamp >= %@", startDate as NSDate)
        request.sortDescriptors = [NSSortDescriptor(keyPath: \SavedScan.timestamp, ascending: false)]
        return request
    }
    
    /// Count scans by recommendation
    static func countByRecommendation(_ recommendation: Recommendation, in context: NSManagedObjectContext) -> Int {
        let request: NSFetchRequest<SavedScan> = SavedScan.fetchRequest()
        request.predicate = NSPredicate(format: "recommendation == %@", recommendation.rawValue)
        return (try? context.count(for: request)) ?? 0
    }
}
```

---

## Test Requirements

### Manual Testing

**Scenario 1: Create and Persist Scan**
1. Create a SavedScan object in viewContext
2. Set all required attributes
3. Call `saveContext()`
4. Restart app → scan should still exist

**Scenario 2: Fetch All Scans**
1. Create 5 scans with different timestamps
2. Fetch all scans → should return in descending order

**Scenario 3: Filter by Recommendation**
1. Create scans with submit/maybe/skip recommendations
2. Fetch by recommendation → should return only matching scans

**Scenario 4: Auto-Deletion (Free Tier)**
1. Create scans with timestamps 35 days ago
2. Call `deleteOldScansIfNeeded(isPremium: false)`
3. Verify scans older than 30 days are deleted

**Scenario 5: Index Performance**
1. Create 100 scans
2. Fetch by timestamp → should be fast (<10ms)
3. Fetch by recommendation → should be fast (<10ms)

---

### Unit Tests

**File:** `Tests/CrispGradeTests/CoreData/SavedScanTests.swift`

```swift
import XCTest
import CoreData
@testable import CrispGrade

final class SavedScanTests: XCTestCase {
    
    var persistenceController: PersistenceController!
    var context: NSManagedObjectContext!
    
    override func setUp() {
        persistenceController = PersistenceController(inMemory: true)
        context = persistenceController.container.viewContext
    }
    
    override func tearDown() {
        persistenceController = nil
        context = nil
    }
    
    func testCreateSavedScan() {
        // Given
        let scan = SavedScan(context: context)
        scan.id = UUID()
        scan.timestamp = Date()
        scan.cardType = "pokemon"
        scan.recommendation = "submit"
        scan.confidence = 85
        scan.factorsJSON = "[]"
        scan.createdAt = Date()
        
        // When
        do {
            try context.save()
        } catch {
            XCTFail("Failed to save context: \(error)")
        }
        
        // Then
        XCTAssertNotNil(scan.objectID)
    }
    
    func testFactorsJSONEncoding() {
        // Given
        let scan = SavedScan(context: context)
        scan.id = UUID()
        scan.timestamp = Date()
        scan.cardType = "pokemon"
        scan.recommendation = "submit"
        scan.confidence = 85
        scan.createdAt = Date()
        
        let factor = CardFactor(
            id: UUID(),
            name: .centering,
            rating: .excellent,
            summary: "Test summary",
            details: [:]
        )
        
        // When
        scan.factors = [factor]
        
        // Then
        XCTAssertNotNil(scan.factorsJSON)
        XCTAssertEqual(scan.factors.count, 1)
        XCTAssertEqual(scan.factors.first?.name, .centering)
    }
    
    func testFetchAllScans() {
        // Given: Create 3 scans
        for i in 0..<3 {
            let scan = SavedScan(context: context)
            scan.id = UUID()
            scan.timestamp = Date().addingTimeInterval(TimeInterval(-i * 3600))
            scan.cardType = "pokemon"
            scan.recommendation = "submit"
            scan.confidence = 85
            scan.factorsJSON = "[]"
            scan.createdAt = Date()
        }
        
        try? context.save()
        
        // When
        let request = SavedScan.fetchAll()
        let results = try? context.fetch(request)
        
        // Then
        XCTAssertEqual(results?.count, 3)
        // Verify descending order (newest first)
        if let first = results?.first, let last = results?.last {
            XCTAssertGreaterThan(first.timestamp!, last.timestamp!)
        }
    }
    
    func testFetchByRecommendation() {
        // Given
        let submitScan = SavedScan(context: context)
        submitScan.id = UUID()
        submitScan.timestamp = Date()
        submitScan.cardType = "pokemon"
        submitScan.recommendation = "submit"
        submitScan.confidence = 85
        submitScan.factorsJSON = "[]"
        submitScan.createdAt = Date()
        
        let skipScan = SavedScan(context: context)
        skipScan.id = UUID()
        skipScan.timestamp = Date()
        skipScan.cardType = "pokemon"
        skipScan.recommendation = "skip"
        skipScan.confidence = 45
        skipScan.factorsJSON = "[]"
        skipScan.createdAt = Date()
        
        try? context.save()
        
        // When
        let request = SavedScan.fetchByRecommendation(.submit)
        let results = try? context.fetch(request)
        
        // Then
        XCTAssertEqual(results?.count, 1)
        XCTAssertEqual(results?.first?.recommendation, "submit")
    }
    
    func testAutoDeleteOldScans() {
        // Given: Create old scan (35 days ago)
        let oldScan = SavedScan(context: context)
        oldScan.id = UUID()
        oldScan.timestamp = Calendar.current.date(byAdding: .day, value: -35, to: Date())
        oldScan.cardType = "pokemon"
        oldScan.recommendation = "submit"
        oldScan.confidence = 85
        oldScan.factorsJSON = "[]"
        oldScan.createdAt = Date()
        
        // Recent scan (5 days ago)
        let recentScan = SavedScan(context: context)
        recentScan.id = UUID()
        recentScan.timestamp = Calendar.current.date(byAdding: .day, value: -5, to: Date())
        recentScan.cardType = "pokemon"
        recentScan.recommendation = "submit"
        recentScan.confidence = 85
        recentScan.factorsJSON = "[]"
        recentScan.createdAt = Date()
        
        try? context.save()
        
        // When
        persistenceController.deleteOldScansIfNeeded(isPremium: false)
        
        // Wait for background context to complete
        sleep(1)
        
        // Then
        let request = SavedScan.fetchAll()
        let results = try? context.fetch(request)
        
        // Should only have 1 scan remaining (the recent one)
        XCTAssertEqual(results?.count, 1)
    }
    
    func testPremiumUserNoAutoDelete() {
        // Given: Old scan
        let oldScan = SavedScan(context: context)
        oldScan.id = UUID()
        oldScan.timestamp = Calendar.current.date(byAdding: .day, value: -35, to: Date())
        oldScan.cardType = "pokemon"
        oldScan.recommendation = "submit"
        oldScan.confidence = 85
        oldScan.factorsJSON = "[]"
        oldScan.createdAt = Date()
        
        try? context.save()
        
        // When: Premium user
        persistenceController.deleteOldScansIfNeeded(isPremium: true)
        
        sleep(1)
        
        // Then: Scan should still exist
        let request = SavedScan.fetchAll()
        let results = try? context.fetch(request)
        XCTAssertEqual(results?.count, 1)
    }
    
    func testToScanResultConversion() {
        // Given
        let scan = SavedScan(context: context)
        scan.id = UUID()
        scan.timestamp = Date()
        scan.cardType = "pokemon"
        scan.recommendation = "submit"
        scan.confidence = 85
        scan.factorsJSON = "[]"
        scan.createdAt = Date()
        
        // When
        let result = scan.toScanResult()
        
        // Then
        XCTAssertEqual(result.id, scan.id)
        XCTAssertEqual(result.cardType, .pokemon)
        XCTAssertEqual(result.recommendation, .submit)
        XCTAssertEqual(result.confidence, 85)
    }
}
```

Run: `Cmd+U` → All SavedScanTests pass

---

## Definition of Done

- [x] Core Data model created with SavedScan entity and all attributes
- [x] Indexes configured for timestamp, recommendation, cardType
- [x] NSManagedObject subclass generated with type-safe properties
- [x] PersistenceController singleton created with preview support
- [x] CRUD operations tested in preview
- [x] Auto-deletion logic implemented for free tier (30 days)
- [x] Fetch request helpers created for common queries
- [x] Unit tests cover create, fetch, filter, auto-delete scenarios
- [x] Test coverage >80% for Core Data code
- [x] Code compiles without warnings
- [x] Code committed with message: "Add Core Data schema for SavedScan"

---

## Dependencies

**Depends On:**
- STORY-001: Xcode Project Setup (need Core Data template)

**Blocks:**
- STORY-011: History Screen (needs SavedScan fetching)
- STORY-021: ScanService (needs SavedScan creation)
- STORY-022: HistoryService (needs SavedScan queries)

**Unlocks After Completion:**
- Scan persistence across app restarts
- History list implementation
- Offline browsing of past scans

---

## Estimated Time

**Complexity:** 3 story points = ~5-6 hours

**Breakdown:**
- Core Data model configuration (Xcode editor): 1 hour
- NSManagedObject subclass generation + extensions: 2 hours
- PersistenceController implementation: 1.5 hours
- Fetch request helpers: 0.5 hours
- Auto-deletion logic: 1 hour
- Unit tests (8 test cases): 2 hours
- Integration testing with preview: 0.5 hours

**Total:** ~8.5 hours

---

## Implementation Notes

### Critical Success Factors

1. **Indexes:** Must configure indexes in Core Data editor (not just in code)
2. **JSON Encoding:** factorsJSON must handle encoding/decoding gracefully
3. **UUID Primary Key:** Use id attribute as primary key (not objectID)
4. **Background Deletion:** Auto-deletion runs on background context (not main thread)

### Common Pitfalls

- **Missing Indexes:** Forgetting to configure indexes in Core Data editor (not just NSFetchRequest)
- **JSON Validation:** Not validating factorsJSON before saving (can cause crashes)
- **Save Timing:** Forgetting to call saveContext() after creating entities
- **Threading:** Performing heavy operations on main thread (use newBackgroundContext())

### Edge Cases to Test

1. **Empty JSON Array:** factorsJSON = "[]" should not crash
2. **Invalid JSON:** Corrupted factorsJSON should return empty array (graceful fallback)
3. **Large ImageData:** Enforce 500KB limit before saving (not after)
4. **Concurrent Access:** Multiple contexts modifying same entity
5. **Migration:** Schema changes in future versions

### Next Steps After Completion

- Add CloudKit sync for cross-device history (future)
- Add batch deletion for "clear history" feature
- Add export to CSV/JSON functionality

---

## References

- **PRD:** Section 9 (Data Models) — SavedScan entity attributes and indexes
- **Architecture:** Section 4 (Data Models & State Management) — Core Data implementation
- **Apple Docs:** Core Data Programming Guide
- **Apple Docs:** NSPersistentContainer and background contexts

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
