# ISAAC AI

Autonomous agent for **The Binding of Isaac: Repentance+**.

## Project direction

The order is deliberate: **build the playable agent first, train it afterwards**. Training is not a substitute for building the system that will perceive, reason, act, and evaluate.

## Current implementation

- Rust decision core with high-level missions and explicit strategic goals.
- A policy loop that consumes a game observation and emits a structured decision.
- Initial tactical priorities: survive identified projectile danger, attack detected enemies, collect useful reachable pickups after a room is clear, and choose an open route.
- Outcome tracking that associates the previous decision with the next observed result, including health loss and run completion.
- Versioned item and synergy knowledge loaded and validated at application startup.
- Browser telemetry reader and Rust telemetry contract remain separate from the decision engine.
- Browser runtime adapter exposes verified read-only snapshots, the port's native keyboard injection API, and asynchronous PNG capture through the canvas video stream to avoid black WebGL drawing-buffer exports; input is opt-in, time-bounded, and released on blur/tab hiding.

The current policy is an untrained baseline. It is **not yet a complete player**: the observation adapter does not yet provide all the fields the decision engine can accept, and the action adapter does not yet translate decisions into Firefox controls.

### Browser integration smoke test

On the live `tboi.online` page in Firefox, after the game has loaded, open the Developer Console and run:

```js
const { installBrowserRuntime } = await import("https://cdn.jsdelivr.net/gh/pitertapia884-commits/isaac-ia@main/web/browser_runtime.mjs");
installBrowserRuntime();
```

Then inspect the read-only snapshot:

```js
window.isaacAI.read()
```

Only when an active run is visible and unpaused, test a short movement input:

```js
await window.isaacAI.tap("d", 120)
```

Capture the composited game image through `canvas.captureStream()` and convert its video frame to PNG; all-black frames are rejected:

```js
await window.isaacAI.captureFrame()
```

Run visual perception on a fresh frame (returns the color grid, contrast regions, and provisional player candidates when a compact pale sprite is found; these candidates are not yet confirmed player detections):

```js
await window.isaacAI.observeVisual()
```

To save the current game image as a PNG that can be attached for visual inspection:

```js
await window.isaacAI.downloadFrame()
```

To export one reproducible training sample (PNG embedded in JSON, extractor version, visual descriptors, and an empty annotation list ready for verified labels):

```js
await window.isaacAI.downloadTrainingSample()
```

The JSON sample is intentionally marked `unlabeled`; its allowed annotation labels are `player`, `enemy`, `projectile`, `door`, `pickup`, `obstacle`, and `other`. Do not train a classifier from unverified candidate regions.

The visual extractor produces a normalized RGB grid plus contrast-based candidate regions with normalized area, aspect ratio, fill ratio, mean color, color variance, luminance, and contrast descriptors. Version 3 adds a provisional player-candidate heuristic based on pale sprite colors, connected components, and compact geometry. The first live Firefox result exposed HUD blobs and tiny fragments; the filter now rejects oversized lower-edge regions and components below player-like dimensions. It returns `player_candidate` with `confidence: null`; it does not claim a verified player identity and can miss differently colored characters or confuse similar sprites. All other semantic classes remain unclassified. The first manually inspected frame annotations are recorded in `knowledge/vision_samples/frame-204-annotations.json`; this is one tutorial-room example, not a training set. Capture is asynchronous and requires browser support for `HTMLCanvasElement.captureStream()`.

Stop and release any held inputs with:

```js
window.isaacAI.stop()
```

The runtime does not start automatically. It blocks input if the tab is hidden, the game is paused, the player is dead, or the port's native input API is unavailable. It releases held keys on blur or when the tab becomes hidden.

## Architecture and build order

1. **Agent core (current priority):** mission representation, strategic planning, tactical decisions, action contracts, and outcome evaluation.
2. **Perception adapter:** turn real game observations into a normalized state for the agent. Keep uncertain or missing values explicit.
3. **Action adapter:** translate agent actions into controlled game inputs, with safety checks and a stop mechanism.
4. **Closed-loop runtime:** repeatedly observe, decide, act, and verify the result in the real game.
5. **Knowledge integration:** use item, character, enemy, boss, room, and synergy knowledge when evaluating choices. The current six-item dataset is only a pipeline sample.
6. **Training:** only after the agent exists and produces reliable experience records, learn from human demonstrations and its own runs; later evaluate reinforcement learning in a repeatable environment.

## Development workflow

- **Rust source:** GitHub Codespaces.
- **Build and checks:** GitHub Actions.
- **Model training:** Google Colab, after the agent and data pipeline are ready.
- **Runtime:** Arch Linux; the laptop is not used to train large models.

## Current game environment

The target environment is [tboi.online](https://tboi.online/) in Firefox on Arch Linux. The browser integration must remain decoupled from the agent so the perception or control method can change without rewriting the decision system.

## Knowledge base

The starter dataset lives in `knowledge/items.json`. It stores item identity, effects, numeric stat changes, unlock metadata, source URLs, confidence, and whether a record has been checked against the live web port. Synergies are separate records with their own conditions and provenance.

Load and validate the dataset through `KnowledgeBase::from_json`. The initial six entries are only a schema and pipeline sample, not the complete encyclopedia. Missing unlock conditions and quality values remain unknown rather than guessed.

Primary reference: [IsaacGuru Item Laboratory](https://isaacguru.com/about). The live port's exact build still needs independent compatibility validation.

## Boundaries and known gaps

- The decision engine currently accepts normalized observations. The browser adapter can capture the rendered game canvas and propose player candidates, but robust player recognition, enemies/projectiles/doors/pickups detection, and conversion into normalized observations are not implemented yet.
- Decisions are structured proposals, not live key presses. Real input stays disabled until the adapter is tested independently.
- The first policy is intentionally simple and deterministic. It is a functional baseline to extend, not a claim of skilled gameplay.
- No neural model has been trained. Training begins only after the agent can complete a reliable observe-decide-act-evaluate loop and collect meaningful experience.
