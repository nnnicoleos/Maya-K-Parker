# Review API

The Review tab is how a cut gets watched, commented, and approved. The render assistant adds videos and reads the notes back through this API. Nothing here belongs in git: no video files, and no key values.

Base URL: `https://content-hub-bbe9.apps.grok.bot`

## Auth

The app stays private. Grok Bot turns away a request that has neither a signed-in viewer nor an API key, before the request reaches the app. A custom bearer token alone does not get through that gate.

1. **The person reviewing in the browser.** They sign in to Grok Bot. Every browser `/api/` route checks that signed-in viewer.
2. **The render assistant, from a script.** Send the owner's Grok Build API key in the `x-cursor-app-token` header on every request. Personal API keys open the private apps their owner can open. Create or copy the key from the Apps dashboard. Do not put the key in the repo or in chat.

```bash
export APP_URL="https://content-hub-bbe9.apps.grok.bot"
# CURSOR_API_KEY is the Grok Build API key. Keep it in the environment, not in a file in this repo.
```

A request with no signed-in viewer and no allowed API key gets the sign-in page, not the Review data.

On this machine only, the local dev server treats requests as a simulated viewer, so local calls do not need the API key.

## Timeline import

`POST` and `PATCH` accept either shape. The app stores the normalized form.

### Pipeline shape

This is the shape the current render report already uses. `segs` become take clips. Clip start is `tight_start`. Clip end is `tight_start + (src_end - src_start) / speed`.

```json
{
  "segs": [
    { "take": 1, "src_start": 0.0, "src_end": 19.78, "tight_start": 0.0 }
  ],
  "speed": 1.0,
  "final_dur": 56.885,
  "tight_dur": 56.885,
  "captions": [{ "id": "caption-1", "text": "AI is moving fast.", "start": 0.4, "end": 2.8 }],
  "cards": [{ "id": "card-1", "text": "Job of the week", "start": 0.2, "end": 3.2 }],
  "sfx": [{ "id": "sfx-1", "label": "soft whoosh", "start": 19.6, "end": 20.1 }]
}
```

`captions`, `cards`, and `sfx` are optional on the pipeline shape. Add them when the render knows those times.

### Normalized shape

```json
{
  "version": 1,
  "duration": 56.885,
  "speed": 1,
  "tracks": {
    "clips": [
      {
        "id": "take-1",
        "label": "Take 1",
        "start": 0,
        "end": 19.78,
        "take": 1,
        "sourceStart": 0,
        "sourceEnd": 19.78
      }
    ],
    "captions": [{ "id": "caption-1", "label": "AI is moving fast.", "text": "AI is moving fast.", "start": 0.4, "end": 2.8 }],
    "cards": [{ "id": "card-1", "label": "Job of the week", "text": "Job of the week", "start": 0.2, "end": 3.2 }],
    "sfx": [{ "id": "sfx-1", "label": "soft whoosh", "start": 19.6, "end": 20.1 }]
  }
}
```

Times are seconds on the finished video. Keep segment `id` values stable across re-renders so comments and edit requests still point at the same take, caption, card, or sound.

## Add a video

```bash
curl -sS -X POST "$APP_URL/api/review/assistant/videos" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Week 1 Mon v6",
    "timeline": { "segs": [], "speed": 1, "final_dur": 56.885 }
  }'
```

The response includes the new `video.id`. Then upload the file. An `https` `video_url` is also accepted when the phone can already play that link.

## Upload a 40–60 MB video

Send the file in chunks of at most 3 MB. Create the review row first.

```bash
SIZE=$(wc -c < week-1-mon-v6.mp4)
curl -sS -X POST "$APP_URL/api/review/assistant/videos/$VIDEO_ID/upload" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"content_type\":\"video/mp4\",\"byte_size\":$SIZE}"

# Repeat for each chunk. offset is the byte where that chunk starts.
curl -sS -X PUT "$APP_URL/api/review/assistant/videos/$VIDEO_ID/upload?offset=0" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: application/octet-stream" \
  --data-binary @chunk-0.bin

curl -sS -X PATCH "$APP_URL/api/review/assistant/videos/$VIDEO_ID/upload" \
  -H "x-cursor-app-token: $CURSOR_API_KEY"
```

A single raw upload still works for a smaller file:

```bash
curl -sS -X POST "$APP_URL/api/review/assistant/videos/$VIDEO_ID/file" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: video/mp4" \
  --data-binary @small.mp4
```

The app stores the file in its database and sets the player URL to `/api/review/videos/$VIDEO_ID/file`. That playback route requires the signed-in viewer or the same API key, and it supports byte ranges so the phone can seek.

Do not commit the mp4.

## Read notes, edits, and approval

```bash
curl -sS "$APP_URL/api/review/assistant/videos/$VIDEO_ID" \
  -H "x-cursor-app-token: $CURSOR_API_KEY"
```

The video object includes:

- `status`: `in_review`, `changes_requested`, or `approved`
- `stage`: `script`, `creative_plan`, `stills`, `clips`, `stitched`, `ready_to_post`, or `posted`
- `status_note`: one short line, such as `Animating clips 5-13`
- `comments`: `{ id, at_seconds, segment_id, body, resolved }`
- `edits`: `{ id, segment_id, kind, payload }`

Edit kinds:

- `caption_text` with `{ "text": "new caption" }`
- `nudge` with `{ "start": 0.3, "end": 2.8 }`
- `cut` with `{ "cut": true }`

List every review row:

```bash
curl -sS "$APP_URL/api/review/assistant/videos" \
  -H "x-cursor-app-token: $CURSOR_API_KEY"
```

## Set the production stage

The same video update accepts `stage` and `status_note`. Earlier stages show as done. The current stage stays highlighted, and the note sits under the stage bar.

```bash
curl -sS -X PATCH "$APP_URL/api/review/assistant/videos/$VIDEO_ID" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "stage": "clips", "status_note": "Animating clips 5-13" }'
```

Stage values, in order:

- `script`
- `creative_plan`
- `stills`
- `clips`
- `stitched`
- `ready_to_post`
- `posted`

A new review video starts at `stitched` unless the create request sets `stage`.

## Replace a timeline after a re-render

```bash
curl -sS -X PATCH "$APP_URL/api/review/assistant/videos/$VIDEO_ID" \
  -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "timeline": { "segs": [], "speed": 1, "final_dur": 54.2 }, "status": "in_review" }'
```

Upload the new file to the same id if the cut changed.

## Browser routes

These are for the Review tab. They require the signed-in viewer.

- `GET /api/review`
- `GET /api/review/:id`
- `PATCH /api/review/:id` with `{ "status": "approved" }`, `{ "stage": "clips" }`, or `{ "status_note": "Animating clips 5-13" }`
- `POST /api/review/:id/comments` with `{ "body", "at_seconds", "segment_id" }`
- `PATCH /api/review/comments/:id` with `{ "resolved": true }`
- `POST /api/review/:id/edits` with `{ "kind", "segment_id", "payload" }`
- `GET /api/review/videos/:id/file`
