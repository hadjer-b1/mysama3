# Mysama3: Data Schema

There is no backend. Data is stored in IndexedDB on the phone. It is not encrypted by the app.

| Store | Fields |
|---|---|
| profiles | id, name, vector (Float32 array), modelId, consentAt, createdAt |
| turns | id, profileId (nullable), matchLevel (likely, possibly, unknown), text, startedAt, expiresAt |
| settings | retentionHours, soundThresholds, speakerThresholds |

Rules:
- Audio is never stored.
- Mark as read deletes the record. Expired records are removed on open and every minute while open.
- Deleting a profile removes its vector and sets its turns to unknown.
- A new voice model invalidates old vectors (check modelId).

## Approved addition
Arabic (RTL) and English (LTR) are core requirements. Interface language and speech language are independent.
