# ISAAC AI training data

## Language split

- **Python in Google Colab:** dataset indexing, validation, preprocessing, experiments and model training.
- **Rust/browser runtime:** live game integration, observation/control loop and production inference when that remains the best deployment target.
- The boundary is a versioned model artifact plus a documented observation/action contract. The runtime must not depend on Colab.

## Data sources are separate

1. **Speedrun.com professional runs:** discover exact game/category entries, collect verified run metadata and public video references.
2. **Video demonstrations:** turn reviewed segments into timestamped observations, action labels and outcomes. If exact keyboard input is not observable, label the action as inferred or unknown.
3. **Wiki knowledge:** ingest structured game facts separately, with page/revision/source/license provenance. The agent retrieves facts; wiki prose is not movement supervision.
4. **Agent runs:** keep self-play/own-run trajectories separate for later evaluation and reinforcement learning.

## Current Colab notebook

Open [isaac_colab.ipynb](./isaac_colab.ipynb) in Google Colab. It:
- searches Speedrun.com for both **The Binding of Isaac: Repentance** and **The Binding of Isaac: Repentance Category Extension** and resolves exact game IDs;
- lists categories in both game entries, finds the exact **DeadGod% Repentance+** category, and surfaces possible 34-character category candidates without guessing;
- inspects category variables and retrieves verified leaderboard entries;
- saves run manifests and creates a CSV queue for reviewing linked videos and annotating short segments;
- defines a timestamped demonstration record and a quality gate for supervised samples.

The notebook does **not** download or redistribute third-party videos, infer hidden keyboard inputs, or claim that leaderboard metadata is a labeled training set. It must be run in Colab to resolve current API IDs and save the manifests. Its Speedrun.com normalizer accepts embedded player collections returned either as a direct list or as an object containing `data`. The 34-character target remains unresolved until the returned category list confirms its exact name and rules.

## Dataset quality rules

- Keep train/validation/test splits grouped by complete run or video, never random adjacent frames from the same run.
- Preserve game version, DLC/build, character, category, platform, source URL and retrieval time.
- Track action label provenance and confidence. Do not silently convert inferred labels into ground truth.
- Only verified annotations with usable action labels should enter supervised training.
- Keep copyrighted game images/video and third-party recordings subject to their own terms; do not assume a wiki text license also covers media.
- Do not commit raw video or large media to Git.

## Schemas

- `schemas/demonstration-v1.schema.json`: timestamped behavior sample contract.
- Wiki knowledge uses a separate `isaac-knowledge-v1` record, including source/revision and per-fact confidence.
