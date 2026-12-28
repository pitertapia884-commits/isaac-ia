# ISAAC AI training data

## Language split

- **Python in Google Colab:** dataset indexing, validation, preprocessing, experiments and model training.
- **Rust/browser runtime:** live game integration, observation/control loop and production inference when that remains the best deployment target.
- The boundary is a versioned model artifact plus a documented observation/action contract. The runtime must not depend on Colab.

## Data sources are separate

1. **Speedrun.com professional runs:** discover game/category IDs and collect verified run metadata/video references. The notebook does not download videos or pretend metadata is a demonstration.
2. **Video demonstrations:** convert selected footage into timestamped frames and verified observation/action/outcome annotations. If exact keyboard input is not observable, label the action as inferred or unknown.
3. **Wiki knowledge:** ingest structured game facts separately, with page/revision/source/license provenance. The agent retrieves facts; wiki prose is not movement supervision.
4. **Agent runs:** keep self-play/own-run trajectories separate for later evaluation and reinforcement learning.

## First notebook

Open `isaac_colab.ipynb` in Google Colab. It:
- searches Speedrun.com game entries instead of assuming IDs;
- lists categories and category variables so character categories/subcategories can be identified correctly;
- retrieves a leaderboard manifest with run IDs, verification status, version/platform metadata and video URLs;
- prints the common demonstration and knowledge record contracts.

It intentionally stops before video downloading, automatic action inference or model training. Those steps require a validated annotation source and permission review. A speedrun leaderboard is a catalogue of candidate demonstrations, not a labeled training set.

## Dataset quality rules

- Keep train/validation/test splits grouped by complete run or video, never random adjacent frames from the same run.
- Preserve game version, DLC/build, character, category, platform, source URL and retrieval time.
- Track action label provenance and confidence. Do not silently convert inferred labels into ground truth.
- Never use an unverified sample as a supervised label.
- Keep copyrighted game images/video and third-party recordings subject to their own terms; do not assume a wiki text license also covers media.
- Do not commit raw video or large media to Git.

## Schemas

- `schemas/demonstration-v1.schema.json`: timestamped behavior sample contract.
- Wiki knowledge uses a separate `isaac-knowledge-v1` record, including source/revision and per-fact confidence.
