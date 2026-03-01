// Request/Response Types for analyze-card Edge Function
// These match the iOS app's data models

export interface AnalyzeCardRequest {
  imageUrl: string
  cardType: string
  deviceId: string
  isPremium: boolean
}

export interface AnalyzeCardResponse {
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

export interface Factor {
  rating: "excellent" | "good" | "fair" | "poor"
  summary: string
  details: Record<string, any>
}

export interface ErrorResponse {
  error: string
  message: string
  timestamp: string
}
