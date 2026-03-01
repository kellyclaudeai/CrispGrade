#!/bin/bash
# Script to generate remaining CrispGrade iOS mockups using nano-banana-pro
# Run from the mockups directory

SCRIPT_PATH="/opt/homebrew/lib/node_modules/openclaw/skills/nano-banana-pro/scripts/generate_image.py"

echo "Generating remaining CrispGrade mockups..."

# Onboarding Screen 1
uv run "$SCRIPT_PATH" \
  --prompt "iOS onboarding screen 1 of 3. Top right: gray 'Skip' link. Center: simple illustration of stacked sports cards with question mark icon (minimal flat design, green and gray colors). Below: bold headline 'Know Before You Grade' in 28pt. Below: regular text 'Stop wasting money on cards that come back PSA 6. Get instant AI-powered condition analysis.' (3 lines, 18pt, gray). Page indicator showing 3 dots: first green filled, others gray. Bottom: large green gradient button 'Next' full width with rounded corners. White background, plenty of white space, clean iOS style, SF Pro font." \
  --filename "13-onboarding-screen-1.png" \
  --resolution 2K

# Onboarding Screen 2
uv run "$SCRIPT_PATH" \
  --prompt "iOS onboarding screen 2 of 3. Top right: gray 'Skip' link. Center: vertical flow diagram with 3 steps. Step 1 shows camera icon with text 'Scan - Take a photo'. Step 2 shows robot icon with text 'AI Analyzes - Four factors'. Step 3 shows checkmark with text 'Decide - Get recommendation'. Simple icons, green and gray colors. Headline 'How It Works' in bold. Explanatory text below. Page indicator: 2nd dot filled green. Bottom: green 'Next' button. White background, iOS style." \
  --filename "14-onboarding-screen-2.png" \
  --resolution 2K

# Onboarding Screen 3
uv run "$SCRIPT_PATH" \
  --prompt "iOS onboarding screen 3 of 3. Top right: gray 'Skip' link (less prominent). Center: illustration of 3 card icons with green checkmarks (simple flat design). Headline 'Start with 3 Free Scans' bold 28pt. Body text: 'Try CrispGrade with 3 free scans every day. Love it? Upgrade to unlimited scans for $4.99/month.' Below: Premium benefits list with green checkmarks: 'Unlimited scans', 'Batch mode', 'Export reports', 'Full history' (14pt). Page indicator: 3rd dot filled green. Bottom: green gradient 'Get Started' button. White background, clean iOS onboarding style." \
  --filename "15-onboarding-screen-3.png" \
  --resolution 2K

# Error State: Image Quality
uv run "$SCRIPT_PATH" \
  --prompt "iOS error state screen. Center: large photo with exclamation badge icon (SF Symbol style, 80pt, yellow-orange). Below: bold headline 'Image Quality Too Low' in 24pt. Body text: 'We couldn't analyze this image. Please try again with better lighting and ensure the card fills the frame.' Expandable tips section with bullet points: 'Use plain background', 'Ensure good lighting', 'Hold camera steady', 'Fill the frame'. Bottom: green gradient 'Retake Photo' button. White background, plenty of space, iOS error state style." \
  --filename "16-error-image-quality.png" \
  --resolution 2K

# Error State: Network
uv run "$SCRIPT_PATH" \
  --prompt "iOS error state screen. Center: large wifi slash icon (SF Symbol style, 80pt, red). Below: bold headline 'No Internet Connection' in 24pt. Body text: 'CrispGrade requires an internet connection to analyze cards. Please check your connection and try again.' (16pt regular, gray). Bottom: gray outlined 'Try Again' button (secondary style). White background, minimalist error state, iOS native style." \
  --filename "17-error-network.png" \
  --resolution 2K

echo "✓ Mockup generation complete!"
