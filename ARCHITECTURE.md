# Architecture (as built)
- index.html, style.css: single page, logical CSS properties for RTL and LTR.
- js/i18n.js: all interface text. js/app.js: language, permissions, listening, model checks.
- js/capture.js: AudioWorklet, 16 kHz, 15600 samples per window.
- js/sounds.js: label groups and smoothing. YAMNet runs on the main thread.
- js/worker.js: Whisper tiny transcription after each recorded turn.
Camera boxes come from EfficientDet in js/app.js. Not built yet: QR, enrollment, IndexedDB.
