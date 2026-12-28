# Artwork for the quiz, made with Gemini

A working list of prompts for the few pictures and short loops worth paying attention to. Everything the app shows today is
drawn in code (CSS gradients, the snow canvas, the bulb rows). The idea is to replace the plainest backgrounds with generated art
from Google's Gemini (Imagen / Gemini image generation for stills, Veo for short videos), while the app keeps drawing every word,
number, button, answer, timer, QR code and name on top.

How to use this file:

1. Open a new Gemini chat for each picture (old chats drift towards earlier pictures).
2. Copy the one block of that picture and paste it. It already holds the style, the colours, the rules, the layout and what to avoid.
3. Generate several, keep the best, run the checks at the end of this file, and save it under `public/art/` with the name given.

If time is short, do them in this order: group round background, ladder round stage, start backdrop, winner backdrop, transition
stings. The others are nice to have.

## Status

| # | Asset | Still | Moving version |
| --- | --- | --- | --- |
| 1 | Start screen backdrop | ✅ `start-backdrop.webp` | ✅ `start-loop.webm` |
| 2 | Waiting room | ✅ `waiting-room.webp` | – |
| 3 | Group round background | ✅ `group-round.webp` | ⬜ `group-round-loop.webm` (optional) |
| 4 | Ladder round stage | ✅ `ladder-stage.webp` | ⬜ `ladder-stage-loop.webm` (optional) |
| 5 | The final question | ✅ `ladder-final.webp` | – |
| 6 | Podium backdrop | ✅ `podium-backdrop.webp` | – |
| 7 | Winner screen | ✅ `winner-backdrop.webp` | ⬜ `winner-loop.webm` (optional) |
| 8 | Closing screen | ✅ `closing-frame.webp`, ✅ `closing-backdrop.webp` | – |
| 9 | Transition stings | – | ⬜ group, ⬜ ladder, ⬜ final |
| 10 | Phone icon | ⬜ `app-icon-512.png`, ⬜ `app-icon-180.png` | – |

The done ones were made on 23-12-2026 and are in `public/art/`. The stills are kept at Gemini's own size, 2688x1512, as WebP at
quality 90: from 1.4 to 2.1 MB per JPEG down to 80 to 380 KB, with no visible difference, even in the dark gradients. The start loop is Veo's 1280x720,
with the audio removed, and cut to 8.5 s with a 1.5 s cross-fade from its end into its start, so it loops without a jump. It is VP9 WebM, about 1 MB.
Every still was checked tile by tile at 200 % for letters, logos, marks, faces and hands: none. The few flaws found are tiny and
are noted in each section. None of them has been checked on the real TV yet.

## The brief

It is already inside every block below; here only for reference, if you want to change the style for all of them at once.

<details><summary>Show the brief</summary>

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.
```

</details>

Do not write the names of real shows or apps in any prompt, not even to say "unlike X": naming them pulls the picture towards them.
The code calls the two rounds `kahoot` and `millonario`; in prompts they are "the fast group round" and "the ladder round".

## What the TV already draws, everywhere

These apply to every TV asset below, so each section only adds what is specific to its screen.

- The TV page fills the screen at 16:9. It keeps a top strip of about 8 % of the height (question number on the left, decade and
  theme on the right, in soft blue-grey #b3bee8 and gold) and a bottom strip of about 9 % (the PC control bar, which hides itself
  when the mouse is idle). Keep both strips plain.
- Text is Limelight (a tall art-deco display face, in gold #f2c14e) for titles and Bricolage (a round, friendly sans) for everything
  else, in snow white #f4f6ff. The weakest text is the soft blue-grey #b3bee8: anything behind text must be dark enough for it.
- On the start, waiting room, winner and closing screens a snow canvas falls on top of the art, with near flakes, far flakes and a
  little wind. So the art should not have its own heavy falling snow; snow lying on things, or a faint haze of distant flakes, is fine.
- The winner screen also throws confetti in gold, pale gold, red, blue, green and white from the two bottom corners.
- The ladder round darkens everything except a circle around the contestant's name or the chosen answer (the "spotlight" ring).
- Today's fallback is a radial gradient from #24388f at the top centre through #0f1a4a to #070d2b at the edges. Every image should
  sit comfortably on that, so a missing or slow file is not jarring.

## Output specs, common to all

| Kind | Size | Format | Size target |
| --- | --- | --- | --- |
| TV still | 1920x1080 (3840x2160 only if the tool gives it natively) | WebP or JPG, quality about 80 | under 500 KB at 1080p, under 1.5 MB at 4K |
| TV loop | 1920x1080, 24 or 30 fps, 8 to 16 s, seamless | WebM (VP9), MP4 (H.264) also works | under 8 MB, with no audio track |
| Sting | 1920x1080, 2 s (2.6 s for the final one) | WebM (VP9) or MP4 (H.264) | under 3 MB, no audio track |
| Phone icon | 512x512 and 180x180, square | PNG | under 150 KB and 40 KB |

Why the size limits, when nothing goes over the internet: the TV page is loaded by the PC from itself, so for the TV the limits are
about decoding and smooth playback on that PC, and about keeping the container image small (`public/` is copied into it). The icon
does travel over the home wifi, to up to 20 phones at once.

If Gemini gives a smaller image (often around 1024 px wide), upscale it to 1920x1080 with Gemini's own upscaler or any upscaler,
then check that edges and bulbs did not turn mushy. Veo adds sound to its clips: remove the audio track, because the app makes all
of its music and effects itself. Gemini and Veo may put a small visible mark in a corner on some plans: check the corners, and
crop or regenerate if there is one.

---

## 1. Start screen backdrop

- **File:** `public/art/start-backdrop.webp` (optional loop: `public/art/start-loop.webm`)
- **Status:** ✅ done, still and loop. The loop has a little falling snow of its own, under the app's.
- **Where:** the first screen on the TV (inicio), while the family settles in. Snow falls over it.
- **Spec:** 16:9 still, or an 8 to 12 s seamless loop if you want gentle movement.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Start screen backdrop.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: in the centre, a row of 17 glowing gold bulbs, the title "Family Quiz" very large in gold Limelight, another row of bulbs, a wide gold button below it, and a small line of settings text under that. The middle 60 % of the width and the band from 20 % to 85 % of the height must stay calm and dark navy.

The picture:
A wide, cinematic view of a quiet snowy Christmas night seen from inside a small, old-fashioned theatre stage. Deep navy night sky (#070d2b to #0f1a4a) with a soft blue glow (#24388f) high in the centre. At the far left and right edges, heavy navy velvet curtains drawn back, trimmed with rows of round vintage marquee light bulbs glowing warm gold (#f2c14e, #ffe3a0). Along the bottom edge, a low line of distant snowy rooftops and pine trees with tiny warm windows, very small and soft, almost silhouettes. A few sprigs of fir and gold baubles at the lower corners, out of focus in the foreground. The whole centre of the picture is open, empty dark navy sky with very faint stars, so a large gold title can sit there. Warm, cosy, a little theatrical, painterly-cinematic, soft depth of field, gentle film grain. No text, no people.

Avoid: text, letters, numbers, signs, logos, people, faces, hands, a stage floor with a logo, bright spotlights in the centre, falling snow (the app draws it), anything busy or bright in the middle, purple or neon tones, red-and-green cartoon Christmas.
```

**Moving version (Veo), copy this instead:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Start screen backdrop, as a seamless video loop.
Format: a 16:9 video loop, 1920x1080, 8 to 12 seconds, no audio.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: in the centre, a row of 17 glowing gold bulbs, the title "Family Quiz" very large in gold Limelight, another row of bulbs, a wide gold button below it, and a small line of settings text under that. The middle 60 % of the width and the band from 20 % to 85 % of the height must stay calm and dark navy.

The scene:
A wide, cinematic view of a quiet snowy Christmas night seen from inside a small, old-fashioned theatre stage. Deep navy night sky (#070d2b to #0f1a4a) with a soft blue glow (#24388f) high in the centre. At the far left and right edges, heavy navy velvet curtains drawn back, trimmed with rows of round vintage marquee light bulbs glowing warm gold (#f2c14e, #ffe3a0). Along the bottom edge, a low line of distant snowy rooftops and pine trees with tiny warm windows, very small and soft, almost silhouettes. A few sprigs of fir and gold baubles at the lower corners, out of focus in the foreground. The whole centre of the picture is open, empty dark navy sky with very faint stars, so a large gold title can sit there. Warm, cosy, a little theatrical, painterly-cinematic, soft depth of field, gentle film grain. No text, no people.

Locked camera. Only the bulbs twinkle slowly in a gentle wave and the distant windows flicker softly. Slow, calm motion, no camera move, no falling snow. The last frame matches the first frame so it loops seamlessly.

Avoid: text, letters, numbers, signs, logos, people, faces, hands, a stage floor with a logo, bright spotlights in the centre, falling snow (the app draws it), anything busy or bright in the middle, purple or neon tones, red-and-green cartoon Christmas.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Instead of curtains, an arch of marquee bulbs framing the whole picture, like the edge of an old cinema sign, over a snowy sky.
```

```text
Same brief, rules and layout, but this idea instead: A view through a frosted living-room window at night: a frame of fir garland and gold lights at the edges, the snowy town beyond.
```

## 2. Waiting room

- **File:** `public/art/waiting-room.webp`
- **Status:** ✅ done. Tiny flaw: one bauble in the bottom-left branches has no cap.
- **Where:** sala, while everyone scans the QR code and picks a name. It can be on screen for several minutes. Snow falls over it.
- **Spec:** 16:9 still.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Waiting room.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: on the left, a large white QR code (a square about 45 % of the screen height, vertically centred, starting about 5 % in from the left). On the right, a title in gold, two lines of small text, a very large gold room code, and a growing set of rounded name chips. Almost the whole screen holds content: put the detail only in the outer 8 % on every side.

The picture:
An almost empty, dark navy background (#0f1a4a fading to #070d2b at the edges) for a cosy Christmas-night waiting room. All of the detail is pushed to the very edges: along the top edge, a softly out-of-focus string of round vintage gold bulbs (#f2c14e) hanging in a gentle curve; in the bottom corners, blurred fir branches, a few gold and pale gold baubles (#ffe3a0) and a hint of a warm fireplace glow in the lower left corner. The centre and the left and right middle areas are plain, smooth, dark and empty, with only a very faint soft-blue haze (#24388f). Calm, welcoming, festive, low contrast, soft bokeh. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a clock, a TV or screen in the picture, bright areas behind the middle, strong patterns, falling snow, anything square and white (it would compete with the QR code).
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: A dark navy theatre lobby wall with a gold art-deco frieze only along the top and bottom edges, everything else plain.
```

```text
Same brief, rules and layout, but this idea instead: Night sky over a snowy hill, with a ribbon of tiny warm house lights along the bottom edge and nothing else.
```

## 3. Group round background

- **File:** `public/art/group-round.webp` (better as a loop: `public/art/group-round-loop.webm`)
- **Status:** ✅ still done (two sparkles have a faint double, too small to see from the sofa). ⬜ The loop is still to do.
- **Where:** behind every question of the fast group round (rapida, the kahoot part in code), up to 20 players answering on their phones against the clock. It replaces the four floating colour blobs.
- **Spec:** 16:9, still or a 12 to 16 s seamless loop. Motion must be slow: this sits under reading.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Group round background.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the top strip; the question in large bold white text in the upper middle (sometimes a framed photo above it, up to a quarter of the screen high); four large answer blocks in a 2x2 grid filling the lower middle, in solid red #c93345, blue #2566d8, green #1c8453 and amber #a8620a with white text; a timer and a gold progress bar under them. Only the edges and the gaps between blocks show the art, so it must feel energetic at the corners and stay dark navy in the middle.

The picture:
An energetic but dark festive background for a fast family quiz round. Deep navy base (#070d2b to #0f1a4a). Four large, very soft glowing clouds of coloured light, one in each corner: red (#c93345) top left, blue (#2566d8) top right, green (#1c8453) bottom left, amber (#a8620a) bottom right, each fading smoothly into the navy before reaching the centre. Floating in the coloured glows, a few out-of-focus confetti-like sparkles and small gold stars (#f2c14e), denser near the corners and absent from the middle. The centre of the picture, about two thirds of the width and height, stays dark navy and smooth. Joyful, lively, party feeling, but low contrast; soft bokeh; no hard edges. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, geometric shapes like triangles, diamonds, circles or squares in the four colours (they would read as answer symbols), bright colour in the centre, strobing, fast motion, a stage or a set.
```

**Moving version (Veo), copy this instead:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Group round background, as a seamless video loop.
Format: a 16:9 video loop, 1920x1080, 8 to 12 seconds, no audio.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the top strip; the question in large bold white text in the upper middle (sometimes a framed photo above it, up to a quarter of the screen high); four large answer blocks in a 2x2 grid filling the lower middle, in solid red #c93345, blue #2566d8, green #1c8453 and amber #a8620a with white text; a timer and a gold progress bar under them. Only the edges and the gaps between blocks show the art, so it must feel energetic at the corners and stay dark navy in the middle.

The scene:
An energetic but dark festive background for a fast family quiz round. Deep navy base (#070d2b to #0f1a4a). Four large, very soft glowing clouds of coloured light, one in each corner: red (#c93345) top left, blue (#2566d8) top right, green (#1c8453) bottom left, amber (#a8620a) bottom right, each fading smoothly into the navy before reaching the centre. Floating in the coloured glows, a few out-of-focus confetti-like sparkles and small gold stars (#f2c14e), denser near the corners and absent from the middle. The centre of the picture, about two thirds of the width and height, stays dark navy and smooth. Joyful, lively, party feeling, but low contrast; soft bokeh; no hard edges. No text, no people.

Locked camera. The four colour glows drift and breathe slowly, the sparkles float gently upwards and twinkle. Slow, smooth motion, nothing flashes. The last frame matches the first frame so it loops seamlessly.

Avoid: text, letters, numbers, logos, people, faces, hands, geometric shapes like triangles, diamonds, circles or squares in the four colours (they would read as answer symbols), bright colour in the centre, strobing, fast motion, a stage or a set.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Four slow, wide beams of coloured stage light (red, blue, green, amber) rising from the bottom edge and fading into navy haze.
```

```text
Same brief, rules and layout, but this idea instead: Strings of coloured Christmas bulbs in the four colours, out of focus, running along the top and bottom edges only.
```

## 4. Ladder round stage

- **File:** `public/art/ladder-stage.webp` (optional loop: `public/art/ladder-stage-loop.webm`)
- **Status:** ✅ still done. ⬜ The loop is still to do. The picture has its own two light cones, so when it is wired in, check
  whether the app's sweeping beams still look right over it.
- **Where:** the ladder round (escalera, the millonario part in code) for the top three, ten questions each: the contestant's introduction (presenta), every question, the final-answer suspense, the end of each turn, and the tie-break. Dark, tense, more serious than the group round.
- **Spec:** 16:9, still or a 10 to 16 s seamless loop.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Ladder round stage.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the question on a dark glass plate with thin gold edges in the upper left two thirds, four dark glass answer plates with gold outlines under it (2x2), and on the right, about the right quarter of the screen, a tall dark glass panel with the ten levels, the current one lit gold. The app draws two pale spotlight beams sweeping from the bottom corners and a dark vignette; when it is someone's turn or a final answer, it darkens everything but a circle. The art supplies the stage itself: keep it very dark, with the light at the edges and low down.

The picture:
A dark, empty, elegant stage at night, seen straight on. Almost black navy (#070d2b) with a deep navy back wall (#0f1a4a). Two slender cones of pale cool light come down from high in the upper left and upper right, crossing low near the floor, with a fine haze in the air catching the light. A glossy dark floor at the very bottom reflects a soft blue glow (#24388f) in the centre. Thin gold (#f2c14e) art-deco lines and a few tiny warm bulbs trace the edges of the stage and the bottom corners, very subtle. The upper two thirds of the picture are dark and empty. Tense, quiet, premium, cinematic, high contrast only at the edges, gentle film grain. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a desk, chairs or a podium, a circular stage with a lit floor pattern, a big round logo-like light ring, purple-blue laser lights, any set that looks like a real TV quiz studio, brightness behind the upper two thirds.
```

**Moving version (Veo), copy this instead:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Ladder round stage, as a seamless video loop.
Format: a 16:9 video loop, 1920x1080, 8 to 12 seconds, no audio.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the question on a dark glass plate with thin gold edges in the upper left two thirds, four dark glass answer plates with gold outlines under it (2x2), and on the right, about the right quarter of the screen, a tall dark glass panel with the ten levels, the current one lit gold. The app draws two pale spotlight beams sweeping from the bottom corners and a dark vignette; when it is someone's turn or a final answer, it darkens everything but a circle. The art supplies the stage itself: keep it very dark, with the light at the edges and low down.

The scene:
A dark, empty, elegant stage at night, seen straight on. Almost black navy (#070d2b) with a deep navy back wall (#0f1a4a). Two slender cones of pale cool light come down from high in the upper left and upper right, crossing low near the floor, with a fine haze in the air catching the light. A glossy dark floor at the very bottom reflects a soft blue glow (#24388f) in the centre. Thin gold (#f2c14e) art-deco lines and a few tiny warm bulbs trace the edges of the stage and the bottom corners, very subtle. The upper two thirds of the picture are dark and empty. Tense, quiet, premium, cinematic, high contrast only at the edges, gentle film grain. No text, no people.

Locked camera. The haze drifts very slowly through the light cones and the tiny gold bulbs pulse softly. No camera move. The last frame matches the first frame so it loops seamlessly.

Avoid: text, letters, numbers, logos, people, faces, hands, a desk, chairs or a podium, a circular stage with a lit floor pattern, a big round logo-like light ring, purple-blue laser lights, any set that looks like a real TV quiz studio, brightness behind the upper two thirds.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: An old theatre with the house lights off: dark navy velvet curtains at both sides, a single row of gold footlights along the
```

```text
Same brief, rules and layout, but this idea instead: A dark winter night seen through a tall art-deco window frame in gold lines, with a low cold moon glow and nothing in the middle.
```

## 5. The final question (deep red variant)

- **File:** `public/art/ladder-final.webp`
- **Status:** ✅ done. It is the same stage as the ladder still, with only the light changed.
- **Where:** only the tenth question of each ladder turn, which the app announces as "the final question". Today the stage gets a dark red glow from below and a darker overlay. Its sting is in section 9.
- **Spec:** 16:9 still. It must match the ladder stage in layout, so the switch between them feels like the lights changing, not a new place. Generate it in the same chat right after the ladder stage, and ask for the same scene.

**Copy this into the same chat as the ladder stage (section 4), right after keeping a result there, so both look like one place:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: The final question (deep red variant): the same stage as the picture you just made, same camera and layout, with only the lights changed.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the same as the ladder stage; the question plate gets a soft red edge (#ff6b78 at half strength).

The picture:
The same dark stage as before, same composition and camera, but the lighting has changed for the last, decisive moment. Darker overall, almost black (#000000 to #070d2b). A deep red glow (#7a1b31 fading to #2a0a16) rises from the floor at the bottom centre, and the two light cones from above are dimmer and slightly warm. The thin gold lines at the edges are barely visible. The upper two thirds are near black. Solemn, tense, a held breath. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, bright red (it should be wine-dark, never alarm red), fire, anything that reads as danger or blood, flashing, a different camera angle from the ladder stage.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Only a single narrow red-gold cone of light from straight above, falling on an empty dark floor.
```

```text
Same brief, rules and layout, but this idea instead: The same stage with the curtains closing slightly from both sides, lit dark red from below.
```

## 6. Podium backdrop

- **File:** `public/art/podium-backdrop.webp`
- **Status:** ✅ done. Tiny flaws, visible only when zoomed in: the gold glitter on the right streamers and some bulbs without a wire.
- **Where:** finKahoot, the end of the group round: the standings, then the top three revealed from third to first. It is the most celebrated moment of the first half.
- **Spec:** 16:9 still.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Podium backdrop.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the title in gold at the top centre; three pedestals drawn by the app in the middle (gold in the centre, silver on the left, bronze on the right; together they span most of the width and rise from about the middle of the screen); each winner's name, points and a short phrase above their pedestal; and below them a grid of small rows with everyone else. The art is only seen around and above them. Do not draw pedestals, steps or a podium: the app's own rise up with animation.

The picture:
A festive celebration backdrop at the back of a small stage at night. Deep navy back wall (#0f1a4a to #070d2b) with a warm, soft burst of gold light (#f2c14e, #ffe3a0) glowing from behind, low in the centre, as if from behind a curtain. Above, a graceful drape of navy velvet curtain with a row of round vintage gold marquee bulbs along its bottom edge, across the very top of the picture. At both sides, tall strings of out-of-focus gold and pale gold bokeh lights, and a few streamers of gold tinsel. The middle band of the picture, from left to right, is smooth and fairly dark so that tall pedestals and names can stand in front of it. Triumphant, warm, joyful, cinematic. No text, no people, no podium.

Avoid: text, letters, numbers, logos, people, faces, hands, a podium, steps, pedestals, trophies, medals, numbers 1 2 3, a staircase, a round stage, bright light in the middle band, the four answer colours dominating.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Fireworks in gold and white, very soft and far away, only in the upper corners of a dark navy night sky.
```

```text
Same brief, rules and layout, but this idea instead: A wall of hanging gold baubles and stars, out of focus, fading to dark navy towards the middle.
```

## 7. Winner screen

- **File:** `public/art/winner-backdrop.webp` (optional loop: `public/art/winner-loop.webm`)
- **Status:** ✅ still done. ⬜ The loop is still to do. The gold rays inside the oval are fairly bright: check from the sofa
  that the winner's name still stands out.
- **Where:** final, the winner of the night, after a drum roll; also good behind the end of a ladder turn (finTurno). Snow and gold, red, blue and green confetti fall on top.
- **Spec:** 16:9 still, or a 8 to 12 s seamless loop.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Winner screen.
Format: a 16:9 landscape still image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: in the centre, a short line of text, a row of gold bulbs, the winner's name very large in gold Limelight, another row of bulbs, and sometimes a line with the prize. Keep the centre (about half the width, from 25 % to 80 % of the height) calm and darker; put the glory around it.

The picture:
A glorious but cosy winner's backdrop for a family Christmas night. Deep navy night (#070d2b, #0f1a4a). From behind the centre, soft wide rays of warm gold light (#f2c14e, #ffe3a0) fan out towards the edges, like a sunrise of light behind a stage, fading before they reach the corners. A large oval frame of round vintage marquee bulbs surrounds the centre, glowing gold, only partly visible and soft at the edges of the picture. Gold glitter in the air near the edges. The very centre is a calmer, darker pool of navy where a name will be written. Celebration, warmth, pride, cinematic depth of field. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a trophy, a crown, a star shape with points in the very centre, falling confetti or snow (the app draws them), a bright white centre, flashing.
```

**Moving version (Veo), copy this instead:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Winner screen, as a seamless video loop.
Format: a 16:9 video loop, 1920x1080, 8 to 12 seconds, no audio.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: in the centre, a short line of text, a row of gold bulbs, the winner's name very large in gold Limelight, another row of bulbs, and sometimes a line with the prize. Keep the centre (about half the width, from 25 % to 80 % of the height) calm and darker; put the glory around it.

The scene:
A glorious but cosy winner's backdrop for a family Christmas night. Deep navy night (#070d2b, #0f1a4a). From behind the centre, soft wide rays of warm gold light (#f2c14e, #ffe3a0) fan out towards the edges, like a sunrise of light behind a stage, fading before they reach the corners. A large oval frame of round vintage marquee bulbs surrounds the centre, glowing gold, only partly visible and soft at the edges of the picture. Gold glitter in the air near the edges. The very centre is a calmer, darker pool of navy where a name will be written. Celebration, warmth, pride, cinematic depth of field. No text, no people.

Locked camera. The light rays turn very slowly and the bulbs chase gently around the frame. Calm, continuous motion. The last frame matches the first frame so it loops seamlessly.

Avoid: text, letters, numbers, logos, people, faces, hands, a trophy, a crown, a star shape with points in the very centre, falling confetti or snow (the app draws them), a bright white centre, flashing.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: A golden theatre curtain opening onto a navy starry sky, with the bulb rows along the top only.
```

```text
Same brief, rules and layout, but this idea instead: A big soft gold starburst at the top centre and garlands of fir with gold lights along the bottom edge.
```

## 8. Closing screen: frame around the family photo, and a backdrop without photo

- **Files:** `public/art/closing-frame.webp` and `public/art/closing-backdrop.webp`
- **Status:** ✅ both done. The frame is a WebP on pure black, for the "screen" blend described below, so it needs no PNG. Its green
  needles will disappear with that blend, and the lights and the frost will stay.
- **Where:** cierre, the last screen of the night. The family photo (from data/, never from here) fades in and fills the whole screen, cropped to cover. After a moment, a sentence about family fades in at the bottom, in gold Limelight, over a dark gradient that covers the lower 60 %. Snow falls over it. When there is no family photo, the sentence sits in the middle of a plain dark screen; that is where the backdrop goes.
- **Spec:** frame 16:9, on pure black (WebP is fine; a PNG only if you cut the centre out by hand); the border no thicker than about 7 % of the height at the top and sides, and a bit more at the bottom is fine (it goes under the dark gradient). Backdrop 16:9 still.
- **The frame:** an ornamental border that lies over the edges of the photo. Gemini cannot make transparent images, so ask for the
  frame on a pure black centre (#000000). The app can then lay it over the photo with a "screen" blend, which makes black see-through
  and keeps the lights and gold. That works only if the frame is light on black: glowing bulbs, gold, snow, white frost. Dark parts
  of the frame (navy, green leaves) disappear with that blend; if you want them, cut the centre out by hand in an image editor and
  save a PNG with real transparency instead.

**Copy this into a new Gemini chat (frame):**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Closing screen: frame around the family photo, and a backdrop without photo, frame.
Format: a 16:9 landscape image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: the family photo fills everything inside the border, and a sentence sits across the lower part.

The picture:
A festive border frame for a family photo, on a perfectly flat pure black background (#000000). Only the outer edge of the picture holds the frame: a thin garland of frosted fir with small round vintage bulbs glowing warm gold (#f2c14e, #ffe3a0), tiny white snow crystals (#f4f6ff) caught in it, and soft gold glints in the four corners, a little richer in the bottom corners. The border is thin at the top and sides. Everything inside the border is pure, flat, untouched black, with no texture, no gradient and no glow spilling into it. Elegant, warm, Christmas night. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, photo-frame clichés (wooden frame, polaroid edge, picture hook), anything inside the frame's centre, a grey or textured centre (it would veil the photo), a heavy border, bright red or green.
```

**Copy this into a new Gemini chat (backdrop without photo):**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Closing screen: frame around the family photo, and a backdrop without photo, backdrop without photo.
Format: a 16:9 landscape image, 1920x1080 or larger.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: a sentence in gold sits in the middle of the screen.

The picture:
A quiet ending for a Christmas family night: a dark navy night sky (#070d2b to #0f1a4a) above a snowy landscape, with one small house far away at the bottom centre, its windows glowing warm gold (#ffe3a0), a thin line of smoke from the chimney, a few pine trees around it. Very soft moonlight. The middle of the sky is calm and empty for a sentence. Tender, peaceful, nostalgic, painterly. No text, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, photo-frame clichés (wooden frame, polaroid edge, picture hook), anything inside the frame's centre, a grey or textured centre (it would veil the photo), a heavy border, bright red or green.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Frame: only a row of marquee bulbs around all four edges, like an old cinema sign, on black.
```

```text
Same brief, rules and layout, but this idea instead: Backdrop: a frosted window at night with a single candle glow at the bottom edge and snowflakes on the glass.
```

## 9. Transition stings between questions

- **Files:** `public/art/transition-group.webm`, `public/art/transition-ladder.webm`, `public/art/transition-final.webm`
- **Status:** ⬜ to do.
- **Where:** the short sting (cortinilla) before each question. Today four coloured bands sweep across the screen, the question number stays in the middle for a moment, and the bands sweep away: 1.9 s, and 2.6 s for the final question. The group round uses red, blue, green and navy; the ladder round gold, panel navy, navy and near black; the final question wine red to black.
- **Spec:** full screen, 16:9, 1920x1080, exactly 2.0 s (final: 2.6 s), no audio (the app plays its own whoosh). Not a loop: it must start and end on plain dark navy #0f1a4a (final: black), so the app can cut in and out without a visible jump. Veo makes longer clips (about 8 s): generate, then cut the best 2 s and speed it up if needed.

**Copy this into a new Gemini chat (group round):**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Transition stings between questions, group round.
Format: a short 16:9 video clip, 1920x1080, no audio, locked camera.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: a large gold number and a short line of white text sit in the centre from 0.4 s to 1.6 s.

The scene:
A two-second full-screen transition. It starts on plain dark navy (#0f1a4a). Bold diagonal ribbons of colour, red (#c93345), blue (#2566d8), green (#1c8453) and amber (#a8620a), sweep in fast from the left with soft motion blur and a few gold sparkles, cover the edges of the frame while the centre stays dark navy, then sweep out to the right, and it ends on the same plain dark navy. Joyful, quick, snappy. Locked camera. No text, no numbers, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a countdown, a clock, a ticking dial, flashes or strobe (some of the audience are small children and grandparents), camera shake, a different colour at the first and last frame, bright centre in the middle of the clip.
```

**Copy this into a new Gemini chat (ladder round):**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Transition stings between questions, ladder round.
Format: a short 16:9 video clip, 1920x1080, no audio, locked camera.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: a large gold number and a short line of white text sit in the centre from 0.4 s to 1.6 s.

The scene:
A two-second full-screen transition. It starts on plain dark navy (#0f1a4a). A thin line of warm gold light (#f2c14e) draws across the frame from left to right, a soft gold glow blooms behind the centre and a row of vintage bulbs lights up one by one along the top and bottom edges, then everything dims and it ends on the same plain dark navy. Tense, elegant, cinematic. Locked camera. No text, no numbers, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a countdown, a clock, a ticking dial, flashes or strobe (some of the audience are small children and grandparents), camera shake, a different colour at the first and last frame, bright centre in the middle of the clip.
```

**Copy this into a new Gemini chat (final question):**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- Keep a plain, quiet strip along the top (about 8 % of the height) and along the bottom (about 9 %): the app draws a status line and a control bar there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Transition stings between questions, final question.
Format: a short 16:9 video clip, 1920x1080, no audio, locked camera.
Layout: the app draws this on top of the picture, so keep those areas calm and dark: a large gold number and a short line of white text sit in the centre from 0.4 s to 1.6 s.

The scene:
A slow 2.6-second full-screen transition. It starts on pure black. A deep wine-red glow (#7a1b31 to #2a0a16) rises from the bottom edge like a slow heartbeat, two thin gold lines close in from the sides towards the centre and stop, then everything fades back to pure black. Solemn and suspenseful. Locked camera. No text, no numbers, no people.

Avoid: text, letters, numbers, logos, people, faces, hands, a countdown, a clock, a ticking dial, flashes or strobe (some of the audience are small children and grandparents), camera shake, a different colour at the first and last frame, bright centre in the middle of the clip.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: Group round: a burst of the four colours as paper confetti thrown across the screen and falling away.
```

```text
Same brief, rules and layout, but this idea instead: Ladder round: a gold curtain of fine light rain falling past the camera and clearing.
```

## 10. Phone home-screen icon

- **Files:** `public/art/app-icon-512.png` and `public/art/app-icon-180.png`
- **Status:** ⬜ to do.
- **Where:** if a player adds the quiz page to their phone's home screen, and on the browser tab. The phones' theme colour is #0f1a4a.
- **Spec:** square, PNG. Generate at 1:1, then scale down to 512x512 and 180x180. It must still read at 48 px wide.

**Copy this into a new Gemini chat:**

```text
I am making original artwork for a family quiz game played at home on Christmas Eve on a living-room television. The look is a warm, slightly vintage Christmas night: a deep navy night sky, warm gold light, rows of old-fashioned round marquee light bulbs like an old theatre sign, soft snow, a little glamour of a small stage show, but cosy and homely rather than flashy.

Palette (use these exact colours as the base):
- Night navy, darkest: #070d2b. Curtain navy: #0f1a4a. Panel navy: #16235c. Line blue: #33448f. Glow blue at the top of the sky: #24388f.
- Gold: #f2c14e. Pale gold: #ffe3a0. Snow white: #f4f6ff. Soft blue-grey: #b3bee8.
- Four answer colours, used only in the fast group round: red #c93345, blue #2566d8, green #1c8453, amber #a8620a.
- Deep red for the last, most serious question: #7a1b31 and #2a0a16.

Mood: warm, festive, a bit theatrical, calm enough that big white and gold text stays readable on top from three metres away. Painterly-cinematic, soft depth of field, gentle film grain, no harsh neon.

Rules for every image and video:
- Original art only. Do not copy or suggest the logo, set, stage, lighting rig, music or look of any real TV quiz show or game app.
- No brand names, products, trademarks or logos anywhere.
- No text at all: no letters, numbers, words, signs, captions, banners, labels or pseudo-writing. The app draws all text itself.
- No people, no faces, no hands, no silhouettes of people. The family's own photos are added separately by the family.
- Leave the areas I describe as calm, dark and low in detail, because text and buttons will sit there.
- The app adds its own falling snow and confetti on top, so do not paint heavy falling snow; snow lying on things or a faint distant haze is fine.
- Landscape 16:9 unless I say otherwise.

What to make now: Phone home-screen icon.
Format: a square 1:1 image (not landscape).
Layout: nothing is drawn on top, but phones crop icons into circles or rounded squares, so keep the motif inside the middle 70 % with plain background to the edges.

The picture:
A simple, bold square app icon. Flat deep navy background (#0f1a4a), filled edge to edge. In the centre, a single glossy gold Christmas bauble (#f2c14e with pale gold #ffe3a0 highlights) surrounded by a ring of small round glowing marquee bulbs, like an old theatre sign. A few tiny white snowflakes (#f4f6ff). Clean, strong silhouette, high contrast, readable when very small, slight soft glow. The motif stays inside the central 70 % of the square. No text, no letters, no numbers.

Avoid: text, letters, numbers, question marks, logos, people, faces, hands, fine detail that disappears when small, a transparent or white background, a rounded-corner shape drawn into the image (the phone rounds it), gradients to the edge.
```

**Other ideas:** after the first results, send one of these in the same chat.

```text
Same brief, rules and layout, but this idea instead: A single gold vintage light bulb with a little sprig of fir and a red ribbon (#c93345).
```

```text
Same brief, rules and layout, but this idea instead: Four small baubles in the four answer colours arranged in a diamond, with gold caps.
```

---

## Before keeping a result

Look at every candidate on the real TV, from the sofa, before saving it.

- **Text on top stays readable.** The PC's port serves any file in `public/`, so you can try a still on the real screen without
  wiring anything: save it in `public/art/`, open the TV page, open the browser console and run
  `document.body.style.background = "url(art/NAME.webp) center/cover #070d2b"`. Then play to that screen and look at the weakest
  text, the blue-grey #b3bee8 lines (the top strip, the "o escribe ..." line in the waiting room), as well as the big gold titles.
  This does not work for the closing screen, which paints its own dark background over the whole page; check the frame by opening
  it full screen over a photo in any image viewer instead.
- **It works at 3 metres.** Stand where the family will sit. The art should read as "warm stage, Christmas, night" at a glance, and
  never pull the eye away from the question. Squint: if a bright spot behind the text area survives the squint, it is too bright.
- **No hidden letters or logos.** Zoom to 200 % and go over signs, bulbs, posters, books, wrapping paper, curtains and corners.
  Generated images often hide pseudo-letters, numbers, a stray logo or a watermark. Also look for faces in the shadows and stray hands.
- **The palette holds.** Compare with the hex codes in the brief: the navy should not turn purple or teal, the gold should not turn
  orange or green, and the four answer colours should still be recognisable as the ones the app paints on the answer blocks.
- **The layout fits.** The calm areas are where the section says they are, the top and bottom strips are quiet, and nothing
  important is in the outer 3 % (some TVs crop the edges).
- **Loops loop.** Play it on repeat three times. If you see a jump, try again with the "last frame matches the first frame"
  line, or make it play forward then backwards (this hides the seam for drifting light and haze, not for things that fall or rise).
  Nothing may flash or strobe.
- **Stings start and end on plain colour,** and are 2.0 s (final 2.6 s) long.
- **Size and specs.** Right resolution, right format, under the size target, and no audio track in any video.
- **The fallback still looks fine.** Remove the file and check the screen still looks finished: it must, because the art is an
  improvement, not a dependency.

## What the app loads, and the rules for wiring more

Since 1.1.0 the TV shows `start-backdrop`, `waiting-room`, `ladder-stage`, `ladder-final`, `podium-backdrop` and `winner-backdrop`
(the last two darkened to 70 %), each as a layer in `#fondo` (`public/style.css`, «Fondos ilustrados») chosen by the phase in
`body[data-fase]`. Not wired yet: `group-round` (it would stop the moving colour blobs for little gain), the closing frame and
backdrop (the closing screen paints its own dark background over everything), and `start-loop.webm` (a full-screen video under
the snow, left for after the night). Wiring more follows these rules:

- **Every image falls back to the current CSS when the file is missing.** For stills, add the image as an extra top layer over the
  gradients that are there now, for example `background: url(art/ladder-stage.webp) center/cover, <the current gradient>`, so a
  missing file just shows today's look. Videos go in a `<video muted loop autoplay playsinline>` that removes itself on `error`, and
  are not used at all when the TV asks for reduced motion (the still, or today's CSS, is used instead). A missing sting falls back to
  today's sweeping bands.
- **The phones' port stays closed.** That port serves only the files on its allow list in `server/index.js`. TV art needs no change
  there: it is only ever requested by the TV page, on the PC's port. The phone icon is the only file that would be added to that
  list, by exact name, together with the icon links in `public/phone.html`. The night test must keep passing.
- **No internet.** All art lives in `public/art/` and is served by the app; nothing is loaded from Gemini, Google or any other site.
- **`public/art/` only holds generic art.** Never the family's photos, names, faces or anything about them: `public/` goes into git
  and into the container image. The family's photos stay in `data/`, as they do now (the closing screen's photo is
  `data/family-photo.*`, served only to the PC).
- The change gets its own version bump and `CHANGELOG.md` entry, like any other.
