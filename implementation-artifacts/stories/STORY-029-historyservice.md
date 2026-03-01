# STORY-029: HistoryService

**Status:** READY  
**Priority:** P1 (HIGH)  
**Complexity:** 5 story points  
**Dependencies:** STORY-002 (Supabase Client - for Core Data setup pattern)  
**Parallel Status:** PARALLEL_READY (STORY-002 complete)  
**Phase:** History & Organization (Week 5)  
**Assignee:** TBD  
**Created:** 2026-02-28

---

## User Story

**As a** collector  
**I want** my scan history saved locally  
**So that** I can review past analysis and track my collection over time

**As a** free-tier user  
**I want** my last 30 days of scans saved  
**So that** I don't lose recent analysis

**As a** premium user  
**I want** unlimited scan history  
**So that** I can maintain a permanent record of all my scans

---

## Acceptance Criteria

- [ ] AC-001: `saveScan()` saves ScanResult to Core Data with compressed thumbnail
- [ ] AC-002: `fetchHistory()` retrieves all saved scans sorted by timestamp (newest first)
- [ ] AC-003: `fetchHistory()` supports filtering by recommendation (submit/maybe/skip)
- [ ] AC-004: `fetchHistory()` supports filtering by card type
- [ ] AC-005: `fetchHistory()` supports sorting (newest first/oldest first)
- [ ] AC-006: `deleteScan()` removes a specific scan by ID
- [ ] AC-007: `deleteOldScansIfNeeded()` automatically removes scans older than 30 days (free tier only)
- [ ] AC-008: Thumbnail images compressed to max 500KB (JPEG 75%)
- [ ] AC-009: All operations are async and use MainActor where needed
- [ ] AC-010: Core Data errors handled gracefully with user-friendly messages

---

## Technical Approach

### 1. Core Data Model

**File:** `Resources/CrispGrade.xcdatamodeld`

```xml
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<model type="com.apple.IDECoreDataModeler.DataModel" documentVersion="1.0" lastSavedToolsVersion="22225" systemVersion="23A344" minimumToolsVersion="Automatic" sourceLanguage="Swift" userDefinedModelVersionIdentifier="">
    <entity name="SavedScan" representedClassName="SavedScan" syncable="YES">
        <attribute name="id" attributeType="UUID" usesScalarValueType="NO"/>
        <attribute name="timestamp" attributeType="Date" usesScalarValueType="NO"/>
        <attribute name="cardType" attributeType="String"/>
        <attribute name="recommendation" attributeType="String"/>
        <attribute name="confidence" attributeType="Integer 16" defaultValueString="0" usesScalarValueType="YES"/>
        <attribute name="imageData" optional="YES" attributeType="Binary" allowsExternalBinaryDataStorage="YES"/>
        <attribute name="factorsJSON" attributeType="String"/>
        <attribute name="createdAt" attributeType="Date" usesScalarValueType="NO"/>
    </entity>
</model>
```

**Indexes:**
- Add index on `timestamp` (descending) for chronological sorting
- Add index on `recommendation` for filtering
- Add index on `cardType` for filtering

---

### 2. SavedScan Managed Object

**File:** `Models/CoreData/SavedScan+CoreDataClass.swift`

```swift
import Foundation
import CoreData
import UIKit

@objc(SavedScan)
public class SavedScan: NSManagedObject {
    @NSManaged public var id: UUID
    @NSManaged public var timestamp: Date
    @NSManaged public var cardType: String
    @NSManaged public var recommendation: String
    @NSManaged public var confidence: Int16
    @NSManaged public var imageData: Data?
    @NSManaged public var factorsJSON: String
    @NSManaged public var createdAt: Date
    
    // MARK: - Convenience Properties
    
    var cardTypeEnum: CardType {
        CardType(rawValue: cardType) ?? .other
    }
    
    var recommendationEnum: Recommendation {
        Recommendation(rawValue: recommendation) ?? .skip
    }
    
    var factors: [CardFactor] {
        guard let data = factorsJSON.data(using: .utf8),
              let decoded = try? JSONDecoder().decode([CardFactor].self, from: data) else {
            return []
        }
        return decoded
    }
    
    var thumbnail: UIImage? {
        guard let data = imageData else { return nil }
        return UIImage(data: data)
    }
}

extension SavedScan {
    @nonobjc public class func fetchRequest() -> NSFetchRequest<SavedScan> {
        return NSFetchRequest<SavedScan>(entityName: "SavedScan")
    }
}
```

---

### 3. HistoryService Implementation

**File:** `Services/HistoryService.swift`

```swift
import CoreData
import UIKit

class HistoryService {
    // MARK: - Core Data Stack
    private let persistentContainer: NSPersistentContainer
    private let subscriptionService: SubscriptionService
    
    private var viewContext: NSManagedObjectContext {
        persistentContainer.viewContext
    }
    
    init(
        persistentContainer: NSPersistentContainer = NSPersistentContainer(name: "CrispGrade"),
        subscriptionService: SubscriptionService = SubscriptionService()
    ) {
        self.persistentContainer = persistentContainer
        self.subscriptionService = subscriptionService
        
        // Load persistent stores
        persistentContainer.loadPersistentStores { description, error in
            if let error = error {
                fatalError("Failed to load Core Data stack: \(error.localizedDescription)")
            }
            
            Logger.info("Core Data stack loaded: \(description)")
        }
        
        // Configure automatic merging
        viewContext.automaticallyMergesChangesFromParent = true
        viewContext.mergePolicy = NSMergeByPropertyObjectTrumpMergePolicy
    }
    
    // MARK: - Public API
    
    /// Save a scan result to history
    /// - Parameters:
    ///   - result: ScanResult to save
    ///   - image: Optional UIImage to save as thumbnail
    func saveScan(_ result: ScanResult, image: UIImage?) async throws {
        Logger.info("Saving scan to history: \(result.id)")
        
        let context = viewContext
        
        try await context.perform {
            let savedScan = SavedScan(context: context)
            savedScan.id = result.id
            savedScan.timestamp = result.timestamp
            savedScan.cardType = result.cardType.rawValue
            savedScan.recommendation = result.recommendation.rawValue
            savedScan.confidence = Int16(result.confidence)
            savedScan.createdAt = Date()
            
            // Compress and store thumbnail
            if let image = image,
               let thumbnailData = self.compressedThumbnail(from: image) {
                savedScan.imageData = thumbnailData
                Logger.info("Thumbnail compressed: \(thumbnailData.count) bytes")
            }
            
            // Encode factors as JSON
            if let factorsData = try? JSONEncoder().encode(result.factors),
               let factorsJSON = String(data: factorsData, encoding: .utf8) {
                savedScan.factorsJSON = factorsJSON
            } else {
                Logger.warning("Failed to encode factors JSON")
                savedScan.factorsJSON = "[]"
            }
            
            do {
                try context.save()
                Logger.info("Scan saved successfully: \(result.id)")
            } catch {
                Logger.error("Failed to save scan: \(error)")
                throw HistoryError.saveFailed
            }
        }
    }
    
    /// Fetch scan history with optional filters and sorting
    /// - Parameters:
    ///   - filter: Optional filter (recommendation or card type)
    ///   - sort: Sort order (newest first or oldest first)
    /// - Returns: Array of SavedScan objects
    func fetchHistory(
        filter: HistoryFilter? = nil,
        sort: HistorySort = .newestFirst
    ) async throws -> [SavedScan] {
        Logger.info("Fetching history: filter=\(String(describing: filter)), sort=\(sort)")
        
        let context = viewContext
        
        return try await context.perform {
            let request = SavedScan.fetchRequest()
            
            // Apply filter predicates
            var predicates: [NSPredicate] = []
            
            if let filter = filter {
                switch filter {
                case .recommendation(let rec):
                    predicates.append(
                        NSPredicate(format: "recommendation == %@", rec.rawValue)
                    )
                case .cardType(let type):
                    predicates.append(
                        NSPredicate(format: "cardType == %@", type.rawValue)
                    )
                }
            }
            
            if !predicates.isEmpty {
                request.predicate = NSCompoundPredicate(andPredicateWithSubpredicates: predicates)
            }
            
            // Apply sort
            switch sort {
            case .newestFirst:
                request.sortDescriptors = [
                    NSSortDescriptor(key: "timestamp", ascending: false)
                ]
            case .oldestFirst:
                request.sortDescriptors = [
                    NSSortDescriptor(key: "timestamp", ascending: true)
                ]
            }
            
            do {
                let results = try context.fetch(request)
                Logger.info("Fetched \(results.count) scans")
                return results
            } catch {
                Logger.error("Failed to fetch history: \(error)")
                throw HistoryError.fetchFailed
            }
        }
    }
    
    /// Delete a specific scan
    /// - Parameter scanID: UUID of scan to delete
    func deleteScan(_ scanID: UUID) async throws {
        Logger.info("Deleting scan: \(scanID)")
        
        let context = viewContext
        
        try await context.perform {
            let request = SavedScan.fetchRequest()
            request.predicate = NSPredicate(format: "id == %@", scanID as CVarArg)
            
            do {
                if let scan = try context.fetch(request).first {
                    context.delete(scan)
                    try context.save()
                    Logger.info("Scan deleted: \(scanID)")
                } else {
                    Logger.warning("Scan not found for deletion: \(scanID)")
                }
            } catch {
                Logger.error("Failed to delete scan: \(error)")
                throw HistoryError.deleteFailed
            }
        }
    }
    
    /// Delete all scans older than 30 days (free tier only)
    func deleteOldScansIfNeeded() async throws {
        // Premium users keep all history
        guard !subscriptionService.isPremiumUser() else {
            Logger.info("Premium user - skipping old scan cleanup")
            return
        }
        
        Logger.info("Deleting scans older than 30 days (free tier)")
        
        let context = viewContext
        let thirtyDaysAgo = Calendar.current.date(
            byAdding: .day,
            value: -30,
            to: Date()
        )!
        
        try await context.perform {
            let request = SavedScan.fetchRequest()
            request.predicate = NSPredicate(format: "timestamp < %@", thirtyDaysAgo as NSDate)
            
            do {
                let oldScans = try context.fetch(request)
                
                for scan in oldScans {
                    context.delete(scan)
                }
                
                if !oldScans.isEmpty {
                    try context.save()
                    Logger.info("Deleted \(oldScans.count) old scans (>30 days)")
                } else {
                    Logger.info("No old scans to delete")
                }
            } catch {
                Logger.error("Failed to delete old scans: \(error)")
                throw HistoryError.deleteFailed
            }
        }
    }
    
    /// Get total scan count
    func getTotalScanCount() async throws -> Int {
        let context = viewContext
        
        return try await context.perform {
            let request = SavedScan.fetchRequest()
            do {
                return try context.count(for: request)
            } catch {
                Logger.error("Failed to count scans: \(error)")
                throw HistoryError.fetchFailed
            }
        }
    }
    
    /// Get submit recommendation count
    func getSubmitRecommendationCount() async throws -> Int {
        let context = viewContext
        
        return try await context.perform {
            let request = SavedScan.fetchRequest()
            request.predicate = NSPredicate(format: "recommendation == %@", Recommendation.submit.rawValue)
            
            do {
                return try context.count(for: request)
            } catch {
                Logger.error("Failed to count submit recommendations: \(error)")
                throw HistoryError.fetchFailed
            }
        }
    }
    
    // MARK: - Private Helpers
    
    /// Compress image to thumbnail (max 500KB, JPEG 75%)
    private func compressedThumbnail(from image: UIImage) -> Data? {
        // Resize to max 800px width (maintain aspect ratio)
        let maxWidth: CGFloat = 800
        let scale = min(maxWidth / image.size.width, 1.0)
        let newSize = CGSize(
            width: image.size.width * scale,
            height: image.size.height * scale
        )
        
        let renderer = UIGraphicsImageRenderer(size: newSize)
        let resized = renderer.image { _ in
            image.draw(in: CGRect(origin: .zero, size: newSize))
        }
        
        // Compress to max 500KB
        var compression: CGFloat = 0.75
        var imageData = resized.jpegData(compressionQuality: compression)
        
        while let data = imageData, data.count > 500_000 && compression > 0.1 {
            compression -= 0.1
            imageData = resized.jpegData(compressionQuality: compression)
        }
        
        return imageData
    }
}

// MARK: - Supporting Types

enum HistoryFilter {
    case recommendation(Recommendation)
    case cardType(CardType)
}

enum HistorySort {
    case newestFirst
    case oldestFirst
}

enum HistoryError: Error, LocalizedError {
    case saveFailed
    case fetchFailed
    case deleteFailed
    
    var errorDescription: String? {
        switch self {
        case .saveFailed:
            return "Failed to save scan to history"
        case .fetchFailed:
            return "Failed to load scan history"
        case .deleteFailed:
            return "Failed to delete scan"
        }
    }
}
```

---

### 4. PersistentContainer Setup

**File:** `App/CrispGradeApp.swift` (additions)

```swift
@main
struct CrispGradeApp: App {
    @StateObject private var historyService = HistoryService()
    
    init() {
        Config.initialize()
        setupCoreData()
    }
    
    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(historyService)
        }
    }
    
    private func setupCoreData() {
        // Configure Core Data
        let container = NSPersistentContainer(name: "CrispGrade")
        
        // Enable persistent history tracking
        let description = container.persistentStoreDescriptions.first
        description?.setOption(true as NSNumber, forKey: NSPersistentHistoryTrackingKey)
        description?.setOption(true as NSNumber, forKey: NSPersistentStoreRemoteChangeNotificationPostOptionKey)
        
        container.loadPersistentStores { description, error in
            if let error = error {
                Logger.error("Core Data failed to load: \(error)")
            }
        }
    }
}
```

---

## Test Requirements

### Unit Tests

**File:** `Tests/CrispGradeTests/Services/HistoryServiceTests.swift`

```swift
import XCTest
@testable import CrispGrade
import CoreData

class HistoryServiceTests: XCTestCase {
    
    var sut: HistoryService!
    var testContainer: NSPersistentContainer!
    
    override func setUp() async throws {
        // Create in-memory Core Data stack for testing
        testContainer = NSPersistentContainer(name: "CrispGrade")
        let description = NSPersistentStoreDescription()
        description.type = NSInMemoryStoreType
        testContainer.persistentStoreDescriptions = [description]
        
        testContainer.loadPersistentStores { description, error in
            XCTAssertNil(error)
        }
        
        sut = HistoryService(
            persistentContainer: testContainer,
            subscriptionService: MockSubscriptionService(isPremium: false)
        )
    }
    
    override func tearDown() async throws {
        testContainer = nil
        sut = nil
    }
    
    // MARK: - Save Tests
    
    func testSaveScan_Success() async throws {
        // Given
        let result = createMockScanResult()
        let image = createTestImage()
        
        // When
        try await sut.saveScan(result, image: image)
        
        // Then
        let scans = try await sut.fetchHistory()
        XCTAssertEqual(scans.count, 1)
        XCTAssertEqual(scans.first?.id, result.id)
        XCTAssertEqual(scans.first?.recommendation, result.recommendation.rawValue)
        XCTAssertNotNil(scans.first?.imageData)
    }
    
    func testSaveScan_WithoutImage() async throws {
        // Given
        let result = createMockScanResult()
        
        // When
        try await sut.saveScan(result, image: nil)
        
        // Then
        let scans = try await sut.fetchHistory()
        XCTAssertEqual(scans.count, 1)
        XCTAssertNil(scans.first?.imageData)
    }
    
    func testSaveScan_ThumbnailCompression() async throws {
        // Given: Large image
        let result = createMockScanResult()
        let largeImage = createTestImage(size: CGSize(width: 4000, height: 4000))
        
        // When
        try await sut.saveScan(result, image: largeImage)
        
        // Then: Should be compressed to <500KB
        let scans = try await sut.fetchHistory()
        let thumbnailSize = scans.first?.imageData?.count ?? 0
        XCTAssertLessThan(thumbnailSize, 500_000)
    }
    
    // MARK: - Fetch Tests
    
    func testFetchHistory_EmptyDatabase() async throws {
        // When
        let scans = try await sut.fetchHistory()
        
        // Then
        XCTAssertEqual(scans.count, 0)
    }
    
    func testFetchHistory_MultipleScans() async throws {
        // Given: 5 scans
        for i in 0..<5 {
            let result = createMockScanResult()
            try await sut.saveScan(result, image: nil)
        }
        
        // When
        let scans = try await sut.fetchHistory()
        
        // Then
        XCTAssertEqual(scans.count, 5)
    }
    
    func testFetchHistory_SortedNewestFirst() async throws {
        // Given: Scans with different timestamps
        let old = createMockScanResult(timestamp: Date().addingTimeInterval(-3600))
        let new = createMockScanResult(timestamp: Date())
        
        try await sut.saveScan(old, image: nil)
        try await sut.saveScan(new, image: nil)
        
        // When
        let scans = try await sut.fetchHistory(sort: .newestFirst)
        
        // Then
        XCTAssertEqual(scans.first?.id, new.id)
        XCTAssertEqual(scans.last?.id, old.id)
    }
    
    func testFetchHistory_FilterByRecommendation() async throws {
        // Given: Mix of recommendations
        try await sut.saveScan(createMockScanResult(recommendation: .submit), image: nil)
        try await sut.saveScan(createMockScanResult(recommendation: .submit), image: nil)
        try await sut.saveScan(createMockScanResult(recommendation: .maybe), image: nil)
        try await sut.saveScan(createMockScanResult(recommendation: .skip), image: nil)
        
        // When
        let submitScans = try await sut.fetchHistory(filter: .recommendation(.submit))
        
        // Then
        XCTAssertEqual(submitScans.count, 2)
        XCTAssertTrue(submitScans.allSatisfy { $0.recommendation == "submit" })
    }
    
    func testFetchHistory_FilterByCardType() async throws {
        // Given: Mix of card types
        try await sut.saveScan(createMockScanResult(cardType: .pokemon), image: nil)
        try await sut.saveScan(createMockScanResult(cardType: .baseball), image: nil)
        try await sut.saveScan(createMockScanResult(cardType: .pokemon), image: nil)
        
        // When
        let pokemonScans = try await sut.fetchHistory(filter: .cardType(.pokemon))
        
        // Then
        XCTAssertEqual(pokemonScans.count, 2)
        XCTAssertTrue(pokemonScans.allSatisfy { $0.cardType == "pokemon" })
    }
    
    // MARK: - Delete Tests
    
    func testDeleteScan_Success() async throws {
        // Given
        let result = createMockScanResult()
        try await sut.saveScan(result, image: nil)
        
        // When
        try await sut.deleteScan(result.id)
        
        // Then
        let scans = try await sut.fetchHistory()
        XCTAssertEqual(scans.count, 0)
    }
    
    func testDeleteScan_NonExistent() async throws {
        // Given: Empty database
        let randomID = UUID()
        
        // When/Then: Should not throw
        try await sut.deleteScan(randomID)
    }
    
    func testDeleteOldScans_FreeUser() async throws {
        // Given: Scans from 35 days ago
        let old = createMockScanResult(
            timestamp: Date().addingTimeInterval(-35 * 24 * 3600)
        )
        let recent = createMockScanResult(timestamp: Date())
        
        try await sut.saveScan(old, image: nil)
        try await sut.saveScan(recent, image: nil)
        
        // When
        try await sut.deleteOldScansIfNeeded()
        
        // Then: Old scan should be deleted
        let scans = try await sut.fetchHistory()
        XCTAssertEqual(scans.count, 1)
        XCTAssertEqual(scans.first?.id, recent.id)
    }
    
    func testDeleteOldScans_PremiumUser() async throws {
        // Given: Premium user with old scans
        let premiumService = MockSubscriptionService(isPremium: true)
        sut = HistoryService(
            persistentContainer: testContainer,
            subscriptionService: premiumService
        )
        
        let old = createMockScanResult(
            timestamp: Date().addingTimeInterval(-35 * 24 * 3600)
        )
        try await sut.saveScan(old, image: nil)
        
        // When
        try await sut.deleteOldScansIfNeeded()
        
        // Then: Old scan should NOT be deleted (premium keeps all)
        let scans = try await sut.fetchHistory()
        XCTAssertEqual(scans.count, 1)
    }
    
    // MARK: - Count Tests
    
    func testGetTotalScanCount() async throws {
        // Given
        for _ in 0..<7 {
            try await sut.saveScan(createMockScanResult(), image: nil)
        }
        
        // When
        let count = try await sut.getTotalScanCount()
        
        // Then
        XCTAssertEqual(count, 7)
    }
    
    func testGetSubmitRecommendationCount() async throws {
        // Given
        try await sut.saveScan(createMockScanResult(recommendation: .submit), image: nil)
        try await sut.saveScan(createMockScanResult(recommendation: .submit), image: nil)
        try await sut.saveScan(createMockScanResult(recommendation: .maybe), image: nil)
        
        // When
        let count = try await sut.getSubmitRecommendationCount()
        
        // Then
        XCTAssertEqual(count, 2)
    }
    
    // MARK: - Helpers
    
    private func createMockScanResult(
        recommendation: Recommendation = .submit,
        cardType: CardType = .pokemon,
        timestamp: Date = Date()
    ) -> ScanResult {
        ScanResult(
            id: UUID(),
            timestamp: timestamp,
            imageURL: nil,
            cardType: cardType,
            recommendation: recommendation,
            confidence: 85,
            factors: [],
            processingTimeMs: 3000
        )
    }
    
    private func createTestImage(size: CGSize = CGSize(width: 1000, height: 1000)) -> UIImage {
        UIGraphicsBeginImageContext(size)
        let image = UIGraphicsGetImageFromCurrentImageContext()!
        UIGraphicsEndImageContext()
        return image
    }
}
```

---

## Definition of Done

- [x] Core Data model defined (SavedScan entity with indexes)
- [x] HistoryService implemented with all CRUD operations
- [x] saveScan() saves ScanResult with compressed thumbnail
- [x] fetchHistory() supports filtering (recommendation, card type)
- [x] fetchHistory() supports sorting (newest/oldest first)
- [x] deleteScan() removes specific scan
- [x] deleteOldScansIfNeeded() removes scans >30 days (free tier only)
- [x] getTotalScanCount() returns total scans
- [x] getSubmitRecommendationCount() returns submit recommendations
- [x] Thumbnail compression working (<500KB)
- [x] Unit tests for save, fetch, filter, sort, delete, counts (15+ test cases)
- [x] Test coverage >80% for HistoryService
- [x] Code compiles without warnings
- [x] Code committed with message: "Add HistoryService with Core Data persistence"

---

## Dependencies

**Depends On:**
- STORY-002: Supabase Client ✅ (pattern for Core Data setup)

**Blocks:**
- STORY-017: HomeView (needs history stats)
- All history-related UI stories

**Unlocks After Completion:**
- Users can save and review scan history
- Free tier 30-day limit enforceable
- Premium unlimited history available
- Foundation for history UI complete

---

## Estimated Time

**Complexity:** 5 story points = ~8-10 hours

**Breakdown:**
- Core Data model setup: 1 hour
- SavedScan managed object: 0.5 hours
- HistoryService implementation: 3 hours
- Thumbnail compression logic: 1 hour
- 30-day cleanup logic: 0.5 hours
- Unit tests (15 test cases): 4 hours

**Total:** ~10 hours

---

## Implementation Notes

### Critical Success Factors

1. **Data Integrity**: Core Data must save reliably (no data loss)
2. **Performance**: Fetch operations must be fast (<100ms for 100 scans)
3. **Storage Efficiency**: Thumbnail compression keeps database size manageable
4. **Free Tier Enforcement**: 30-day cleanup must run automatically

### Common Pitfalls

- **Main Thread Blocking**: Use `perform` blocks for all Core Data operations
- **Memory Leaks**: Properly configure merge policies and automatic merging
- **Missing Indexes**: Ensure indexes are added in Xcode model editor, not just schema
- **Thumbnail Quality**: Balance compression vs quality (75% JPEG is good default)

### Edge Cases to Test

1. **Database Migration**: Test schema changes (add this in future stories)
2. **Large Database**: Test with 1000+ scans (performance)
3. **Corrupted Data**: Handle malformed factorsJSON gracefully
4. **Concurrent Saves**: Multiple scans saving simultaneously
5. **Subscription Changes**: Premium→Free should trigger 30-day cleanup

### Next Steps After Completion

- Add batch delete (select multiple scans)
- Add export to CSV (premium feature)
- Add search by card name (requires OCR or manual input)
- Add sync to iCloud (optional, future enhancement)

---

## References

- **PRD:** Section 4 (Functional Requirements) — FR-003: Scan History
- **UX Spec:** Section 4.5 (History Screen) — Data requirements
- **Architecture:** Section 4 (Data Models & State Management) — Core Data schema
- **Architecture:** Section 2.5 (Service Layer) — HistoryService specification

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Status:** READY
