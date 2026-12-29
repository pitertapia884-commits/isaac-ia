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

The browser controller is being converted from a hand-written movement baseline into a learnable agent. It retains provisional tactical rules for immediate combat and projectile avoidance, but room exploration no longer follows a hard-coded cardinal sequence. Without a trained movement policy it waits instead of pretending a scripted route is intelligence. Human movement demonstrations can be recorded from live play and used to train a behavior-cloning policy; the policy is stored separately from the runtime and can later be replaced by a model trained in Colab.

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
agent.start({ character: "???", goal: "mega_satan" });
```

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

The live entity reader uses the port's recovered render layout: Game+0x125c entity array, Game+0x1264 entity count, camera base at +0x1204/+0x1208, and Entity+0x28/+0x2c/+0x30/+0x33c for type, variant, subtype, and world position. Entity count is bounded before reading. Screen coordinates are world coordinates minus the camera base. The reader reports its status and preserves unknown values rather than guessing.

The tactical layer recognizes entity types 1 (player), 5 (pickup), 9 (projectile), and 10 (NPC). Projectile evasion and basic combat remain provisional safety behaviors. Exploration decisions come from a behavior-cloned movement policy, not a north/east/south/west loop. The current learner is a lightweight linear softmax classifier trained by supervised learning from human state/action demonstrations; it is a first learning pipeline, not deep reinforcement learning and not proof of full-run competence.

### Teach the movement policy with human gameplay

The recorder observes real WASD movement (arrow keys fire in this port) and pairs it with verified player/entity state. It records `none` when no movement key is held, and groups samples by recording session so Colab can split whole sessions without adjacent-frame leakage. It does not control the game. Start it while playing normally:

```js
window.isaacAI.demonstrations.start()
```

Stop a recording session and inspect its count:

```js
window.isaacAI.demonstrations.stop()
window.isaacAI.demonstrations.status()
```

Repeat this across several varied sessions, then export the version-2 dataset:

```js
window.isaacAI.demonstrations.download()
```

Upload `isaac-human-demonstrations.json` to the new final training cell in Google Colab (cell 35). That cell validates the feature/action contract, requires at least 100 real samples from 3 distinct sessions, creates session-grouped train/validation/test sets, trains a softmax behavior-cloning policy, reports held-out metrics, and exports `isaac_movement_policy.json`. No synthetic labels are generated.

To install the exported policy in Firefox, run this in the game tab's Developer Console and select the downloaded JSON file:

```js
const picker = document.createElement("input");
picker.type = "file";
picker.accept = ".json,application/json";
picker.onchange = async () => {
  const policy = JSON.parse(await picker.files[0].text());
  const agent = window.isaacAI.createAgent();
  console.log(agent.loadPolicy(policy));
  console.log(agent.status());
};
picker.click();
```

The model predicts four movement directions or no movement from the 14-feature state vector. This first real training stage is supervised behavior cloning, not reinforcement learning; its held-out accuracy is a measurement, not proof of full-run competence. A small or repetitive demonstration set will imitate its limitations.

## Architecture and build order

1. **Live perception:** read verified entity telemetry and rendered frames; add health, room, grid, and door state only from confirmed fields.
2. **Tactical policy:** choose evasion, attack, collection, active-item use, and room-exit probes from the current observation.
3. **Closed-loop runtime:** repeatedly observe, decide, act, and evaluate; stop safely on pause, tab hiding, death, or errors.
4. **Strategic planner:** interpret route missions, track floor progression, unlock conditions, and boss-route requirements.
5. **Knowledge integration:** expand the current six-item sample into the full Repentance+ item, character, enemy, boss, room, and synergy knowledge base.
6. **Training:** learn from human demonstrations and autonomous run outcomes; evaluate reinforcement learning only after the loop and reset process are reliable.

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
- The current movement learner is a small supervised linear policy. It is not a deep neural network or reinforcement learning; tactical combat decisions still include hand-written provisional rules.
- The item dataset remains six pilot records, not the complete Repentance+ encyclopedia. Human/pro gameplay demonstrations and a training pipeline remain future work.
