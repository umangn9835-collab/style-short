# Sketched Fate — "What If Time Froze for 1 Hour Every Day—Only for You?"

Channel: **Sketched Fate**
Format: **9:16 vertical (1080×1920, 30 fps, ~51.7 s)**
Audio: **Zero-cost local Kokoro ONNX (`am_michael` narrator, `bm_lewis` whispered silhouette) + procedural Python/SciPy SFX & 3-act dark synth tension bed, mastered to -14.06 LUFS / -1.28 dBTP**

## V1 Visual Inspection Findings (`out/v1_previews/`)
Frames inspected: `f0030` (street freeze), `f0084` (coffee cup), `f0168` (`59:59` ECU), `f0380` (classroom grab), `f0516` (rooftop skyline), `f0729` (Day 40 grey hair mirror), `f0924` (glitch timer), `f1290` (dark alley `00:42:10` silhouette).

1. **White head blown out by bloom (`f0030`, `f0380`, `f0516`, `f0729`, `f0924`)** — Protagonist's `#fbfaf6` head multiplied by `uTint` (`1.04`) pushed above `bloomThreshold` (`0.72–0.95`), erasing eyes, brows, mouth, and grey hair.
2. **Double & clipped wrist hologram (`f0168`, `f1290`)** — Both the mini 2D actor timer and the 3D hologram plane rendered simultaneously, and the 3D plane was too large for 9:16 close-ups (`59:59` clipped right edge, `00:42:10` clipped right edge).
3. **Caption accent bug on colon times (`f1290`)** — `pickColor()` stripped internal `:` from `00:42:10`, `59:59`, `12:00`, `12:04`, preventing red keyword highlight.
4. **Classroom hero cropped (`f0380`) & flat rooftop skyline (`f0516`)** — Protagonist's head sat off the left frame edge in the classroom shot; rooftop skyscrapers lacked painted window grids and cyan strip bloomed too hot.
5. **Coffee splash silhouette (`f0084`)** — Droplets overlapped linearly; street storefront windows behind `CAFE` bloomed bright white squares.
6. **Software WebGL render speed** — `Core` used 4× MSAA + 28-tap DOF gather (~42 s/frame on CPU SwiftShader).

## Polish Round 1 (`out/r1_previews/`)
- **Fix (`actors.ts`, `looks.ts`, `film.ts`)**: Tightened `isRedGlow` shader mask strictly to pure neon-red timers, softened head base to `#e6e4de`, capped protagonist `uTint` at `0.90`, raised `bloomThreshold` to `1.18–1.32` across all 6 looks, and boosted Day 40 grey hair streaks for crisp mobile legibility.
- **Fix (`world.ts`, `film.ts`)**: Hid actor's mini 2D timer on all `holo` ECU shots; resized `wristHoloGroup` to `0.58×0.25` with generous halo padding; pulled `02`, `06`, `09`, `13`, `16`, and `21` cameras back for clean 9:16 portrait safe margins.
- **Fix (`world.ts`)**: Dimmed downtown storefront windows (`emissiveIntensity: 0.72`), thickened suspended 3D raindrops, scattered coffee droplets into an organic mid-air spray, painted lit multi-window grids onto rooftop skyscrapers, and softened cyan rooftop LED strip.
- **Fix (`Captions.tsx`, `SpeedLines.tsx`)**: Fixed punctuation regex to strip only leading/trailing punctuation so `59:59`, `00:42:10`, `12:00`, and `12:04` glow vivid red; tuned speed-line opacity (`0.56`).
- **Perf (`core.ts`, `film.ts`)**: Disabled 4× MSAA stall on CPU SwiftShader (`samples: 0`), reduced DOF gather to 14 taps, capped fast-cut motion-blur subframes at 2.
- **Round 1 Result**: Huge improvement — zero white-head blowout, crisp oval eyes/brows/mouth across every scene, unmistakable Day 40 grey hair (`f0729`), dramatic chromatic `88:88` glitch (`f0924`), and vivid red `00:42:10` caption highlight (`f1290`).

## Polish Round 2 (`out/r2_previews/` → `previews/`)
- **Remaining gaps spotted in Round 1**:
  1. `CAFE` sign partially obscured by storefront window quads on `f0030` (`12:00 PM` off-edge).
  2. `59:59` holo pill slightly overlapped protagonist's mouth/eye on `f0168`.
  3. Faint rectangular clipping on radial red glow inside `wristHoloCanvas` (`f0168`, `f0924`, `f1290`).
  4. Rooftop skyscraper window texture clamped to dark edge pixels on `f0516` (`ClampToEdgeWrapping`).
  5. Classroom protagonist slightly close to left edge on `f0380`.
- **Fixes applied**:
  - `world.ts`: Skipped hero-building lower windows behind storefront sign band; centered both `CAFE` and `12:00 PM` unobstructed inside 9:16 frame.
  - `world.ts`: Enabled `RepeatWrapping` + `emissiveMap` on rooftop skyscrapers (`repeat(0.24, 0.16)`) so hundreds of warm amber & cyan windows light up the night skyline.
  - `film.ts`: Lowered `59:59` holo to `y=1.06` and `00:42:10` holo to `y=1.15` so faces/eyes/hoods read completely unobstructed above timers; centered classroom shot; transformed holo radial gradient to an ellipse fading 100% smoothly to alpha 0 inside canvas borders.
- **Round 2 Result**: Verified all 8 hero preview frames saved to `previews/`. Every sign, face, eye, grey-hair streak, skyline window, glowing timer, and pop-in caption reads crisp and unobstructed.

## Software WebGL Optimization Benchmarks (Linux SwiftShader CPU)
| Config | Notes | Frames | Time | Steady-State |
|---|---|---|---|---|
| V1 stills (`samples: 4`, 28-tap DOF, 2K shadow/frame) | Initial baseline | 8 stills | 341 s | ~42 s/frame |
| R1 stills (`samples: 0`, 14-tap DOF) | Crisp edges preserved | 8 stills | 326 s | ~40 s/frame (per-tab boot) |
| `bench2` (`scale: 1.0`, half-res bloom, 1K cached shadow) | Full WebGL res | 15 frames | 94 s | ~4.4 s/frame (1 worker) |
| `bench3` (`scale: 0.5`, half-res bloom, 1K cached shadow) | Full 1080×1920 DOM caps | 15 frames | 63 s | ~2.3 s/frame (1 worker) |

Side-by-side comparison of `bench2_f10.png` vs `bench3_f10.png` confirmed `scale: 0.5` is visually nearly indistinguishable (thick inked cartoon aesthetic + native 1080×1920 crisp HTML/SVG captions & speed lines) while cutting CPU raster time ~2×. Full render executed with `concurrency: 4`.

## Quality Self-Assessment (out of 10)
| Category | V1 | R1 | R2 (Final) |
|---|---|---|---|
| Character Readability & Style Lock | 4.5 | 9.0 | 9.5 |
| Environments & 3D Depth | 6.5 | 8.0 | 9.2 |
| Wrist Timers & VFX | 5.0 | 8.2 | 9.5 |
| Framing & 9:16 Safe Zones | 6.0 | 8.0 | 9.3 |
| Captions & Pop-In Accents | 7.5 | 9.0 | 9.5 |
| Audio (Kokoro + SFX + -14 LUFS) | 9.0 | 9.2 | 9.2 |

