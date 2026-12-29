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
- Browser telemetry reader now exposes live entity type/variant/subtype and screen positions from the port's recovered render layout; the Rust telemetry contract and bridge map players, NPC enemies, projectiles, and pickups into normalized observations.
- Browser runtime adapter exposes verified read-only snapshots, the port's native keyboard injection API, and asynchronous PNG capture through the canvas video stream to avoid black WebGL drawing-buffer exports; input is opt-in, time-bounded, and released on blur/tab hiding.

The browser controller starts with an untrained autonomous baseline: projectile avoidance, target selection, item pickup, and geometry-based room-exit navigation. It estimates the nearest edge exit from the player's screen position, remembers exits that produce no movement, and tries another route rather than waiting for a model or following a fixed cardinal cycle. This is a functional heuristic baseline, not a trained policy or proof of a full-run win. A learned policy is optional and can later improve movement after its observation features and training labels are made compatible.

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


### Start the integrated agent

After the game is already in a live, unpaused run, create an agent and give it a high-level mission:

```js
const agent = window.isaacAI.createAgent({ intervalMs: 420 });
agent.start({ character: "Isaac", goal: "mom" });
```

**Current limitation:** `mission.goal` is stored for tracking, but route-specific planning (for example, Mega Satan requirements) is not implemented yet. Use a simple goal for the first live smoke test.

Inspect its current decision and learned experience counters:

```js
agent.status()
agent.history()
```

Stop the agent and release all held keys:

```js
agent.stop()
```

The agent does not start itself when the runtime is installed. It requires an explicit `start()` call. It stops on player death, blocks inputs while the tab is hidden or the game is paused, and releases keys after each bounded action. `window.isaacAI.stop()` also stops all agents created by that runtime.

The live entity reader uses the port's recovered render layout: Game+0x125c entity array, Game+0x1264 entity count, camera base at +0x1204/+0x1208, and Entity+0x28/+0x2c/+0x30/+0x33c for type, variant, subtype, and world position. Entity count is bounded before reading. Screen coordinates are world coordinates minus the camera base. The reader reports its status and preserves unknown values rather than guessing. The browser adapter also reports the native game-canvas dimensions so the baseline navigator can estimate room-edge exit locations; this is geometric navigation, not semantic door recognition.

The tactical layer recognizes entity types 1 (player), 5 (pickup), 9 (projectile), and 10 (NPC). Projectile evasion and basic combat remain provisional safety behaviors. Room exploration currently uses an untrained geometric exit navigator with blocked-exit memory; it is not a fixed direction cycle and does not understand door tiles yet. The optional movement learner is a lightweight linear softmax classifier. It is a first supervised-learning pipeline, not deep reinforcement learning and not proof of full-run competence.

### Train from professional gameplay VODs

Professional VODs are a candidate source for human-reviewed strategic annotations. Ordinary video does not reveal internal game telemetry or the player's actual keyboard input. Therefore a VOD alone cannot supply the live agent's 14-value telemetry vector or ground-truth WASD labels. Do not fabricate those values from a video. The Colab notebook maintains a candidate source registry and a timestamped review queue. A future movement sample is eligible only when it has:
- a verified source/run identity and timestamp;
- the exact target build, Repentance+ 1.9.7.22;
- a full, uninterrupted run and explicit permission for dataset/model-training reuse;
- a 14-feature state vector produced by a documented `runtime_entity_telemetry_v1` extractor with feature confidence at least 0.70;
- a movement label marked `ground_truth` or `inferred`, with confidence at least 0.70;
- verified annotation status.

Video-derived movement is an inference from visible motion, not a recovered keyboard input. It must remain labeled `inferred`. The current runtime features depend on player/enemy/projectile/pickup telemetry that ordinary VOD frames do not expose. Until a visual state encoder matching those runtime features is implemented and validated, professional VODs may inform strategic review but cannot train the current movement classifier. The training cell additionally refuses feature rows that do not declare `runtime_entity_telemetry_v1` provenance and confidence of at least 0.70. It preserves runs ending in losses or deaths; it does not train only on wins.

The final Colab code cell (cell 35, `CELL VERSION: v4`) is a diagnostic training gate. It requires at least 100 eligible annotations across 3 distinct runs, splits by whole run to prevent frame leakage, reports train/validation/test metrics, and exports `isaac_professional_vod_movement_policy.json` only when all provenance and feature-compatibility requirements pass. At present, no authorized VODs or feature-compatible movement annotations have been approved, so no model has been trained. The user is not required to record or play demonstration sessions.

The exported policy can be loaded by the live agent with `agent.loadPolicy(policy)`. This is the first supervised movement model, not reinforcement learning or the complete strategic agent.
## Architecture and build order

1. **Live perception:** read verified entity telemetry and rendered frames; add health, room, grid, and door state only from confirmed fields.
2. **Tactical policy:** choose evasion, attack, collection, active-item use, and room-exit probes from the current observation.
3. **Closed-loop runtime:** repeatedly observe, decide, act, and evaluate; stop safely on pause, tab hiding, death, or errors.
4. **Strategic planner:** interpret route missions, track floor progression, unlock conditions, and boss-route requirements.
5. **Knowledge integration:** expand the current six-item sample into the full Repentance+ item, character, enemy, boss, room, and synergy knowledge base.
6. **Training:** learn from professional VOD annotations and autonomous run outcomes; evaluate reinforcement learning only after the loop and reset process are reliable.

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

- Player position and common combat entities now come from the port's recovered entity list, with the visual player candidate retained as a fallback. Door entities are not yet exposed; the controller probes exits instead of claiming to know which doors are open.
- Health units, room map, boss-route requirements, enemy health/behavior, and exact pickup values remain unknown. Damage cooldown is only a damage signal, not a health measurement.
- The browser controller can act, but has not yet been validated across a complete run or all room types. Mission goals are stored but route-specific strategic planning is incomplete.
- The optional movement learner is a small supervised linear policy. It is not a deep neural network or reinforcement learning; it is not required to start the baseline agent. Tactical combat decisions still include hand-written provisional rules.
- The item dataset remains six pilot records, not the complete Repentance+ encyclopedia. Professional VOD discovery and annotation infrastructure now list 31 video/archive candidates; eligible VOD annotations and a trained model are still pending.
