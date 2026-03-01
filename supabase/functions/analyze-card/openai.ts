// OpenAI GPT-4 Vision API client for card analysis

import type { AnalyzeCardResponse, Factor } from "./types.ts"
import { buildPrompt } from "./prompt.ts"

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")

interface OpenAIUsage {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string
    }
  }>
  usage: OpenAIUsage
}

interface ParsedAnalysis {
  centering: {
    rating: "excellent" | "good" | "fair" | "poor"
    summary: string
    details: Record<string, any>
  }
  corners: {
    rating: "excellent" | "good" | "fair" | "poor"
    summary: string
    details: Record<string, any>
  }
  edges: {
    rating: "excellent" | "good" | "fair" | "poor"
    summary: string
    details: Record<string, any>
  }
  surface: {
    rating: "excellent" | "good" | "fair" | "poor"
    summary: string
    details: Record<string, any>
  }
  recommendation: "submit" | "maybe" | "skip"
  confidence: number
}

/**
 * Analyze card image using OpenAI GPT-4 Vision API
 * @param imageUrl URL of the card image to analyze
 * @param cardType Type of card (pokemon, sports, magic, yugioh, other)
 * @returns Analysis result with recommendation, confidence, and 4-factor breakdown
 * @throws Error if OpenAI API fails (caller should fallback to mock)
 */
export async function analyzeWithOpenAI(
  imageUrl: string,
  cardType: string
): Promise<Omit<AnalyzeCardResponse, "processingTimeMs" | "timestamp">> {
  // Validate API key
  if (!OPENAI_API_KEY) {
    console.error("[OpenAI] OPENAI_API_KEY not configured")
    throw new Error("OpenAI API key not configured")
  }

  const prompt = buildPrompt(cardType)
  
  const requestBody = {
    model: "gpt-4-vision-preview",
    messages: [
      {
        role: "system",
        content: "You are an expert sports card grading assistant. Analyze card condition based on PSA/BGS standards."
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt
          },
          {
            type: "image_url",
            image_url: {
              url: imageUrl,
              detail: "high"
            }
          }
        ]
      }
    ],
    max_tokens: 1500,
    temperature: 0.2, // Lower temperature for consistent analysis
    response_format: { type: "json_object" }
  }

  console.log("[OpenAI] Sending request to GPT-4 Vision...")
  
  const startTime = Date.now()
  
  let openaiResponse: Response
  try {
    openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error("[OpenAI] Network error:", errorMessage)
    throw new Error(`OpenAI network error: ${errorMessage}`)
  }

  const requestTime = Date.now() - startTime
  console.log(`[OpenAI] Request completed in ${requestTime}ms`)

  if (!openaiResponse.ok) {
    const errorText = await openaiResponse.text()
    console.error("[OpenAI] API error:", openaiResponse.status, errorText)
    
    // Handle specific error codes
    if (openaiResponse.status === 429) {
      throw new Error("OpenAI rate limit exceeded")
    } else if (openaiResponse.status === 401) {
      throw new Error("OpenAI authentication failed")
    } else if (openaiResponse.status >= 500) {
      throw new Error("OpenAI server error")
    }
    
    throw new Error(`OpenAI API error: ${openaiResponse.status}`)
  }

  const data: OpenAIResponse = await openaiResponse.json()
  
  // Log usage for cost monitoring
  const usage = data.usage
  const estimatedCost = calculateCost(usage)
  console.log(`[OpenAI] Token usage: ${usage.prompt_tokens} prompt + ${usage.completion_tokens} completion = ${usage.total_tokens} total`)
  console.log(`[OpenAI] Estimated cost: $${estimatedCost}`)

  // Parse response
  const content = data.choices[0]?.message?.content
  if (!content) {
    console.error("[OpenAI] No content in response")
    throw new Error("OpenAI returned empty response")
  }

  let parsed: ParsedAnalysis
  try {
    parsed = JSON.parse(content)
  } catch (error) {
    console.error("[OpenAI] Failed to parse JSON response:", content)
    throw new Error("OpenAI returned invalid JSON")
  }

  return parseOpenAIResponse(parsed)
}

/**
 * Parse and validate OpenAI response structure
 * @param parsed Raw parsed JSON from OpenAI
 * @returns Validated analysis result
 */
function parseOpenAIResponse(
  parsed: ParsedAnalysis
): Omit<AnalyzeCardResponse, "processingTimeMs" | "timestamp"> {
  // Validate all required fields exist
  if (!parsed.centering || !parsed.corners || !parsed.edges || !parsed.surface) {
    console.error("[OpenAI] Missing required factor fields")
    throw new Error("OpenAI response missing required fields")
  }

  // Extract and validate factors
  const factors = {
    centering: validateFactor(parsed.centering, "centering"),
    corners: validateFactor(parsed.corners, "corners"),
    edges: validateFactor(parsed.edges, "edges"),
    surface: validateFactor(parsed.surface, "surface")
  }

  // Validate recommendation
  const recommendation = parsed.recommendation
  if (!["submit", "maybe", "skip"].includes(recommendation)) {
    console.warn(`[OpenAI] Invalid recommendation: ${recommendation}, defaulting to "maybe"`)
    return {
      recommendation: "maybe",
      confidence: 50,
      factors
    }
  }

  // Validate confidence or calculate fallback
  let confidence = parsed.confidence
  if (typeof confidence !== "number" || confidence < 0 || confidence > 100) {
    console.warn(`[OpenAI] Invalid confidence: ${confidence}, calculating fallback`)
    confidence = calculateConfidence(factors)
  }

  return {
    recommendation,
    confidence,
    factors
  }
}

/**
 * Validate individual factor structure
 * @param factor Factor to validate
 * @param name Name of factor (for logging)
 * @returns Validated factor
 */
function validateFactor(factor: any, name: string): Factor {
  const validRatings = ["excellent", "good", "fair", "poor"]
  
  if (!factor.rating || !validRatings.includes(factor.rating)) {
    console.warn(`[OpenAI] Invalid ${name} rating: ${factor.rating}, defaulting to "fair"`)
    factor.rating = "fair"
  }
  
  if (!factor.summary || typeof factor.summary !== "string") {
    console.warn(`[OpenAI] Invalid ${name} summary, using default`)
    factor.summary = `Unable to analyze ${name}`
  }
  
  if (!factor.details || typeof factor.details !== "object") {
    console.warn(`[OpenAI] Invalid ${name} details, using empty object`)
    factor.details = {}
  }

  return {
    rating: factor.rating,
    summary: factor.summary,
    details: factor.details
  }
}

/**
 * Calculate confidence score from factor ratings (fallback)
 * @param factors All four factors
 * @returns Confidence score (1-100)
 */
function calculateConfidence(factors: {
  centering: Factor
  corners: Factor
  edges: Factor
  surface: Factor
}): number {
  // Rating weights: excellent=10, good=7, fair=4, poor=1
  const ratingScores: Record<string, number> = {
    excellent: 10,
    good: 7,
    fair: 4,
    poor: 1
  }

  const scores = [
    ratingScores[factors.centering.rating] || 0,
    ratingScores[factors.corners.rating] || 0,
    ratingScores[factors.edges.rating] || 0,
    ratingScores[factors.surface.rating] || 0
  ]

  const average = scores.reduce((a, b) => a + b, 0) / scores.length
  const confidence = Math.round((average / 10) * 100)

  return Math.max(1, Math.min(100, confidence))
}

/**
 * Estimate cost of OpenAI API call
 * @param usage Token usage from API response
 * @returns Estimated cost in USD (as string)
 */
function calculateCost(usage: OpenAIUsage): string {
  // GPT-4 Vision pricing (as of 2024):
  // $0.01 per 1K prompt tokens
  // $0.03 per 1K completion tokens
  const promptCost = (usage.prompt_tokens / 1000) * 0.01
  const completionCost = (usage.completion_tokens / 1000) * 0.03
  const totalCost = promptCost + completionCost

  return totalCost.toFixed(4)
}
