# Handoff
## Implemented
New dark design (Arabic/English), sound alerts incl. knock and bell, push-to-talk transcription (not saved), camera object boxes. Camera and microphone consent text.
## Tested
npm test, syntax check, headless Chromium at 390 px (Arabic layout, navigation). Owner reported YAMNet labels appear on her device (earlier build).
## Not tested
v3 large live screen (sound and caption over camera, Start, Caption speech) passed in Chromium with stand-in models and a fake camera. Real models and phone behaviour are NOT verified. Knock threshold 0.1 is uncalibrated.
## Unresolved
GitHub Pages run stuck queued. Speaker recognition, inbox storage and deletion, QR tags, legal pages not built. Model test buttons removed from the UI.
## Commands
npm test
python -m http.server 8000
## Single next action
Run Get ready, knock, speech and camera on the phone three times.
