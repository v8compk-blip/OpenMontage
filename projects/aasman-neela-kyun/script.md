# آسمان نیلا کیوں ہے؟ — Remotion Explainer Short

- **Format:** 9:16 vertical (1080×1920), 30 fps
- **Duration:** ~55 seconds
- **Language:** Urdu narration + Urdu on-screen text
- **Style:** Animated explainer — dark-to-sky gradient backgrounds, simple shapes (sun, light rays, air molecules), bold kinetic Urdu typography (Noto Nastaliq Urdu for headlines, Noto Naskh Arabic for small labels)
- **Narration pace:** ~130 words/min, curious and warm, energetic in the hook
- **Word count:** ~125 words

---

## Scene 1: Hook (0–5s)

**Narration:**
> آپ نے ہزار بار آسمان دیکھا ہوگا… لیکن کبھی سوچا، یہ **نیلا** ہی کیوں ہے؟

**On-screen text:** `آسمان نیلا کیوں ہے؟`

**Visuals (Remotion):**
- Plain blue sky fills the frame, then a big "؟" drops in with a spring bounce.
- The headline types in word by word from right to left.

**Delivery:** Slow start, short pause after "سوچا", stress "نیلا".

---

## Scene 2: Setup (5–13s)

**Narration:**
> حیرت کی بات یہ ہے کہ سورج کی روشنی نیلی نہیں، **سفید** ہوتی ہے۔ اس سفید روشنی کے اندر سارے رنگ چھپے ہوتے ہیں۔

**On-screen text:** `سفید روشنی = سارے رنگ`

**Visuals:**
- A sun on the left sends a white beam into a prism.
- The beam splits into a rainbow (red → violet). The colour bands stagger in with `interpolate`.

**Delivery:** Stress "سفید". Sound of wonder on "چھپے ہوتے ہیں".

---

## Scene 3: Build 1 — Wavelength (13–24s)

**Narration:**
> ہر رنگ ایک لہر کی طرح چلتا ہے۔ سرخ رنگ کی لہریں لمبی اور سست ہوتی ہیں… جبکہ نیلے رنگ کی لہریں چھوٹی اور تیز۔

**On-screen text:**
- `سرخ: لمبی لہر (~700 nm)`
- `نیلا: چھوٹی لہر (~450 nm)`

**Visuals:**
- Two animated sine waves stacked: a wide, slow red wave on top and a tight, fast blue wave below.
- Animate them with `Math.sin(frame * speed)`. The blue wave moves about 1.5× faster.

**Delivery:** Slow on "لمبی اور سست", faster on "چھوٹی اور تیز".

---

## Scene 4: Build 2 — Scattering (24–37s)

**Narration:**
> اب یہ روشنی ہماری فضا سے ٹکراتی ہے، جہاں ہوا کے ننھے ذرّے ہیں۔ یہ ذرّے چھوٹی لہروں کو، یعنی **نیلی روشنی** کو، سرخ کے مقابلے میں تقریباً **پانچ گنا زیادہ** ہر طرف بکھیر دیتے ہیں۔

**On-screen text:** `نیلی روشنی ≈ 5 گنا زیادہ بکھرتی ہے`

**Visuals:**
- Zoom in on the atmosphere: tiny circles (N₂ / O₂ molecules) float about.
- The red rays pass straight through. Each blue ray hits a molecule and bursts into small blue sparks in every direction (a particle burst built from 8 to 12 dots).
- A "×5" counter pops up with a spring.

**Delivery:** Stress "نیلی روشنی" and "پانچ گنا زیادہ". Brief pause before "ہر طرف".

---

## Scene 5: Climax — Aha (37–47s)

**Narration:**
> اسی لیے ہم جدھر بھی دیکھیں، یہ بکھری ہوئی نیلی روشنی ہماری آنکھوں تک پہنچتی ہے… اور پورا آسمان **نیلا** نظر آتا ہے!

**On-screen text:** `بکھری نیلی روشنی = نیلا آسمان ✓`

**Visuals:**
- Zoom out: a person-silhouette eye at the bottom looks up while blue sparks arrive from every direction.
- The background gradient slowly fills from black to sky blue (the payoff moment).

**Delivery:** Build energy and reach a peak on "نیلا".

---

## Scene 6: Bonus + Landing (47–55s)

**Narration:**
> اور شام کو؟ روشنی کو لمبا سفر کرنا پڑتا ہے، نیلا رنگ راستے میں ہی بکھر جاتا ہے، اور ہم تک پہنچتے ہیں **سرخ اور نارنجی**۔ ایسی مزید باتوں کے لیے فالو کریں!

**On-screen text:** `غروبِ آفتاب = سرخ + نارنجی 🌅` → `فالو کریں`

**Visuals:**
- The sun sinks toward the horizon and the sky gradient shifts from blue to orange to red.
- The CTA card slides up with the channel name or handle.

**Delivery:** A curious tone for "اور شام کو؟", then a warm, friendly CTA.

---

## Fact check (sources)
- Sunlight contains every visible colour: basic optics.
- Rayleigh scattering ∝ 1/λ⁴, so (700/450)⁴ ≈ 5.8. Blue scatters roughly 5 to 6 times more than red.
- Violet scatters even more, but the sky looks blue rather than violet: sunlight contains less violet, the upper atmosphere absorbs some of it, and our eyes are less sensitive to violet. (This point was left out of the script to keep it short.)

## Remotion build notes
- Composition: `AasmanNeelaKyun`, `width: 1080, height: 1920, fps: 30, durationInFrames: 1650`
- Each scene goes in a `<Sequence>` (from frames 0, 150, 390, 720, 1110, 1410)
- Urdu text: `direction: 'rtl'` and load the fonts with `@remotion/google-fonts/NotoNastaliqUrdu`
- Voiceover: add the Urdu TTS track with `<Audio>`. Use word-level captions if needed.
- Background music: soft, curious ambient track at about -20 dB under the voice
