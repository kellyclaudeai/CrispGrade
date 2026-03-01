#!/bin/bash
# Test script for analyze-card Edge Function

set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Configuration
FUNCTION_URL="${FUNCTION_URL:-http://localhost:54321/functions/v1/analyze-card}"
ANON_KEY="${SUPABASE_ANON_KEY:-eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0}"

# Test card image URLs (replace with real card images)
GOOD_CARD_URL="${TEST_GOOD_CARD_URL:-https://example.com/good-pokemon-card.jpg}"
POOR_CARD_URL="${TEST_POOR_CARD_URL:-https://example.com/poor-pokemon-card.jpg}"

echo -e "${YELLOW}=== Testing analyze-card Edge Function ===${NC}\n"
echo "Function URL: $FUNCTION_URL"
echo ""

# Test 1: Valid Request (Good Card)
echo -e "${YELLOW}Test 1: Valid Request (Good Condition Card)${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"imageUrl\": \"$GOOD_CARD_URL\",
    \"cardType\": \"pokemon\",
    \"deviceId\": \"test-device-123\",
    \"isPremium\": false
  }")

echo "$RESPONSE" | jq '.'

RECOMMENDATION=$(echo "$RESPONSE" | jq -r '.recommendation // empty')
if [[ -n "$RECOMMENDATION" ]]; then
  echo -e "${GREEN}✓ Test 1 passed: Got recommendation '$RECOMMENDATION'${NC}\n"
else
  echo -e "${RED}✗ Test 1 failed: No recommendation in response${NC}\n"
  exit 1
fi

# Test 2: Valid Request (Poor Card)
echo -e "${YELLOW}Test 2: Valid Request (Poor Condition Card)${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"imageUrl\": \"$POOR_CARD_URL\",
    \"cardType\": \"sports\",
    \"deviceId\": \"test-device-456\",
    \"isPremium\": true
  }")

echo "$RESPONSE" | jq '.'

RECOMMENDATION=$(echo "$RESPONSE" | jq -r '.recommendation // empty')
if [[ -n "$RECOMMENDATION" ]]; then
  echo -e "${GREEN}✓ Test 2 passed: Got recommendation '$RECOMMENDATION'${NC}\n"
else
  echo -e "${RED}✗ Test 2 failed: No recommendation in response${NC}\n"
  exit 1
fi

# Test 3: Missing Fields
echo -e "${YELLOW}Test 3: Missing Required Fields${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "cardType": "pokemon"
  }')

echo "$RESPONSE" | jq '.'

ERROR=$(echo "$RESPONSE" | jq -r '.error // empty')
if [[ "$ERROR" == "analysis_failed" ]]; then
  echo -e "${GREEN}✓ Test 3 passed: Returned error for missing fields${NC}\n"
else
  echo -e "${RED}✗ Test 3 failed: Should return error for missing fields${NC}\n"
  exit 1
fi

# Test 4: Invalid Card Type
echo -e "${YELLOW}Test 4: Invalid Card Type${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "invalid",
    "deviceId": "test-device-789",
    "isPremium": false
  }')

echo "$RESPONSE" | jq '.'

ERROR=$(echo "$RESPONSE" | jq -r '.error // empty')
if [[ "$ERROR" == "analysis_failed" ]]; then
  echo -e "${GREEN}✓ Test 4 passed: Returned error for invalid cardType${NC}\n"
else
  echo -e "${RED}✗ Test 4 failed: Should return error for invalid cardType${NC}\n"
  exit 1
fi

# Test 5: Invalid URL Format
echo -e "${YELLOW}Test 5: Invalid URL Format${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "not-a-valid-url",
    "cardType": "pokemon",
    "deviceId": "test-device-999",
    "isPremium": false
  }')

echo "$RESPONSE" | jq '.'

ERROR=$(echo "$RESPONSE" | jq -r '.error // empty')
if [[ "$ERROR" == "analysis_failed" ]]; then
  echo -e "${GREEN}✓ Test 5 passed: Returned error for invalid URL${NC}\n"
else
  echo -e "${RED}✗ Test 5 failed: Should return error for invalid URL${NC}\n"
  exit 1
fi

# Test 6: Missing Authorization
echo -e "${YELLOW}Test 6: Missing Authorization Header${NC}"
RESPONSE=$(curl -s -X POST "$FUNCTION_URL" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon",
    "deviceId": "test-device-000",
    "isPremium": false
  }')

echo "$RESPONSE" | jq '.'

ERROR=$(echo "$RESPONSE" | jq -r '.error // empty')
if [[ "$ERROR" == "analysis_failed" ]]; then
  echo -e "${GREEN}✓ Test 6 passed: Returned error for missing auth${NC}\n"
else
  echo -e "${RED}✗ Test 6 failed: Should return error for missing auth${NC}\n"
  exit 1
fi

# Summary
echo -e "${GREEN}=== All Tests Passed! ===${NC}"
echo ""
echo "Next steps:"
echo "1. Set real card image URLs: export TEST_GOOD_CARD_URL=... and TEST_POOR_CARD_URL=..."
echo "2. Test with production: export FUNCTION_URL=https://your-project.supabase.co/functions/v1/analyze-card"
echo "3. Monitor logs: supabase functions logs analyze-card"
echo ""
