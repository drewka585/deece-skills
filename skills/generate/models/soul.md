# Higgsfield SOUL V2 + Soul ID (image)

Higgsfield's own photo model for portraits, fashion and editorial stills. It does NOT
take reference photos in the generation call. Real photos go in once as a trained Soul ID
character, then every image uses that character id.

| Field | Value |
|---|---|
| Alias | `soul-v2` |
| Model ID | `higgsfield-ai/soul/v2/standard` (generation), `POST /v1/custom-references` (Soul ID training, catalog id `soul-id`) |
| Provider | Higgsfield (`api.higgsfield.ai`), prepaid USD balance |
| Method | Async: upload photos, train Soul ID, poll, submit, poll `status_url` |
| Type | Image |
| API key | `.env` -> `HF_KEY`, format `key-id:key-secret` |
| Docs | https://docs.higgsfield.ai/docs/models/soul-2/generate.md , https://docs.higgsfield.ai/docs/models/soul-id/create-character.md |
| Cost | $2.50 once per photo set (Soul ID) + $0.006 per 1080p image |
| Verified | No. Shape from the docs, mocked offline 2026-11-13, never run for real |

## Flow (script does all of it)

1. Hash the `--ref` files. If `state/higgsfield_soul_refs.json` already has a Soul ID for
   that photo set, skip to step 4.
2. Upload each photo (`POST /files/generate-upload-url`, then PUT, not billed), then
   `POST /v1/custom-references`:
   ```json
   {"name": "soul-<hash>", "model_version": "v2",
    "input_images": [{"type": "image_url", "image_url": "<public url>"}, ...]}
   ```
   1 to 100 images. The id is cached and the $2.50 is written to the spend ledger at
   submit (conservative: whether a failed training is refunded is not documented).
3. Poll `GET /v1/custom-references/{id}` until `completed` (`not_ready`, `queued`,
   `in_progress`, `completed`, `failed`). On `failed`, delete the cache entry and retry.
4. `POST /higgsfield-ai/soul/v2/standard` with an `Idempotency-Key`:
   ```json
   {"prompt": "...", "aspect_ratio": "16:9", "resolution": "1080p", "batch_size": 1,
    "enhance_prompt": false, "custom_reference_id": "<id>", "custom_reference_strength": 1.0}
   ```
   `aspect_ratio`: 9:16, 16:9, 4:3, 3:4, 1:1, 2:3, 3:2. `resolution`: 720p or 1080p.
   `batch_size` is 1 or 4 only. `custom_reference_strength` must be above 0.
5. Poll `status_url`. Completed output is `images[0].url`.

## Pricing

From `POST /estimate/<model id>` on 2026-11-13 (documented as non-generating, see
https://docs.higgsfield.ai/docs/concepts/billing-and-retention.md):

| Call | Credits | USD |
|---|---|---|
| `soul-id` training (2 photos, v2) | 40 | 2.50 |
| SOUL V2 16:9 1080p, batch 1 | 0.09 | 0.006 |
| SOUL V2 16:9 720p, batch 1 | 0.05 | 0.004 |
| SOUL V2 16:9 1080p, batch 4 | 0.36 | 0.023 |

16 credits = $1 on these estimates. The dry run adds the $2.50 only when the photo set
has no cached Soul ID, and the `--yes` gate catches it.

## Notes

- Higgsfield has no documented balance endpoint. `GET /marketing-studio/image/presets` is
  a free authenticated call that proves the key is live.
- Higgsfield's app asks for many photos for a Soul ID. The API minimum is 1. Two photos may
  give weaker likeness. Untested.
- Not chosen for the "Higgsfield own model" slot: Marketing Studio Image 2.0 Alpha /
  2.5 Flare / 2.5 Sunburst take up to 16 photos directly, but their params (quality
  low/medium/high, moderation auto/low) and Sunburst's per-token price ($8 image input,
  $30 image output per 1M) match OpenAI GPT Image, and Ads Studio names "GPT Image 2.5
  Flare". Grok Image 2.0 (up to 10 refs) is xAI's model.
