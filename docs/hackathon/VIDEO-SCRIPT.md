# Demo video: recording checklist and script

Check the Devpost rules for required length and hosting (usually about 3 minutes, public on YouTube or Vimeo). I could not verify them from here.

## Recording checklist (laptop, desktop Chrome 139+)

1. Use a clean Chrome profile. Close other tabs. Set zoom to 110%.
2. `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled** → relaunch.
3. Sign in at https://sunrootlearn.com (or the preview URL) and open `/offline`.
4. Tap **Enable on-device AI** and wait for the download to finish. Do this BEFORE recording. Confirm the chip says "Gemini Nano is ready".
5. Paste a short real note (about 150 words, e.g. Ohm's law or osmosis) into Study Buddy.
6. Shot 2: Auto, press **Summarise**, show the "Ran on your device" badge and the ms figure. Only film this if the badge really says on device.
7. Shot 3: turn on airplane mode (or DevTools > Network > Offline). Press **Quiz me** in Auto. Show it still answering on device.
8. Shot 4: switch to **Cloud** (or use a phone or another browser without Nano). Press **Explain simply**. Show "Ran in the cloud".
9. Shot 5: open `/study/flashcards`, start a deck, tap **Give me a hint**, flip, tap **Explain this card**. Then open `/notebook`, open a study guide, highlight a passage, tap **Explain selection**.
10. Record at 1080p, 30 fps, mic off (narration is added later).

Do not stage any badge. If something runs in the cloud, say so.

## Shot list and narration

| Time | Visual | Narration |
|---|---|---|
| 0:00–0:20 | Title card, then text cards | "Studying in Nigeria means expensive data and power cuts. Cloud AI stops working exactly when you need it, and your notes leave your phone." |
| 0:20–0:50 | Study Buddy, Auto, Summarise | "Sunroot's Study Buddy uses Firebase AI Logic hybrid inference. In Auto it runs Gemini Nano on this device. The badge shows where it really ran." |
| 0:50–1:20 | Airplane mode on, Quiz me | "Now I'm offline. It still answers, on device. No data, and my notes never left the machine." |
| 1:20–1:50 | Cloud mode / device without Nano | "On a device that can't run Nano, the same app falls back to Gemini in the cloud, and tells you so." |
| 1:50–2:20 | Flashcards hint, notebook explain | "The same hybrid layer powers flashcard hints and notebook explanations." |
| 2:20–2:45 | Architecture card, code | "One call: getGenerativeModel with PREFER_ON_DEVICE. We read inferenceSource to label every answer." |
| 2:45–3:00 | Outro card | "Sunroot. Study AI that works when your data doesn't. sunrootlearn.com" |

## Joining your recording with the cards and narration

```bash
# cards: video/out/title.mp4, video/out/outro.mp4   screen: screen.mp4   voice: narration.mp3
ffmpeg -i video/out/title.mp4 -i screen.mp4 -i video/out/outro.mp4 -i narration.mp3 \
  -filter_complex "[0:v]scale=1920:1080,setsar=1,fps=30[a];[1:v]scale=1920:1080,setsar=1,fps=30[b];[2:v]scale=1920:1080,setsar=1,fps=30[c];[a][b][c]concat=n=3:v=1:a=0[v]" \
  -map "[v]" -map 3:a -c:v libx264 -crf 18 -c:a aac -shortest sunroot-demo.mp4
```
Adjust the screen clip's speed or trim it so the total matches the narration.
