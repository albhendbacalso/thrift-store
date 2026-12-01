# AI Integration

Two features use Google Gemini: AI style and occasion search, and the outfit recommender. Both are grounded. Gemini only ranks products that already exist in the database. It cannot create products, change prices, or invent items. Keyword search is the fallback.

## Model and settings

- Model name comes from `GEMINI_MODEL` (currently `gemini-3.1-flash-lite`).
- API key comes from `GEMINI_API_KEY`. It is read only by the backend and is never sent to the browser.
- The key is sent in the `x-goog-api-key` header.
- Requests ask for JSON output with temperature 0.2, which keeps the ranking steady.
- Each call times out after 20 seconds. On HTTP 429 or 503, the server retries once after 2 seconds.

## AI search flow

1. The user must be logged in. The query must be 2 to 200 characters.
2. `parseQuery` (`backend/src/utils/aiFilters.js`) reads simple filters from the text. For example, "tops under 500" gives category `tops` and a maximum of 50000 centavos (₱500).
3. The server loads matching available products from the database.
4. The server sends Gemini the candidate products: ID, name, category, size, condition, description, and price in pesos (`pricePhp`). Prices are sent in pesos so the model compares them correctly.
5. Gemini returns ranked product IDs with a short reason for each.
6. `validateRanking` (`backend/src/services/ai.service.js`) checks the response:
   - Every ID must match a candidate product. Unknown IDs are dropped.
   - Duplicate IDs are dropped.
   - At most 5 results are kept.
   - Each reason is cut to 200 characters.
7. The response contains product records from the database, each with its reason. The frontend labels these results "AI-Assisted."

## Fallback

If anything fails, the server returns keyword results instead of an error. This covers a missing key, a timeout, a 429 or 503 after the retry, invalid JSON, and invalid ranking output.

- The response status is HTTP 200.
- `meta.aiStatus` is `AI_UNAVAILABLE`.
- `meta.mode` is `keyword`.

This is the one exception to the rule that errors never return 200. The course rules allow it for the AI fallback. If no products match at all, `meta.aiStatus` is `NO_MATCHES`.

## Outfit recommender

- `POST /api/v1/outfits` takes one style: `streetwear`, `minimalist`, `y2k`, or `old-money`.
- It builds one item for each slot: tops, bottoms, outerwear, and shoes. Each item comes from available products.
- It uses the same grounding, validation, and fallback as AI search. The response includes `meta.mode` and `meta.aiStatus`.
- Invalid styles return `422 VALIDATION_FAILED` with the allowed values in `details`.

## Safeguards

- Login is required for both features.
- Rate limit: 10 requests per minute per signed-in user (`aiLimiter`).
- Input length is limited to 200 characters by the validator.
- The frontend renders AI text as plain text. It does not use `dangerouslySetInnerHTML`.
- If AI is unavailable, the page still works with keyword results and shows the AI status.

## Known limitations

- The reason text is written by the model. It can mention a detail that is not in the product record. Mitigations: the product itself comes from the database, the reason is short, and the results are labeled AI-Assisted. A prompt rule against invented details has not been confirmed.
- Model names change. During testing, `gemini-2.5-flash` returned 404 for this project and `gemini-3.8-flash` returned 503. The model is set by environment variable so it can change without a code change.
- The free tier has quotas. A 429 response triggers the fallback.
- Keyword fallback is simpler than the AI. It matches category, price, and words in the product text.
- On Render's free tier, the first AI call after idle time can be slow because the server is waking up.

## Planned, not built

- **AI-based price suggestion:** suggest a starting price from similar items' prices, condition, and category. This is documented as a future enhancement only. Estimated effort: 3 to 4 hours.