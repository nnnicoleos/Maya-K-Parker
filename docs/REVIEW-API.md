# Review API

The Review tab is how a cut gets watched, commented, and approved. The render assistant adds videos and reads the notes back through this API. Nothing here belongs in git: no video files, and no token values.

## Auth

Two callers are allowed.

1. **The person reviewing in the browser.** A private or team publish already requires Grok Bot sign-in. Every browser `/api/` route checks that signed-in viewer. Do not add a separate login.
2. **The render assistant.** Send `Authorization: Bearer <REVIEW_API_TOKEN>` on `/api/review/assistant/...`.

`REVIEW_API_TOKEN` is an app secret. The published app reads it from the environment. It is never written into the repo. On this machine, while the app is not published and `REVIEW_API_TOKEN` is unset, the assistant routes accept `Authorization: Bearer local-review`. That local value does not work on the published app.

A request with no viewer and no valid token gets `401`.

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
  -H "Authorization: Bearer $REVIEW_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Week 1 Mon v5",
    "video_url": "https://example.com/week-1-mon-v5.mp4",
    "timeline": { "segs": [], "speed": 1, "final_dur": 56.885 }
  }'
```

`video_url` can be an `https` link the phone can play, or a path on this app such as `/__cursor/assets/week-1-mon-v5.mp4`.

The response includes the new `video.id`.

## Upload a 40–60 MB video

Create the review row first, then upload the file as the raw request body. The limit is 80 MB. Use `video/mp4` or `video/quicktime`.

```bash
curl -sS -X POST "$APP_URL/api/review/assistant/videos/$VIDEO_ID/file" \
  -H "Authorization: Bearer $REVIEW_API_TOKEN" \
  -H "Content-Type: video/mp4" \
  --data-binary @week-1-mon-v5.mp4
```

The app stores the file in its database and sets the player URL to `/api/review/videos/$VIDEO_ID/file`. That playback route accepts the signed-in viewer or the same bearer token, and it supports byte ranges so the phone can seek.

Do not commit the mp4. A linked `https` URL is enough when the file already lives somewhere the phone can open.

## Read notes, edits, and approval

```bash
curl -sS "$APP_URL/api/review/assistant/videos/$VIDEO_ID" \
  -H "Authorization: Bearer $REVIEW_API_TOKEN"
```

The video object includes:

- `status`: `in_review`, `changes_requested`, or `approved`
- `comments`: `{ id, at_seconds, segment_id, body, resolved }`
- `edits`: `{ id, segment_id, kind, payload }`

Edit kinds:

- `caption_text` with `{ "text": "new caption" }`
- `nudge` with `{ "start": 0.3, "end": 2.8 }`
- `cut` with `{ "cut": true }`

List every review row:

```bash
curl -sS "$APP_URL/api/review/assistant/videos" \
  -H "Authorization: Bearer $REVIEW_API_TOKEN"
```

## Replace a timeline after a re-render

```bash
curl -sS -X PATCH "$APP_URL/api/review/assistant/videos/$VIDEO_ID" \
  -H "Authorization: Bearer $REVIEW_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "timeline": { "segs": [], "speed": 1, "final_dur": 54.2 }, "status": "in_review" }'
```

Upload the new file to the same id if the cut changed.

## Browser routes

These are for the Review tab. They require the signed-in viewer.

- `GET /api/review`
- `GET /api/review/:id`
- `PATCH /api/review/:id` with `{ "status": "approved" }`
- `POST /api/review/:id/comments` with `{ "body", "at_seconds", "segment_id" }`
- `PATCH /api/review/comments/:id` with `{ "resolved": true }`
- `POST /api/review/:id/edits` with `{ "kind", "segment_id", "payload" }`
- `GET /api/review/videos/:id/file`
