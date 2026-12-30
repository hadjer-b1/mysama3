# Decisions
- No build step: fewer setup risks. Alternative: Vite.
- Pinned @mediapipe 1.4.0 and Transformers.js 4.3.2: newer releases were under 14 days old.
- Whisper tiny before base: phone memory.
- Models load from Google and Hugging Face: not committed to Git. They are not yet cached for offline use.
- Sound threshold 0.3, 2 of 3 windows: starting values, not calibrated.
