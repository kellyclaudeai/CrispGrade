# CrispGrade — Product Brief

**Project ID:** crispgrade-2026-02-24
**Date:** 2026-02-24
**Source:** research-lead (autonomous run, 2026-02-24 batch)
**Quinn scores:** Problem 86/100 · Solution 86/100

---

## What It Does

CrispGrade is an iOS app that helps sports card collectors decide whether a card is worth submitting for professional grading. Point your camera at a card → AI analyzes the four grading factors (centering, corners, edges, surface) → returns a "Submit / Maybe / Skip" recommendation with a plain-English condition summary.

**Positioning is critical:** CrispGrade is a pre-screening tool, not a grade predictor. Output language is "this card looks worth submitting" — never "this card will grade PSA 9." This distinction matters legally and practically.

---

## Problem

Professional grading (PSA, BGS, SGC) costs $20–50+ per card and takes weeks. Collectors constantly face the question: "Is this card good enough to be worth grading?" They currently eyeball it, post photos to Reddit/Discord for community opinions, or just pay to find out. The information gap burns money and time. A collector who submits 20 cards and gets 5 back at PSA 6 has wasted ~$300 on cards that aren't worth grading.

---

## Target Users

- Sports card collectors (Pokémon, baseball, football, basketball)
- Active on eBay, COMC, and card-specific subreddits/Discord
- Already paying PSA/BGS submission fees — high willingness to pay for tools
- Range from casual hobbyist to semi-pro flippers

---

## Core Features (MVP)

- **Card scanner** — tap to scan, auto-detects card in frame
- **4-factor analysis** — centering, corners, edges, surface (matches PSA grading rubric)
- **Recommendation** — Submit / Maybe / Skip with plain-English rationale per factor
- **Scan history** — saved scans with timestamps (useful when deciding on a batch)
- **Free tier** — 3 scans/day; paywall at 4th scan

---

## Business Model

Freemium → Subscription

- **Free:** 3 scans/day
- **Paid:** $4.99/mo or $29.99/yr — unlimited scans, batch mode (scan whole binder), export condition reports
- **Revenue thesis:** PSA processes ~10M cards/year. Even 0.1% of collectors using a $5/mo pre-grader = meaningful revenue. Low CAC via card community organic (Reddit, Discord, YouTube).

---

## App Name

**CrispGrade** — crispgrade.com (verify availability)

Rationale: "Crisp" signals condition quality (crisp edges, crisp corners = a well-preserved card). Self-descriptive, warm, memorable in the collecting community.

---

## Tech Stack

DEFAULT iOS — see docs/core/platform/ios/tech-stack.md

Architecture note: Identical to LeanPick (photo → Supabase Edge Function → structured JSON result). Reuse ScanService pattern with Config.supabaseAnonKey as Bearer token (no auth required).

---

## Platform & Scope

**Platform:** iOS
**Estimated stories:** 30–40 (simpler than LeanPick — no subscription gate complexity, single scan type)

---

## Notes

- **Do not output a PSA number.** Output Submit / Maybe / Skip. This is the key design constraint — grade numbers invite comparison to actual PSA results and create angry users when wrong. A recommendation framing is defensible ("the app helped me decide, I knew it wasn't a guaranteed grade").
- **Image quality matters more here than LeanPick** — card grading requires high-res, good lighting. Add guidance in the capture UI (lighting tip, flat surface reminder).
- **Pokémon + baseball are the highest-volume segments** — consider card-type selector so the AI knows what to look for (slabs vs raw, vintage vs modern).
- **Viral loop:** Share your scan result → "CrispGrade said submit and I got a PSA 9!" posts drive organic acquisition in card communities.
