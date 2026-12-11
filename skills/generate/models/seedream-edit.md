# Seedream 4.5 Edit (fal)

ByteDance's flagship edit model. Pick it when a new scene must keep a real person's face
from 2 to 10 reference photos and you want a flat price that does not grow with photo size.

| Field | Value |
|---|---|
| Alias | `seedream-edit` |
| Model ID | `fal-ai/bytedance/seedream/v4.5/edit` |
| Provider | fal.ai (prepaid USD balance) |
| Method | Sync (`https://fal.run/<model id>`) |
| Type | Image |
| API key | `.env` -> `FAL_KEY` |
| Docs | https://fal.ai/models/fal-ai/bytedance/seedream/v4.5/edit/llms.txt |
| Cost | $0.04 per image, flat (fal pricing API, 2026-11-13) |
| Verified | No. Shape from the docs, mocked offline 2026-11-13, never run for real |

## Endpoint

```
POST https://fal.run/fal-ai/bytedance/seedream/v4.5/edit
Authorization: Key $FAL_KEY
```

## Request format

```json
{"prompt": "...", "image_urls": ["data:image/png;base64,...", "data:image/png;base64,..."],
 "image_size": {"width": 2560, "height": 1440}}
```

- `image_urls` is required, up to 10 inputs (over 10, only the last 10 are used). The
  script sends each `--ref` as a base64 data URI, same as the other fal routes.
- `image_size`: width and height between 1920 and 4096, or total pixels between
  2560x1440 and 4096x4096. fal's `landscape_16_9` enum (1024x576) is below that floor, so
  the row carries `fal_sizes`: 16:9 -> 2560x1440, 9:16 -> 1440x2560, 1:1 -> 2048x2048,
  anything else -> `auto_2K`.
- Optional: `num_images` 1 to 6, `max_images`, `seed`, `enable_safety_checker`.
- Refer to the photos as "Figure 1", "Figure 2" or "IMAGE 1", "IMAGE 2" in the prompt.

## Response handling

`{"images": [{"url": "https://..."}]}`. The script's URL walker downloads the first one.

## Pricing

Read live from `GET https://api.fal.ai/v1/models/pricing?endpoint_id=fal-ai/bytedance/seedream/v4.5/edit`
(free, needs `FAL_KEY`): `unit_price 0.04, unit images`. Balance: `GET
https://api.fal.ai/v1/account/billing?expand=credits` -> `credits.current_balance` in USD.

## Notes

- Chosen over FLUX.2 [max] edit (`fal-ai/flux-2-max/edit`) for the 2026-11 thumbnail
  bake-off: FLUX.2 [max] bills $0.07 for the first processed megapixel plus $0.03 per
  extra megapixel, and input photos count, so two 1920x1080 refs make it roughly $0.22 to
  $0.31 per image with the rounding rule unstated. Seedream 4.5 also ranked above FLUX.2
  [max] on the arena image-edit board (May 2026 snapshot).
- Seedream v5 Lite edit (`fal-ai/bytedance/seedream/v5/lite/edit`, $0.035) exists. Not
  wired.
