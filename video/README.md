# Demo video assets

`render-cards.sh` renders three 1080p cards (title, architecture, outro) with ffmpeg only:

```bash
./video/render-cards.sh   # writes video/out/*.mp4 (git-ignored)
```

Narration: no TTS was run here. Record the voice-over yourself from `docs/hackathon/VIDEO-SCRIPT.md`, or generate it with `edge-tts-universal` (already a dependency). The join command is at the bottom of `VIDEO-SCRIPT.md`. The screen recording must be made on a real laptop.
