# CrispGrade — Technical Architecture Specification

**Version:** 1.0  
**Date:** 2026-02-28  
**Project ID:** crispgrade-2026-02-24  
**Author:** Software Architecture (Winston)  
**Status:** Ready for Implementation

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [iOS Application Architecture](#ios-application-architecture)
3. [Supabase Backend Architecture](#supabase-backend-architecture)
4. [Data Models & State Management](#data-models--state-management)
5. [Networking Layer](#networking-layer)
6. [Offline Capabilities](#offline-capabilities)
7. [Subscription Management](#subscription-management)
8. [Security & API Key Management](#security--api-key-management)
9. [Performance Targets](#performance-targets)
10. [Scalability Considerations](#scalability-considerations)
11. [Development & Deployment](#development--deployment)
12. [Testing Strategy](#testing-strategy)

---

## Architecture Overview

### High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       iOS Application                        │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              SwiftUI View Layer                        │ │
│  │  (HomeView, ScanView, ResultsView, HistoryView)       │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          │                                   │
│  ┌───────────────────────▼────────────────────────────────┐ │
│  │              ViewModel Layer (MVVM)                    │ │
│  │  (ScanViewModel, HistoryViewModel, SubscriptionVM)    │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          │                                   │
│  ┌───────────────────────▼────────────────────────────────┐ │
│  │              Service Layer                             │ │
│  │  • ScanService      • SubscriptionService             │ │
│  │  • HistoryService   • ScanCountService                │ │
│  │  • AnalyticsService                                   │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          │                                   │
│  ┌───────────────────────▼────────────────────────────────┐ │
│  │         Persistence & Storage Layer                    │ │
│  │  • Core Data (SavedScan)                              │ │
│  │  • UserDefaults (Preferences, ScanCount)              │ │
│  │  • Keychain (API Keys)                                │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                          │
                          │ HTTPS/TLS 1.3
                          │ (URLSession)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Supabase Platform                         │
│  ┌────────────────────────────────────────────────────────┐ │
│  │            Storage API (card-scans bucket)             │ │
│  │  • Public URL generation                              │ │
│  │  • 7-day TTL auto-deletion                            │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          │                                   │
│  ┌───────────────────────▼────────────────────────────────┐ │
│  │         Edge Function: analyze-card                    │ │
│  │  • Image validation & preprocessing                   │ │
│  │  • AI provider integration                            │ │
│  │  • Rate limiting (device-based)                       │ │
│  │  • Response formatting                                │ │
│  └───────────────────────┬────────────────────────────────┘ │
│                          │                                   │
│  ┌───────────────────────▼────────────────────────────────┐ │
│  │              AI Analysis Service                       │ │
│  │  Provider: OpenAI GPT-4 Vision (recommended)          │ │
│  │  Backup: Google Cloud Vision API                      │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Stateless Backend**: No user accounts, no server-side state. All personalization stored locally.
2. **Mobile-First**: Optimized for iOS performance and user experience.
3. **Freemium Native**: Scan counting and subscription enforcement built into core architecture.
4. **Fail-Fast**: Clear error messages, graceful degradation, no silent failures.
5. **Privacy by Design**: Minimal data collection, transparent storage policies, auto-deletion.

### Technology Stack Summary

| Layer | Technology | Version |
|-------|-----------|---------|
| Platform | iOS | 16.0+ |
| Language | Swift | 5.9+ |
| UI Framework | SwiftUI | iOS 16+ |
| Architecture Pattern | MVVM + Combine | - |
| Local Storage | Core Data | - |
| Networking | URLSession (async/await) | - |
| Camera | AVFoundation | - |
| Vision | Vision Framework | - |
| Subscriptions | StoreKit 2 | - |
| Backend | Supabase Edge Functions | Deno Runtime |
| AI Provider | OpenAI GPT-4 Vision | gpt-4-vision-preview |
| Image Storage | Supabase Storage | - |

---

## iOS Application Architecture

### Project Structure

```
CrispGrade/
├── App/
│   ├── CrispGradeApp.swift              # App entry point
│   ├── Config.swift                      # Configuration (API keys, endpoints)
│   └── AppDelegate.swift                 # Lifecycle hooks (optional)
├── Views/
│   ├── Home/
│   │   ├── HomeView.swift
│   │   └── ScanCountBadge.swift
│   ├── Scan/
│   │   ├── ScanView.swift
│   │   ├── CameraView.swift              # UIViewControllerRepresentable
│   │   ├── CardDetectionOverlay.swift
│   │   └── CaptureGuidance.swift
│   ├── Results/
│   │   ├── ResultsView.swift
│   │   ├── RecommendationBadge.swift
│   │   └── FactorCard.swift
│   ├── History/
│   │   ├── HistoryView.swift
│   │   ├── HistoryListItem.swift
│   │   └── FilterSheet.swift
│   ├── Subscription/
│   │   ├── PaywallView.swift
│   │   ├── SubscriptionCard.swift
│   │   └── FeatureComparisonView.swift
│   ├── Settings/
│   │   ├── SettingsView.swift
│   │   └── AboutView.swift
│   └── Onboarding/
│       ├── OnboardingView.swift
│       └── OnboardingPage.swift
├── ViewModels/
│   ├── ScanViewModel.swift
│   ├── ResultsViewModel.swift
│   ├── HistoryViewModel.swift
│   ├── SubscriptionViewModel.swift
│   └── SettingsViewModel.swift
├── Services/
│   ├── ScanService.swift
│   ├── SubscriptionService.swift
│   ├── HistoryService.swift
│   ├── ScanCountService.swift
│   ├── AnalyticsService.swift
│   └── ImageProcessingService.swift
├── Models/
│   ├── ScanResult.swift
│   ├── CardFactor.swift
│   ├── CardType.swift
│   ├── Recommendation.swift
│   ├── SubscriptionInfo.swift
│   └── CoreData/
│       └── SavedScan+CoreDataClass.swift
├── Networking/
│   ├── NetworkClient.swift
│   ├── APIEndpoint.swift
│   ├── NetworkError.swift
│   └── RequestRetryHandler.swift
├── Utilities/
│   ├── Extensions/
│   │   ├── Date+Extensions.swift
│   │   ├── Image+Extensions.swift
│   │   └── View+Extensions.swift
│   ├── Constants.swift
│   └── Logger.swift
├── Resources/
│   ├── Assets.xcassets
│   ├── CrispGrade.xcdatamodeld          # Core Data model
│   └── Localizable.strings
└── Tests/
    ├── CrispGradeTests/
    │   ├── Services/
    │   ├── ViewModels/
    │   └── Networking/
    └── CrispGradeUITests/
```

---

### SwiftUI View Hierarchy

```
App (CrispGradeApp)
└── ContentView (Main Navigation)
    ├── TabView
    │   ├── HomeView
    │   │   ├── ScanCountBadge
    │   │   └── Button → ScanView (full screen cover)
    │   ├── HistoryView
    │   │   ├── List of HistoryListItem
    │   │   └── FilterSheet
    │   └── SettingsView
    │       ├── SubscriptionStatusCard
    │       └── PreferenceToggles
    └── Sheets/Modals
        ├── ScanView (full screen)
        │   ├── CameraView
        │   ├── CardDetectionOverlay
        │   └── CaptureGuidance
        ├── ResultsView
        │   ├── RecommendationBadge
        │   ├── FactorCard (x4)
        │   └── ActionButtons
        ├── PaywallView
        │   ├── SubscriptionCard (monthly)
        │   ├── SubscriptionCard (annual)
        │   └── RestorePurchasesButton
        └── OnboardingView (first launch only)
            └── PageView (3 pages)
```

---

### MVVM Architecture Pattern

#### ViewModel Responsibilities

Each ViewModel is an `ObservableObject` that:
- Publishes UI state via `@Published` properties
- Coordinates service layer calls
- Handles business logic (e.g., determining if paywall should show)
- Manages loading states and errors
- Uses Combine for reactive data flow

#### Example: ScanViewModel

```swift
import SwiftUI
import Combine

@MainActor
class ScanViewModel: ObservableObject {
    // MARK: - Published State
    @Published var scanState: ScanState = .idle
    @Published var captureGuidance: CaptureGuidance = .none
    @Published var selectedCardType: CardType = .other
    @Published var errorMessage: String?
    @Published var showPaywall: Bool = false
    
    // MARK: - Dependencies
    private let scanService: ScanService
    private let scanCountService: ScanCountService
    private let subscriptionService: SubscriptionService
    private let imageProcessingService: ImageProcessingService
    
    private var cancellables = Set<AnyCancellable>()
    
    // MARK: - Initialization
    init(
        scanService: ScanService = ScanService(),
        scanCountService: ScanCountService = ScanCountService(),
        subscriptionService: SubscriptionService = SubscriptionService(),
        imageProcessingService: ImageProcessingService = ImageProcessingService()
    ) {
        self.scanService = scanService
        self.scanCountService = scanCountService
        self.subscriptionService = subscriptionService
        self.imageProcessingService = imageProcessingService
    }
    
    // MARK: - Public Methods
    func captureCard(_ image: UIImage) async {
        // Check scan limit
        guard await checkScanLimit() else { return }
        
        scanState = .processing
        
        do {
            // Preprocess image
            let processedImage = try await imageProcessingService.preprocessImage(image)
            
            // Upload to Supabase
            let imageURL = try await scanService.uploadImage(processedImage)
            
            // Analyze card
            let result = try await scanService.analyzeCard(
                imageURL: imageURL,
                cardType: selectedCardType,
                isPremium: subscriptionService.isPremiumUser()
            )
            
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
    
    func updateCaptureGuidance(_ guidance: CaptureGuidance) {
        captureGuidance = guidance
    }
    
    // MARK: - Private Methods
    private func checkScanLimit() async -> Bool {
        if subscriptionService.isPremiumUser() {
            return true
        }
        
        if scanCountService.canScan() {
            return true
        }
        
        // Show paywall
        showPaywall = true
        return false
    }
    
    private func handleError(_ error: NetworkError) {
        scanState = .error
        errorMessage = error.userMessage
    }
}

// MARK: - Supporting Types
enum ScanState {
    case idle
    case processing
    case success(ScanResult)
    case error
}

enum CaptureGuidance: Equatable {
    case none
    case holdSteady
    case moveCloser
    case tooClose
    case improveLighting
    case ready
    
    var message: String {
        switch self {
        case .none: return ""
        case .holdSteady: return "Hold steady"
        case .moveCloser: return "Move closer"
        case .tooClose: return "Too close"
        case .improveLighting: return "Improve lighting"
        case .ready: return "Ready to scan"
        }
    }
    
    var color: Color {
        switch self {
        case .ready: return .green
        case .none: return .clear
        default: return .yellow
        }
    }
}
```

---

### Service Layer Specifications

#### ScanService

**Responsibility**: Manage card scanning workflow and API communication.

**Implementation Pattern**: Follows LeanPick architecture (photo → Supabase → JSON).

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
    func uploadImage(_ image: UIImage) async throws -> String {
        // Convert to JPEG with 90% quality
        guard let imageData = image.jpegData(compressionQuality: 0.9) else {
            throw NetworkError.imageProcessingFailed
        }
        
        // Validate size (max 10MB)
        guard imageData.count < 10_000_000 else {
            throw NetworkError.imageTooLarge
        }
        
        // Generate unique filename
        let filename = "\(UUID().uuidString).jpg"
        
        // Upload to Supabase Storage
        let uploadURL = try await supabaseClient.storage
            .from("card-scans")
            .upload(
                path: filename,
                data: imageData,
                fileOptions: FileOptions(contentType: "image/jpeg")
            )
        
        // Return public URL
        let publicURL = supabaseClient.storage
            .from("card-scans")
            .getPublicURL(path: filename)
        
        return publicURL
    }
    
    /// Analyze card via Supabase Edge Function
    func analyzeCard(
        imageURL: String,
        cardType: CardType,
        isPremium: Bool
    ) async throws -> ScanResult {
        let deviceId = await getDeviceId()
        
        let request = AnalyzeCardRequest(
            imageUrl: imageURL,
            cardType: cardType.rawValue,
            deviceId: deviceId,
            isPremium: isPremium
        )
        
        let response: AnalyzeCardResponse = try await networkClient.request(
            endpoint: .analyzeCard,
            method: .post,
            body: request
        )
        
        // Map response to domain model
        return ScanResult(from: response)
    }
    
    // MARK: - Private Helpers
    
    private func getDeviceId() async -> String {
        // Generate or retrieve persistent device UUID
        if let existingId = UserDefaults.standard.string(forKey: "deviceId") {
            return existingId
        }
        
        let newId = UUID().uuidString
        UserDefaults.standard.set(newId, forKey: "deviceId")
        return newId
    }
}

// MARK: - Request/Response Models

struct AnalyzeCardRequest: Encodable {
    let imageUrl: String
    let cardType: String
    let deviceId: String
    let isPremium: Bool
}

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
```

---

#### SubscriptionService

**Responsibility**: Manage StoreKit 2 subscriptions and entitlement checks.

**Key Features**:
- Automatic transaction observation
- Receipt validation
- Restore purchases
- Subscription status caching

```swift
import StoreKit
import Combine

@MainActor
class SubscriptionService: ObservableObject {
    // MARK: - Published State
    @Published private(set) var subscriptionStatus: SubscriptionStatus = .free
    @Published private(set) var products: [Product] = []
    
    // MARK: - Product IDs
    private let monthlyProductId = "com.crispgrade.monthly"
    private let annualProductId = "com.crispgrade.annual"
    
    private var updateTask: Task<Void, Never>?
    
    // MARK: - Initialization
    init() {
        updateTask = Task {
            await observeTransactionUpdates()
        }
        
        Task {
            await loadProducts()
            await updateSubscriptionStatus()
        }
    }
    
    deinit {
        updateTask?.cancel()
    }
    
    // MARK: - Public API
    
    /// Check if user has active premium subscription
    func isPremiumUser() -> Bool {
        switch subscriptionStatus {
        case .subscribed, .cancelled:
            return true
        case .free, .expired:
            return false
        }
    }
    
    /// Load available subscription products
    func loadProducts() async {
        do {
            products = try await Product.products(
                for: [monthlyProductId, annualProductId]
            )
        } catch {
            Logger.error("Failed to load products: \(error)")
        }
    }
    
    /// Purchase a subscription product
    func purchase(_ product: Product) async throws -> Transaction? {
        let result = try await product.purchase()
        
        switch result {
        case .success(let verification):
            let transaction = try checkVerified(verification)
            await transaction.finish()
            await updateSubscriptionStatus()
            return transaction
            
        case .userCancelled:
            return nil
            
        case .pending:
            return nil
            
        @unknown default:
            return nil
        }
    }
    
    /// Restore previous purchases
    func restorePurchases() async throws {
        try await AppStore.sync()
        await updateSubscriptionStatus()
    }
    
    // MARK: - Private Methods
    
    private func observeTransactionUpdates() async {
        for await result in Transaction.updates {
            guard case .verified(let transaction) = result else {
                continue
            }
            
            await transaction.finish()
            await updateSubscriptionStatus()
        }
    }
    
    private func updateSubscriptionStatus() async {
        var highestStatus: SubscriptionStatus = .free
        var latestTransaction: Transaction?
        
        // Check for active subscriptions
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result else {
                continue
            }
            
            // Check if transaction is for our subscription products
            if transaction.productID == monthlyProductId ||
               transaction.productID == annualProductId {
                
                // Check expiration
                if let expirationDate = transaction.expirationDate {
                    if expirationDate > Date() {
                        if transaction.revocationDate == nil {
                            highestStatus = .subscribed
                        } else {
                            highestStatus = .cancelled
                        }
                        latestTransaction = transaction
                    } else {
                        highestStatus = .expired
                    }
                }
            }
        }
        
        subscriptionStatus = highestStatus
        
        // Cache status
        UserDefaults.standard.set(
            highestStatus.rawValue,
            forKey: "subscriptionStatus"
        )
        
        if let expiryDate = latestTransaction?.expirationDate {
            UserDefaults.standard.set(
                expiryDate,
                forKey: "subscriptionExpiryDate"
            )
        }
    }
    
    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .unverified:
            throw SubscriptionError.verificationFailed
        case .verified(let safe):
            return safe
        }
    }
}

// MARK: - Supporting Types

enum SubscriptionStatus: String, Codable {
    case free
    case subscribed
    case expired
    case cancelled
}

enum SubscriptionError: Error {
    case verificationFailed
    case productNotFound
}
```

---

#### ScanCountService

**Responsibility**: Track daily scan usage and enforce free tier limits.

```swift
import Foundation

class ScanCountService {
    private let userDefaults = UserDefaults.standard
    
    private let scanCountKey = "dailyScanCount"
    private let lastResetDateKey = "lastScanResetDate"
    
    private let maxDailyScans = 3
    
    // MARK: - Public API
    
    /// Check if user can perform another scan
    func canScan() -> Bool {
        resetIfNeeded()
        return currentScanCount() < maxDailyScans
    }
    
    /// Get remaining scans for today
    func remainingScans() -> Int {
        resetIfNeeded()
        return max(0, maxDailyScans - currentScanCount())
    }
    
    /// Increment scan count
    func incrementScanCount() {
        resetIfNeeded()
        let current = currentScanCount()
        userDefaults.set(current + 1, forKey: scanCountKey)
    }
    
    /// Reset scan count (called at midnight)
    func resetCount() {
        userDefaults.set(0, forKey: scanCountKey)
        userDefaults.set(Date(), forKey: lastResetDateKey)
    }
    
    // MARK: - Private Helpers
    
    private func currentScanCount() -> Int {
        userDefaults.integer(forKey: scanCountKey)
    }
    
    private func lastResetDate() -> Date? {
        userDefaults.object(forKey: lastResetDateKey) as? Date
    }
    
    private func resetIfNeeded() {
        guard let lastReset = lastResetDate() else {
            resetCount()
            return
        }
        
        // Check if we've crossed midnight
        let calendar = Calendar.current
        if !calendar.isDateInToday(lastReset) {
            resetCount()
        }
    }
}
```

---

#### HistoryService

**Responsibility**: Persist and retrieve scan history using Core Data.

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
        
        persistentContainer.loadPersistentStores { _, error in
            if let error = error {
                fatalError("Failed to load Core Data stack: \(error)")
            }
        }
    }
    
    // MARK: - Public API
    
    /// Save a scan result to history
    func saveScan(_ result: ScanResult, image: UIImage?) async throws {
        let context = viewContext
        
        await context.perform {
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
            }
            
            // Encode factors as JSON
            if let factorsData = try? JSONEncoder().encode(result.factors),
               let factorsJSON = String(data: factorsData, encoding: .utf8) {
                savedScan.factorsJSON = factorsJSON
            }
            
            do {
                try context.save()
            } catch {
                Logger.error("Failed to save scan: \(error)")
                throw HistoryError.saveFailed
            }
        }
    }
    
    /// Fetch scan history with optional filters
    func fetchHistory(
        filter: HistoryFilter? = nil,
        sort: HistorySort = .newestFirst
    ) async throws -> [SavedScan] {
        let context = viewContext
        
        return await context.perform {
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
                return try context.fetch(request)
            } catch {
                Logger.error("Failed to fetch history: \(error)")
                throw HistoryError.fetchFailed
            }
        }
    }
    
    /// Delete a specific scan
    func deleteScan(_ scanID: UUID) async throws {
        let context = viewContext
        
        await context.perform {
            let request = SavedScan.fetchRequest()
            request.predicate = NSPredicate(format: "id == %@", scanID as CVarArg)
            
            do {
                if let scan = try context.fetch(request).first {
                    context.delete(scan)
                    try context.save()
                }
            } catch {
                Logger.error("Failed to delete scan: \(error)")
                throw HistoryError.deleteFailed
            }
        }
    }
    
    /// Delete scans older than 30 days (free tier only)
    func deleteOldScansIfNeeded() async throws {
        guard !subscriptionService.isPremiumUser() else {
            return // Premium users keep all history
        }
        
        let context = viewContext
        let thirtyDaysAgo = Calendar.current.date(
            byAdding: .day,
            value: -30,
            to: Date()
        )!
        
        await context.perform {
            let request = SavedScan.fetchRequest()
            request.predicate = NSPredicate(format: "timestamp < %@", thirtyDaysAgo as NSDate)
            
            do {
                let oldScans = try context.fetch(request)
                for scan in oldScans {
                    context.delete(scan)
                }
                
                if !oldScans.isEmpty {
                    try context.save()
                    Logger.info("Deleted \(oldScans.count) old scans (30+ days)")
                }
            } catch {
                Logger.error("Failed to delete old scans: \(error)")
                throw HistoryError.deleteFailed
            }
        }
    }
    
    // MARK: - Private Helpers
    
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
        var compression: CGFloat = 0.9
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

enum HistoryError: Error {
    case saveFailed
    case fetchFailed
    case deleteFailed
}
```

---

#### ImageProcessingService

**Responsibility**: Preprocess images for optimal analysis quality.

```swift
import UIKit
import Vision
import CoreImage

actor ImageProcessingService {
    
    // MARK: - Public API
    
    /// Preprocess image: enhance quality, validate resolution
    func preprocessImage(_ image: UIImage) async throws -> UIImage {
        // Validate minimum resolution
        guard image.size.width >= 2000 && image.size.height >= 2000 else {
            throw ImageError.resolutionTooLow
        }
        
        // Apply brightness/contrast normalization
        let enhanced = try await enhanceImage(image)
        
        // Validate card detection
        let hasCard = try await detectCard(in: enhanced)
        guard hasCard else {
            throw ImageError.cardNotDetected
        }
        
        return enhanced
    }
    
    /// Validate image quality before upload
    func validateImageQuality(_ image: UIImage) async throws {
        // Check resolution
        let minResolution: CGFloat = 2000
        guard image.size.width >= minResolution || image.size.height >= minResolution else {
            throw ImageError.resolutionTooLow
        }
        
        // Check if image is blurry
        let isBlurry = try await detectBlur(in: image)
        if isBlurry {
            throw ImageError.tooBlurry
        }
    }
    
    // MARK: - Private Helpers
    
    private func enhanceImage(_ image: UIImage) async throws -> UIImage {
        guard let ciImage = CIImage(image: image) else {
            return image
        }
        
        let context = CIContext()
        
        // Apply auto-enhancement filters
        let filters = ciImage.autoAdjustmentFilters()
        var enhanced = ciImage
        
        for filter in filters {
            filter.setValue(enhanced, forKey: kCIInputImageKey)
            if let output = filter.outputImage {
                enhanced = output
            }
        }
        
        // Convert back to UIImage
        guard let cgImage = context.createCGImage(enhanced, from: enhanced.extent) else {
            return image
        }
        
        return UIImage(cgImage: cgImage, scale: image.scale, orientation: image.imageOrientation)
    }
    
    private func detectCard(in image: UIImage) async throws -> Bool {
        guard let ciImage = CIImage(image: image) else {
            return false
        }
        
        return try await withCheckedThrowingContinuation { continuation in
            let request = VNDetectRectanglesRequest { request, error in
                if let error = error {
                    continuation.resume(throwing: error)
                    return
                }
                
                // Check if we detected a rectangle (likely the card)
                guard let results = request.results as? [VNRectangleObservation],
                      !results.isEmpty else {
                    continuation.resume(returning: false)
                    return
                }
                
                // Validate rectangle size (card should occupy significant portion of frame)
                let largestRect = results.max(by: { $0.boundingBox.size.area < $1.boundingBox.size.area })
                let area = largestRect?.boundingBox.size.area ?? 0
                
                // Card should occupy at least 30% of frame
                continuation.resume(returning: area > 0.3)
            }
            
            request.minimumAspectRatio = 0.5
            request.maximumAspectRatio = 1.0
            request.minimumSize = 0.3
            
            let handler = VNImageRequestHandler(ciImage: ciImage)
            do {
                try handler.perform([request])
            } catch {
                continuation.resume(throwing: error)
            }
        }
    }
    
    private func detectBlur(in image: UIImage) async throws -> Bool {
        guard let ciImage = CIImage(image: image) else {
            return false
        }
        
        // Use Laplacian variance to detect blur
        // Low variance = blurry image
        let context = CIContext()
        
        guard let filter = CIFilter(name: "CIAreaAverage") else {
            return false
        }
        
        filter.setValue(ciImage, forKey: kCIInputImageKey)
        filter.setValue(CIVector(cgRect: ciImage.extent), forKey: kCIInputExtentKey)
        
        guard let outputImage = filter.outputImage,
              let bitmap = context.createCGImage(outputImage, from: outputImage.extent) else {
            return false
        }
        
        // Simple blur detection: check edge sharpness
        // (In production, use more sophisticated algorithm)
        
        return false // Placeholder: implement proper blur detection
    }
}

// MARK: - Supporting Types

enum ImageError: Error, LocalizedError {
    case resolutionTooLow
    case tooBlurry
    case cardNotDetected
    case processingFailed
    
    var errorDescription: String? {
        switch self {
        case .resolutionTooLow:
            return "Image resolution is too low. Please capture a higher quality image."
        case .tooBlurry:
            return "Image is too blurry. Hold the camera steady and ensure good focus."
        case .cardNotDetected:
            return "Unable to detect card edges. Try using a plain background."
        case .processingFailed:
            return "Failed to process image. Please try again."
        }
    }
}

// MARK: - Extensions

extension CGSize {
    var area: CGFloat {
        width * height
    }
}
```

---

### Core Data Schema

#### SavedScan Entity

```xml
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
```

#### Indexes

```swift
// Add in Xcode Core Data model editor:
// Index on "timestamp" (descending) for chronological sorting
// Index on "recommendation" for filtering
// Index on "cardType" for filtering
```

#### Managed Object Subclass

```swift
import Foundation
import CoreData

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
    
    // MARK: - Convenience
    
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

## Supabase Backend Architecture

### Edge Function: analyze-card

**Runtime**: Deno (TypeScript)  
**Location**: `supabase/functions/analyze-card/index.ts`

#### Function Structure

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

interface AnalyzeCardRequest {
  imageUrl: string
  cardType: string
  deviceId: string
  isPremium: boolean
}

interface AnalyzeCardResponse {
  recommendation: "submit" | "maybe" | "skip"
  confidence: number
  factors: {
    centering: Factor
    corners: Factor
    edges: Factor
    surface: Factor
  }
  processingTimeMs: number
  timestamp: string
}

interface Factor {
  rating: "excellent" | "good" | "fair" | "poor"
  summary: string
  details: Record<string, any>
}

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    // Validate authentication
    const authHeader = req.headers.get("Authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return errorResponse("Missing or invalid Authorization header", 401)
    }

    // Parse request body
    const body: AnalyzeCardRequest = await req.json()
    
    // Validate required fields
    if (!body.imageUrl || !body.cardType || !body.deviceId) {
      return errorResponse("Missing required fields", 400)
    }

    // Check rate limit (free tier only)
    if (!body.isPremium) {
      const canProceed = await checkRateLimit(body.deviceId)
      if (!canProceed) {
        return rateLimitResponse()
      }
    }

    // Validate image quality
    const imageValidation = await validateImage(body.imageUrl)
    if (!imageValidation.valid) {
      return imageQualityResponse(imageValidation.issues)
    }

    // Analyze card with AI
    const analysis = await analyzeCardWithAI(body.imageUrl, body.cardType)

    // Calculate recommendation
    const recommendation = determineRecommendation(analysis)

    // Format response
    const response: AnalyzeCardResponse = {
      recommendation: recommendation.type,
      confidence: recommendation.confidence,
      factors: analysis.factors,
      processingTimeMs: Date.now() - startTime,
      timestamp: new Date().toISOString()
    }

    // Increment rate limit counter
    if (!body.isPremium) {
      await incrementRateLimit(body.deviceId)
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200
      }
    )

  } catch (error) {
    console.error("Analysis error:", error)
    return errorResponse(
      "An unexpected error occurred during analysis. Please try again.",
      500
    )
  }
})

// MARK: - Rate Limiting

async function checkRateLimit(deviceId: string): Promise<boolean> {
  const supabase = createSupabaseClient()
  
  // Check Redis/Supabase for device's scan count today
  const today = new Date().toISOString().split('T')[0]
  const key = `scan_count:${deviceId}:${today}`
  
  const { data, error } = await supabase
    .from('rate_limits')
    .select('count')
    .eq('key', key)
    .single()
  
  if (error || !data) {
    // No record = first scan today
    return true
  }
  
  return data.count < 3
}

async function incrementRateLimit(deviceId: string): Promise<void> {
  const supabase = createSupabaseClient()
  const today = new Date().toISOString().split('T')[0]
  const key = `scan_count:${deviceId}:${today}`
  
  // Upsert rate limit record
  await supabase
    .from('rate_limits')
    .upsert({
      key: key,
      device_id: deviceId,
      count: 1,
      date: today
    }, {
      onConflict: 'key',
      // Increment count if exists
      count: Deno.KV.increment
    })
}

// MARK: - Image Validation

interface ImageValidation {
  valid: boolean
  issues: string[]
}

async function validateImage(imageUrl: string): Promise<ImageValidation> {
  try {
    const response = await fetch(imageUrl)
    if (!response.ok) {
      return { valid: false, issues: ["image_not_accessible"] }
    }

    const blob = await response.blob()
    
    // Check file size (max 10MB)
    if (blob.size > 10_000_000) {
      return { valid: false, issues: ["file_too_large"] }
    }

    // Check MIME type
    if (!blob.type.startsWith("image/")) {
      return { valid: false, issues: ["invalid_file_type"] }
    }

    // Additional validations (resolution, blur detection) would go here
    // For MVP, basic checks are sufficient

    return { valid: true, issues: [] }
  } catch (error) {
    console.error("Image validation error:", error)
    return { valid: false, issues: ["validation_failed"] }
  }
}

// MARK: - AI Analysis

async function analyzeCardWithAI(
  imageUrl: string,
  cardType: string
): Promise<AIAnalysis> {
  const openaiKey = Deno.env.get("OPENAI_API_KEY")
  if (!openaiKey) {
    throw new Error("OpenAI API key not configured")
  }

  const prompt = buildAnalysisPrompt(cardType)

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openaiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "system",
          content: "You are an expert sports card grading specialist analyzing cards for submission worthiness."
        },
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: imageUrl } }
          ]
        }
      ],
      max_tokens: 1500,
      temperature: 0.3 // Lower temperature for consistent analysis
    })
  })

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`)
  }

  const result = await response.json()
  const content = result.choices[0].message.content

  // Parse structured JSON response from GPT-4
  const analysis = parseAIResponse(content)
  return analysis
}

function buildAnalysisPrompt(cardType: string): string {
  return `Analyze this ${cardType} trading card for professional grading worthiness. 

Evaluate these four factors:

1. **Centering**: Measure border widths and calculate deviation from 50/50. Report as ratio (e.g., "55/45 left-to-right").

2. **Corners**: Assess all four corners for sharpness, wear, whitening, or fraying. Rate each corner individually.

3. **Edges**: Examine all four edges for wear, chipping, discoloration. Rate each edge.

4. **Surface**: Check for scratches, print lines, stains, creases, or indentations.

For each factor, provide:
- **rating**: "excellent", "good", "fair", or "poor"
- **summary**: 1-2 sentences explaining what you observed
- **details**: Structured data (e.g., specific measurements, corner conditions)

Return your analysis as JSON in this exact format:

{
  "factors": {
    "centering": {
      "rating": "good",
      "summary": "Borders are well-balanced with slight left bias. Measures approximately 55/45 left-to-right.",
      "details": { "leftRight": "55/45", "topBottom": "50/50" }
    },
    "corners": {
      "rating": "excellent",
      "summary": "All four corners are sharp with no visible wear.",
      "details": { "topLeft": "excellent", "topRight": "excellent", "bottomLeft": "excellent", "bottomRight": "excellent" }
    },
    "edges": {
      "rating": "good",
      "summary": "Edges are clean with minor bottom whitening.",
      "details": { "top": "excellent", "right": "excellent", "bottom": "good", "left": "excellent" }
    },
    "surface": {
      "rating": "excellent",
      "summary": "Surface is clean with no visible damage.",
      "details": { "scratches": false, "printLines": false, "stains": false, "creases": false }
    }
  },
  "confidence": 85
}

Be objective and precise. Focus on observable defects, not speculation.`
}

interface AIAnalysis {
  factors: {
    centering: Factor
    corners: Factor
    edges: Factor
    surface: Factor
  }
  confidence: number
}

function parseAIResponse(content: string): AIAnalysis {
  // Extract JSON from response (GPT-4 may wrap in markdown code blocks)
  const jsonMatch = content.match(/```json\n([\s\S]*)\n```/) || 
                    content.match(/({[\s\S]*})/)
  
  if (!jsonMatch) {
    throw new Error("Failed to parse AI response")
  }

  const parsed = JSON.parse(jsonMatch[1])
  return parsed as AIAnalysis
}

// MARK: - Recommendation Logic

interface RecommendationResult {
  type: "submit" | "maybe" | "skip"
  confidence: number
}

function determineRecommendation(analysis: AIAnalysis): RecommendationResult {
  const { factors, confidence } = analysis
  const ratings = [
    factors.centering.rating,
    factors.corners.rating,
    factors.edges.rating,
    factors.surface.rating
  ]

  // Count factor ratings
  const excellentCount = ratings.filter(r => r === "excellent").length
  const goodCount = ratings.filter(r => r === "good").length
  const fairCount = ratings.filter(r => r === "fair").length
  const poorCount = ratings.filter(r => r === "poor").length

  // Decision logic
  if (poorCount > 0 || fairCount >= 2) {
    return { type: "skip", confidence }
  }

  if (confidence < 70 || fairCount === 1) {
    return { type: "maybe", confidence }
  }

  if (excellentCount + goodCount === 4) {
    return { type: "submit", confidence }
  }

  return { type: "maybe", confidence }
}

// MARK: - Error Responses

function errorResponse(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: "analysis_failed", message }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status
    }
  )
}

function rateLimitResponse(): Response {
  const secondsUntilMidnight = getSecondsUntilMidnight()
  return new Response(
    JSON.stringify({
      error: "rate_limit_exceeded",
      message: "Daily scan limit reached. Upgrade to premium for unlimited scans.",
      retryAfter: secondsUntilMidnight,
      upgradeUrl: "crispgrade://subscribe"
    }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 429
    }
  )
}

function imageQualityResponse(issues: string[]): Response {
  return new Response(
    JSON.stringify({
      error: "image_quality_insufficient",
      message: "Image quality is too low for accurate analysis.",
      issues
    }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400
    }
  )
}

function getSecondsUntilMidnight(): number {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(0, 0, 0, 0)
  return Math.floor((tomorrow.getTime() - now.getTime()) / 1000)
}
```

---

### Supabase Storage Configuration

#### Storage Bucket: `card-scans`

**Settings**:
```sql
-- Create bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('card-scans', 'card-scans', true);

-- Set lifecycle policy (auto-delete after 7 days)
UPDATE storage.buckets
SET lifecycle_rules = '[
  {
    "action": "delete",
    "condition": {
      "age": 7
    }
  }
]'::jsonb
WHERE id = 'card-scans';

-- Set file size limit (10MB)
UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'card-scans';
```

**Access Policy**:
```sql
-- Allow authenticated uploads (anon key)
CREATE POLICY "Allow uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'card-scans');

-- Allow public downloads (for AI processing)
CREATE POLICY "Allow public downloads"
ON storage.objects FOR SELECT
USING (bucket_id = 'card-scans');
```

---

### Rate Limiting Table

```sql
CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_rate_limits_device_date 
ON rate_limits(device_id, date);

-- Cleanup old rate limit records (run daily via cron)
CREATE OR REPLACE FUNCTION cleanup_old_rate_limits()
RETURNS void AS $$
BEGIN
  DELETE FROM rate_limits
  WHERE date < CURRENT_DATE - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;
```

---

## Data Models & State Management

### Domain Models

All models defined in Swift with `Codable` conformance for JSON serialization.

#### ScanResult

```swift
import Foundation

struct ScanResult: Codable, Identifiable {
    let id: UUID
    let timestamp: Date
    let imageURL: String?
    let cardType: CardType
    let recommendation: Recommendation
    let confidence: Int
    let factors: [CardFactor]
    let processingTimeMs: Int?
    
    init(from response: AnalyzeCardResponse) {
        self.id = UUID()
        self.timestamp = ISO8601DateFormatter().date(from: response.timestamp) ?? Date()
        self.imageURL = nil // Not stored in response
        self.cardType = CardType(rawValue: "unknown") ?? .other // Set by client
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
```

#### CardFactor

```swift
import SwiftUI

struct CardFactor: Codable, Identifiable {
    let id: UUID
    let name: FactorName
    let rating: FactorRating
    let summary: String
    let details: [String: AnyCodable]
    
    init(name: FactorName, from response: FactorResponse) {
        self.id = UUID()
        self.name = name
        self.rating = FactorRating(rawValue: response.rating) ?? .poor
        self.summary = response.summary
        self.details = response.details
    }
}

enum FactorName: String, Codable, CaseIterable {
    case centering
    case corners
    case edges
    case surface
    
    var displayName: String {
        rawValue.capitalized
    }
    
    var icon: String {
        switch self {
        case .centering: return "square.split.2x2"
        case .corners: return "square.fill.on.square"
        case .edges: return "square.on.square.dashed"
        case .surface: return "sparkles"
        }
    }
    
    var description: String {
        switch self {
        case .centering:
            return "Measures how evenly the borders are distributed around the card image."
        case .corners:
            return "Evaluates sharpness and condition of all four corners."
        case .edges:
            return "Assesses the condition of all four edges for wear or damage."
        case .surface:
            return "Checks for scratches, print defects, stains, or creases."
        }
    }
}

enum FactorRating: String, Codable {
    case excellent
    case good
    case fair
    case poor
    
    var color: Color {
        switch self {
        case .excellent: return .green
        case .good: return .blue
        case .fair: return .orange
        case .poor: return .red
        }
    }
    
    var displayName: String {
        rawValue.capitalized
    }
}
```

#### Recommendation

```swift
enum Recommendation: String, Codable {
    case submit
    case maybe
    case skip
    
    var displayName: String {
        switch self {
        case .submit: return "Submit"
        case .maybe: return "Maybe"
        case .skip: return "Skip"
        }
    }
    
    var headline: String {
        switch self {
        case .submit:
            return "This card looks worth submitting for grading"
        case .maybe:
            return "Consider the condition factors carefully"
        case .skip:
            return "This card may not justify grading costs"
        }
    }
    
    var color: Color {
        switch self {
        case .submit: return .green
        case .maybe: return .yellow
        case .skip: return .red
        }
    }
    
    var icon: String {
        switch self {
        case .submit: return "checkmark.circle.fill"
        case .maybe: return "exclamationmark.triangle.fill"
        case .skip: return "xmark.circle.fill"
        }
    }
}
```

#### CardType

```swift
enum CardType: String, Codable, CaseIterable {
    case pokemon
    case baseball
    case basketball
    case football
    case other
    
    var displayName: String {
        switch self {
        case .pokemon: return "Pokémon"
        case .baseball: return "Baseball"
        case .basketball: return "Basketball"
        case .football: return "Football"
        case .other: return "Other"
        }
    }
    
    var icon: String {
        switch self {
        case .pokemon: return "🎮"
        case .baseball: return "⚾️"
        case .basketball: return "🏀"
        case .football: return "🏈"
        case .other: return "🃏"
        }
    }
}
```

---

### State Management Strategy

**Pattern**: MVVM with Combine publishers

**State Flow**:
1. User interacts with View
2. View calls ViewModel method
3. ViewModel updates `@Published` state
4. Service layer performs async operations
5. ViewModel updates state based on results
6. SwiftUI automatically re-renders View

**Example State Flow: Scan Card**

```
User taps "Scan Card"
    ↓
HomeView presents ScanView
    ↓
ScanViewModel.captureCard() called
    ↓
ScanService.uploadImage() → Supabase Storage
    ↓
ScanService.analyzeCard() → Edge Function
    ↓
ScanViewModel.scanState = .success(result)
    ↓
ResultsView automatically presented (SwiftUI binding)
```

---

## Networking Layer

### NetworkClient Architecture

**Design Goals**:
- Type-safe API endpoints
- Automatic retry with exponential backoff
- Comprehensive error handling
- Request/response logging
- Timeout management

#### NetworkClient Implementation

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
        request.setValue("CrispGrade-iOS/1.0", forHTTPHeaderField: "User-Agent")
        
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

---

### RequestRetryHandler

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

---

### NetworkError

```swift
import Foundation

enum NetworkError: Error, LocalizedError {
    case invalidURL
    case invalidResponse
    case httpError(statusCode: Int, data: Data)
    case decodingFailed(Error)
    case networkError(Error)
    case imageProcessingFailed
    case imageTooLarge
    case rateLimitExceeded(retryAfter: Int)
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
        case .imageProcessingFailed:
            return "Failed to process image"
        case .imageTooLarge:
            return "Image file is too large (max 10MB)"
        case .rateLimitExceeded(let retryAfter):
            let hours = retryAfter / 3600
            return "Daily scan limit reached. Try again in \(hours) hours."
        case .unknown:
            return "An unexpected error occurred. Please try again."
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

## Offline Capabilities

### Design Strategy

**Online-First Approach**: CrispGrade requires network connectivity for scanning (AI analysis is cloud-based). However, certain features work offline:

**Offline-Capable Features**:
1. ✅ View scan history
2. ✅ Browse saved scans
3. ✅ Delete scans
4. ✅ Filter/sort history
5. ✅ View app settings
6. ❌ Perform new scans (requires network)
7. ❌ Upload images (requires network)

---

### Network Status Monitoring

```swift
import Network
import Combine

class NetworkMonitor: ObservableObject {
    @Published private(set) var isConnected: Bool = true
    @Published private(set) var connectionType: ConnectionType = .wifi
    
    private let monitor = NWPathMonitor()
    private let queue = DispatchQueue(label: "NetworkMonitor")
    
    enum ConnectionType {
        case wifi
        case cellular
        case ethernet
        case unknown
    }
    
    init() {
        monitor.pathUpdateHandler = { [weak self] path in
            DispatchQueue.main.async {
                self?.isConnected = path.status == .satisfied
                self?.connectionType = self?.getConnectionType(path) ?? .unknown
            }
        }
        monitor.start(queue: queue)
    }
    
    deinit {
        monitor.cancel()
    }
    
    private func getConnectionType(_ path: NWPath) -> ConnectionType {
        if path.usesInterfaceType(.wifi) {
            return .wifi
        } else if path.usesInterfaceType(.cellular) {
            return .cellular
        } else if path.usesInterfaceType(.wiredEthernet) {
            return .ethernet
        } else {
            return .unknown
        }
    }
}
```

**Usage in ViewModel**:

```swift
@StateObject private var networkMonitor = NetworkMonitor()

func captureCard(_ image: UIImage) async {
    // Check network before attempting scan
    guard networkMonitor.isConnected else {
        errorMessage = "No internet connection. Scanning requires network access."
        return
    }
    
    // Proceed with scan...
}
```

---

### Failed Scan Queue (Future Enhancement)

**V1**: No offline queue (user must retry manually when online)

**V2 Consideration**: Queue failed scans for automatic retry when network restored

```swift
// Future implementation
class ScanQueueService {
    func queueScan(_ image: UIImage, cardType: CardType) {
        // Save to Core Data with "pending" status
    }
    
    func processQueue() async {
        // When network restored, process queued scans
    }
}
```

---

## Subscription Management

### StoreKit 2 Integration

#### SubscriptionService (detailed)

See [SubscriptionService](#subscriptionservice) section above for full implementation.

**Key Features**:
- Automatic transaction updates
- Receipt validation via StoreKit 2
- Subscription status caching (UserDefaults)
- Restore purchases support

---

### Subscription Products Configuration

**App Store Connect Setup**:

1. Create subscription group: "CrispGrade Premium"
2. Add products:
   - **Monthly**: `com.crispgrade.monthly`
     - Price: $4.99 USD (tier 5)
     - Duration: 1 month
     - Auto-renewable: Yes
   - **Annual**: `com.crispgrade.annual`
     - Price: $29.99 USD (tier 30)
     - Duration: 1 year
     - Auto-renewable: Yes
     - Promotional text: "Best value - save 40%"

**Localized Descriptions**:
```
Title: CrispGrade Premium
Description: Unlimited card scans, batch mode, and export capabilities.

Monthly Plan: $4.99/month
Annual Plan: $29.99/year (save 40%)
```

---

### Subscription Status Persistence

**Storage**: UserDefaults (synced via StoreKit, not manual)

```swift
extension UserDefaults {
    var subscriptionStatus: SubscriptionStatus {
        get {
            guard let rawValue = string(forKey: "subscriptionStatus") else {
                return .free
            }
            return SubscriptionStatus(rawValue: rawValue) ?? .free
        }
        set {
            set(newValue.rawValue, forKey: "subscriptionStatus")
        }
    }
    
    var subscriptionExpiryDate: Date? {
        get {
            object(forKey: "subscriptionExpiryDate") as? Date
        }
        set {
            set(newValue, forKey: "subscriptionExpiryDate")
        }
    }
}
```

---

### Paywall UI Integration

**Trigger Points**:
1. 4th scan attempt (free tier limit)
2. Batch mode access (premium only)
3. Export feature access (premium only)
4. Settings → "Upgrade to Premium" button

**PaywallView**:

```swift
struct PaywallView: View {
    @StateObject private var viewModel: SubscriptionViewModel
    @Environment(\.dismiss) private var dismiss
    
    var body: some View {
        VStack(spacing: 24) {
            // Header
            VStack(spacing: 8) {
                Image(systemName: "star.fill")
                    .font(.system(size: 60))
                    .foregroundColor(.yellow)
                
                Text("Upgrade to Premium")
                    .font(.title.bold())
                
                Text("You've used your 3 free scans today")
                    .font(.subheadline)
                    .foregroundColor(.secondary)
            }
            
            // Subscription cards
            VStack(spacing: 16) {
                ForEach(viewModel.products) { product in
                    SubscriptionCard(
                        product: product,
                        isSelected: viewModel.selectedProduct == product
                    )
                    .onTapGesture {
                        viewModel.selectedProduct = product
                    }
                }
            }
            
            // Feature comparison
            FeatureComparisonView()
            
            Spacer()
            
            // Purchase button
            Button(action: {
                Task {
                    await viewModel.purchase()
                }
            }) {
                Text("Start Premium")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(Color.accentColor)
                    .foregroundColor(.white)
                    .cornerRadius(12)
            }
            .disabled(viewModel.isProcessing)
            
            // Restore purchases
            Button("Restore Purchases") {
                Task {
                    await viewModel.restorePurchases()
                }
            }
            .font(.footnote)
            .foregroundColor(.secondary)
            
            // Dismiss (for free users who want to wait)
            Button("Maybe Later") {
                dismiss()
            }
            .font(.footnote)
            .foregroundColor(.secondary)
        }
        .padding()
    }
}
```

---

## Security & API Key Management

### API Key Storage

**Keychain Storage**: All sensitive keys stored in iOS Keychain

```swift
import Security

class KeychainService {
    
    enum Key: String {
        case supabaseAnonKey
        case supabaseURL
    }
    
    static func save(_ value: String, for key: Key) {
        let data = value.data(using: .utf8)!
        
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.rawValue,
            kSecValueData as String: data
        ]
        
        SecItemDelete(query as CFDictionary) // Delete existing
        SecItemAdd(query as CFDictionary, nil)
    }
    
    static func get(_ key: Key) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key.rawValue,
            kSecReturnData as String: true
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        guard status == errSecSuccess,
              let data = result as? Data,
              let string = String(data: data, encoding: .utf8) else {
            return nil
        }
        
        return string
    }
}
```

**Config.swift**:

```swift
struct Config {
    static var supabaseURL: String {
        KeychainService.get(.supabaseURL) ?? ""
    }
    
    static var supabaseAnonKey: String {
        KeychainService.get(.supabaseAnonKey) ?? ""
    }
    
    // Initialize on first launch
    static func initialize() {
        if KeychainService.get(.supabaseURL) == nil {
            KeychainService.save("YOUR_SUPABASE_URL", for: .supabaseURL)
        }
        if KeychainService.get(.supabaseAnonKey) == nil {
            KeychainService.save("YOUR_SUPABASE_ANON_KEY", for: .supabaseAnonKey)
        }
    }
}
```

**App Initialization**:

```swift
@main
struct CrispGradeApp: App {
    init() {
        Config.initialize()
    }
    
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
```

---

### Data Encryption

**Local Data**: Core Data encrypted automatically via iOS Data Protection (when device locked)

**In-Transit**: All network communication over HTTPS/TLS 1.3

**Image Storage**: Supabase Storage with public URLs (images are not sensitive—cards are publicly traded collectibles)

---

### Authentication Security

**No User Accounts**: No passwords, no personal information collected

**Anonymous Access**: Supabase anon key used for all requests

**Rate Limiting**: Device UUID-based, not tied to personal identity

**Privacy**: Device ID is randomly generated UUID, not IDFA or other tracking identifier

---

## Performance Targets

### Response Time Targets

| Operation | Target | Max Acceptable | Measurement |
|-----------|--------|----------------|-------------|
| App Launch (cold) | <2s | 3s | Time to home screen interactive |
| App Launch (warm) | <1s | 1.5s | From background to foreground |
| Camera Open | <1s | 1.5s | Tap scan button to camera view |
| Image Upload | <3s | 5s | Full-res JPEG to Supabase Storage |
| AI Analysis | <5s | 10s | Supabase Edge Function processing |
| Total Scan Time | <8s | 15s | Capture to results display |
| History Load | <1s | 2s | 100 scans with thumbnails |
| Subscription Check | <500ms | 1s | StoreKit status query |

---

### Memory Targets

| Scenario | Target | Max Acceptable |
|----------|--------|----------------|
| Idle (home screen) | <80MB | 120MB |
| Camera active | <150MB | 200MB |
| Processing scan | <250MB | 350MB |
| Viewing history (100 scans) | <180MB | 250MB |

**Memory Management**:
- Aggressively release camera resources when dismissed
- Lazy-load history thumbnails (only visible cells)
- Clear image cache when entering background
- Use `autoreleasepool` for batch operations

---

### Battery Impact Targets

| Operation | Target Battery Drain |
|-----------|---------------------|
| 10 scans (including camera + upload + analysis) | <5% |
| 1 hour idle in background | <1% |
| Continuous camera use (5 minutes) | <2% |

**Battery Optimization**:
- Minimize camera warm-up time
- Use efficient image compression
- Batch network requests where possible
- No background processing (foreground-only app)

---

### Image Upload Size Limits

| Image Type | Max Size | Quality |
|-----------|----------|---------|
| Full scan upload | 10MB | JPEG 90% |
| Thumbnail storage | 500KB | JPEG 75% |

**Image Preprocessing**:
- Downsample to 4000x4000px max (retains quality for AI)
- JPEG compression over PNG (smaller files)
- Strip EXIF metadata (privacy + size reduction)

---

## Scalability Considerations

### Edge Function Cold Starts

**Challenge**: Deno Edge Functions have ~100-500ms cold start latency

**Mitigation Strategies**:
1. **Keep-Alive Ping**: Periodic health check request to keep function warm (Supabase handles automatically)
2. **User Expectation**: Show "Analyzing..." loading state (users tolerate up to 10s for AI processing)
3. **Concurrent Requests**: Supabase auto-scales—multiple users don't block each other

**Monitoring**:
- Track `processingTimeMs` in API response
- Alert if p95 latency exceeds 10s

---

### AI Provider Rate Limiting

**OpenAI GPT-4 Vision Limits**:
- Tier 1: 500 requests/day, 10 requests/minute
- Tier 2: 5,000 requests/day, 60 requests/minute
- Tier 3+: Custom limits

**Scaling Plan**:
1. **Start**: Tier 1 (sufficient for beta testing)
2. **At 100 DAU**: Upgrade to Tier 2
3. **At 1000 DAU**: Upgrade to Tier 3 or negotiate enterprise pricing
4. **Alternative**: Implement custom fine-tuned model (GPT-4 Vision fine-tuning or open-source alternative)

**Cost Estimation**:
- GPT-4 Vision: ~$0.01-0.02 per image
- 1000 scans/day = $10-20/day = $300-600/month
- Break-even: ~120 subscribers at $4.99/mo

---

### Supabase Storage Scaling

**Storage Costs**:
- Supabase: $0.021/GB/month
- 10,000 scans/month × 3MB avg = 30GB = $0.63/month
- Auto-deletion after 7 days limits storage accumulation

**Storage Optimization**:
- Compress uploads to JPEG 90% (balances quality + size)
- Implement CDN caching for frequently accessed images (Supabase Storage includes CDN)

---

### Rate Limiting Scalability

**Current**: Device UUID stored in Supabase table (`rate_limits`)

**Scaling Considerations**:
- 10,000 DAU × 3 scans = 30,000 daily lookups
- Supabase Postgres can handle millions of reads/day
- Add index on `device_id` and `date` for fast lookups

**Alternative** (if Postgres becomes bottleneck):
- Redis-based rate limiting (Upstash Redis + Supabase integration)
- In-memory cache with distributed locking

---

### Database Performance

**Core Data (Local)**:
- Handles 10,000+ scans easily on-device
- Indexes on `timestamp`, `recommendation`, `cardType`
- Batch delete operations for free tier cleanup

**Supabase Postgres**:
- `rate_limits` table: indexed, auto-cleanup via cron
- No user data stored server-side (stateless architecture)

---

### Cost Projections

| Users (DAU) | Scans/Day | AI Cost/Month | Storage/Month | Supabase/Month | Total/Month |
|-------------|-----------|---------------|---------------|----------------|-------------|
| 100 | 300 | $90 | $0.60 | $25 | $115 |
| 500 | 1,500 | $450 | $3 | $25 | $478 |
| 1,000 | 3,000 | $900 | $6 | $25 | $931 |
| 5,000 | 15,000 | $4,500 | $30 | $100 | $4,630 |

**Break-Even Analysis**:
- Monthly subscription: $4.99/mo
- Annual subscription: $29.99/yr ($2.50/mo equivalent)
- Target conversion: 10% of free users
- Break-even at ~200 subscribers ($1,000 MRR)

---

## Development & Deployment

### Environment Configuration

```swift
enum Environment {
    case development
    case staging
    case production
    
    static var current: Environment {
        #if DEBUG
        return .development
        #else
        return .production
        #endif
    }
    
    var supabaseURL: String {
        switch self {
        case .development:
            return "https://dev-project.supabase.co"
        case .staging:
            return "https://staging-project.supabase.co"
        case .production:
            return "https://prod-project.supabase.co"
        }
    }
    
    var analyticsEnabled: Bool {
        self == .production
    }
}
```

---

### Build Configurations

**Xcode Schemes**:
1. **Debug**: Development environment, verbose logging
2. **Release**: Production environment, minimal logging
3. **Beta**: Staging environment (for TestFlight)

**Info.plist Configuration**:
```xml
<key>SupabaseURL</key>
<string>$(SUPABASE_URL)</string>
<key>SupabaseAnonKey</key>
<string>$(SUPABASE_ANON_KEY)</string>
```

**User-Defined Build Settings**:
```
SUPABASE_URL = https://your-project.supabase.co
SUPABASE_ANON_KEY = your-anon-key-here
```

---

### Deployment Pipeline

**CI/CD Workflow** (GitHub Actions):

```yaml
name: iOS Build & Deploy

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run tests
        run: xcodebuild test -scheme CrispGrade -destination 'platform=iOS Simulator,name=iPhone 14'
  
  build:
    runs-on: macos-latest
    needs: test
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Build for TestFlight
        run: xcodebuild archive -scheme CrispGrade -archivePath build/CrispGrade.xcarchive
      - name: Export IPA
        run: xcodebuild -exportArchive -archivePath build/CrispGrade.xcarchive -exportPath build -exportOptionsPlist ExportOptions.plist
      - name: Upload to TestFlight
        run: xcrun altool --upload-app -f build/CrispGrade.ipa -u ${{ secrets.APPLE_ID }} -p ${{ secrets.APP_SPECIFIC_PASSWORD }}
```

---

### Versioning Strategy

**Semantic Versioning**: `MAJOR.MINOR.PATCH`
- **1.0.0**: Initial App Store release
- **1.1.0**: New feature (batch mode, export)
- **1.0.1**: Bug fixes, minor improvements

**Build Number**: Auto-incremented on each build

**Xcode Configuration**:
```
CURRENT_PROJECT_VERSION = 1
MARKETING_VERSION = 1.0.0
```

---

## Testing Strategy

### Unit Tests

**Coverage Targets**: 80%+ for service layer

**Test Suites**:
1. **ScanServiceTests**: Mocked network responses, image upload validation
2. **SubscriptionServiceTests**: Mocked StoreKit transactions
3. **ScanCountServiceTests**: Date/time logic, reset behavior
4. **HistoryServiceTests**: Core Data CRUD operations
5. **NetworkClientTests**: Retry logic, error handling

**Example Test**:

```swift
import XCTest
@testable import CrispGrade

class ScanServiceTests: XCTestCase {
    var sut: ScanService!
    var mockNetworkClient: MockNetworkClient!
    
    override func setUp() {
        mockNetworkClient = MockNetworkClient()
        sut = ScanService(networkClient: mockNetworkClient)
    }
    
    func testAnalyzeCard_Success() async throws {
        // Given
        let mockResponse = AnalyzeCardResponse(/* ... */)
        mockNetworkClient.mockResponse = mockResponse
        
        // When
        let result = try await sut.analyzeCard(
            imageURL: "https://test.jpg",
            cardType: .pokemon,
            isPremium: false
        )
        
        // Then
        XCTAssertEqual(result.recommendation, .submit)
        XCTAssertEqual(result.factors.count, 4)
    }
    
    func testAnalyzeCard_RateLimit() async {
        // Given
        mockNetworkClient.mockError = NetworkError.rateLimitExceeded(retryAfter: 3600)
        
        // When/Then
        do {
            _ = try await sut.analyzeCard(
                imageURL: "https://test.jpg",
                cardType: .pokemon,
                isPremium: false
            )
            XCTFail("Should throw rate limit error")
        } catch NetworkError.rateLimitExceeded(let retryAfter) {
            XCTAssertEqual(retryAfter, 3600)
        } catch {
            XCTFail("Unexpected error: \(error)")
        }
    }
}
```

---

### Integration Tests

**Test Scenarios**:
1. End-to-end scan flow (real Supabase, test AI endpoint)
2. Subscription purchase flow (StoreKit sandbox)
3. History persistence across app restarts
4. Network failure recovery

**Staging Environment**: Separate Supabase project for integration tests

---

### UI Tests

**Test Scenarios**:
1. Onboarding flow (first launch)
2. Scan card and view results
3. Hit paywall (free tier limit)
4. Purchase subscription
5. View and filter history
6. Settings navigation

**Example UI Test**:

```swift
import XCTest

class CrispGradeUITests: XCTestCase {
    
    func testScanFlow() throws {
        let app = XCUIApplication()
        app.launch()
        
        // Tap scan button
        app.buttons["Scan Card"].tap()
        
        // Camera view should appear
        XCTAssertTrue(app.staticTexts["Hold steady"].exists)
        
        // (Mock camera capture in test environment)
        
        // Results should appear
        XCTAssertTrue(app.staticTexts["Submit"].waitForExistence(timeout: 10))
    }
    
    func testPaywall() throws {
        let app = XCUIApplication()
        app.launchArguments = ["--test-free-tier-limit"]
        app.launch()
        
        // Attempt 4th scan
        app.buttons["Scan Card"].tap()
        
        // Paywall should appear
        XCTAssertTrue(app.staticTexts["Upgrade to Premium"].exists)
    }
}
```

---

### Performance Tests

**Xcode Metrics**:
- App launch time
- Memory usage during scan
- Network request latency
- Core Data query performance

**Example Performance Test**:

```swift
func testHistoryLoadPerformance() {
    measure(metrics: [XCTClockMetric()]) {
        _ = try! historyService.fetchHistory()
    }
}
```

---

### Beta Testing Plan

**TestFlight Distribution**:
1. **Internal Beta** (1-2 weeks): Development team
2. **Closed Beta** (2-4 weeks): 50 card collectors from Reddit/Discord
3. **Open Beta** (1 week): Public TestFlight link

**Beta Feedback Collection**:
- In-app feedback form (Settings → "Send Feedback")
- TestFlight feedback mechanism
- Discord beta channel for discussions

**Beta Exit Criteria**:
- <1% crash rate
- <5% API error rate
- >4.0 average rating in TestFlight
- All P0 bugs fixed

---

## Appendix: Implementation Checklist

### Phase 1: Foundation (Week 1-2)
- [ ] Xcode project setup with SwiftUI
- [ ] Core Data model definition
- [ ] Service layer architecture (empty implementations)
- [ ] Network client with retry logic
- [ ] Config and API key management (Keychain)
- [ ] Logger utility

### Phase 2: Camera & Scanning (Week 3-4)
- [ ] Camera view (AVFoundation integration)
- [ ] Card edge detection (Vision framework)
- [ ] Capture guidance UI
- [ ] Image preprocessing service
- [ ] Image upload to Supabase Storage
- [ ] ScanViewModel + ScanView UI

### Phase 3: Backend Integration (Week 4-5)
- [ ] Supabase Edge Function: analyze-card
- [ ] OpenAI GPT-4 Vision integration
- [ ] Rate limiting table + logic
- [ ] API response parsing
- [ ] Results view UI

### Phase 4: Subscriptions (Week 5-6)
- [ ] StoreKit 2 SubscriptionService
- [ ] Subscription products in App Store Connect
- [ ] PaywallView UI
- [ ] Restore purchases
- [ ] Subscription status caching

### Phase 5: History & Persistence (Week 6-7)
- [ ] HistoryService (Core Data CRUD)
- [ ] HistoryView UI with filtering/sorting
- [ ] Thumbnail compression
- [ ] 30-day auto-deletion (free tier)

### Phase 6: Polish & Testing (Week 7-8)
- [ ] Onboarding flow
- [ ] Settings view
- [ ] Error handling improvements
- [ ] Unit tests (80%+ coverage)
- [ ] UI tests (critical paths)
- [ ] Performance optimization
- [ ] Analytics integration

### Phase 7: Launch Prep (Week 9)
- [ ] App Store assets (screenshots, preview video)
- [ ] Privacy Policy & Terms of Service
- [ ] Beta testing (TestFlight)
- [ ] Bug fixes from beta feedback
- [ ] Final App Store submission

---

## Appendix: AI Model Recommendations

### Primary Recommendation: OpenAI GPT-4 Vision

**Pros**:
- State-of-the-art vision analysis
- Structured JSON output via prompt engineering
- Reliable detail extraction (centering, corner wear, etc.)
- Strong understanding of card grading context

**Cons**:
- Cost: ~$0.01-0.02 per image
- Rate limits (requires paid tier for scale)
- Latency: 3-5 seconds per analysis

**Implementation**: See Edge Function code above

---

### Backup Option: Google Cloud Vision API

**Use Case**: If OpenAI becomes cost-prohibitive or rate-limited

**Pros**:
- Lower cost (~$0.001 per image)
- Faster response times (1-2s)
- Object detection + OCR capabilities

**Cons**:
- Less sophisticated reasoning (requires more custom ML models)
- May need supplementary models for corner/edge analysis

**Implementation Strategy**:
1. Use Cloud Vision for initial card detection + defect identification
2. Train custom TensorFlow model for grading factor assessment
3. Combine results in Edge Function

---

### Future Option: Custom Fine-Tuned Model

**When to Consider**: >5,000 scans/day (cost optimization)

**Approach**:
1. Collect labeled dataset (1,000+ scans with expert grades)
2. Fine-tune GPT-4 Vision or train custom CNN
3. Host on dedicated infrastructure (Replicate, HuggingFace, or self-hosted)

**Cost Savings**: $0.001-0.005 per image (80-95% reduction)

---

## Document Control

**Version**: 1.0  
**Last Updated**: 2026-02-28  
**Status**: Ready for Implementation

**Review Status**:
- [x] Architecture defined
- [x] All PRD requirements addressed
- [x] Security measures specified
- [x] Performance targets established
- [x] Scalability considerations documented
- [ ] Development team review (pending)
- [ ] Security audit (pending)

**Next Steps**:
1. Development team kickoff
2. Xcode project initialization
3. Supabase project setup
4. Sprint 1 planning (Foundation phase)

---

**END OF ARCHITECTURE SPECIFICATION**
