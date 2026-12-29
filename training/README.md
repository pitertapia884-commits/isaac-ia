# ISAAC AI training data

## Language split

- **Python in Google Colab:** source indexing, annotation validation, preprocessing, experiments and model training.
- **Rust/browser runtime:** live game integration, observation/control loop and production inference when that remains the best deployment target.
- The boundary is a versioned model artifact plus a documented observation/action contract. The runtime must not depend on Colab.

## Training objective

Learn robust play, not speedrun optimization. The target agent must complete runs despite weak starts, poor item pools, limited health/resources and mistakes. Preserve both successful and failed attempts; failures and difficult segments help teach adaptation and risk management.

## Data sources

1. **Professional full-run VODs:** complete, uninterrupted gameplay from demonstrably skilled players. Prefer live-stream VODs and sustained-streak records. Do not use speedrun leaderboards as the main behavioral dataset.
2. **User gameplay:** excluded from the required training pipeline; the user does not need to play or record demonstrations.
3. **Agent runs:** separate self-experience pool for evaluation and later reinforcement learning.
4. **Wiki knowledge:** declarative facts (items, effects, unlocks, mechanics, enemies, rooms and synergies) stored separately from behavior demonstrations.

A strong candidate source for finding skilled, no-reset gameplay is [Isaac Streaking](https://www.isaacstreaking.com/about). Its rules require live-streamed runs with VODs, Hard mode, and a continuing streak where deaths reset progress. This is a streaking competition, not a speedrun leaderboard. However, the site describes its game as Repentance; check the actual build on every VOD and do not mix Repentance and Repentance+ without an explicit compatibility decision.

## Current Colab notebook

Open [isaac_colab.ipynb](./isaac_colab.ipynb) in Google Colab. It now:
- creates a curated source registry with 40 Isaac Streaking player leads, fresh-save unlock episodes, hitless-specialist records and long-form archive segments;
- records evidence of player skill, full-run status, live-stream status, reset policy, game version, character, difficulty, goal, outcome and media-use permission;
- creates an annotation queue for timestamped observations and strategic decision points;
- separates low-level action labels from strategic choices and visible reasoning;
- keeps failures in the dataset rather than filtering only for wins;
- validates provenance and annotation quality, and splits train/validation/test by complete run to prevent frame leakage;
- keeps wiki facts separate from procedural gameplay examples.

The notebook does not scrape or download third-party videos, infer hidden keyboard input as ground truth, or claim that a source is verified before a human review. Critical feature limitation: ordinary VOD frames do not expose the runtime's internal entity telemetry, health/resource state, or real input events. The current 14-feature movement classifier cannot be trained from VOD annotations until a compatible visual encoder is built and validated or a permissioned paired telemetry stream exists. VODs can still support separate human-reviewed strategic decision annotations. The Isaac Streaking entry is only a discovery candidate until individual VODs and build compatibility are checked. Its Eden–Chest leaderboard currently provides a starting roster of high-streak players (including chewy4u, iLFantasmaDelleNevi, Coma_Toes, LaMeche00, Andvil82, thereisnofuture and CrafterLynx); leaderboard streak counts are stored with a discovery date as evidence for finding skilled players, not as behavioral training data. The roster is provisional and each VOD still needs review for continuity, game build, outcome and permitted use.\n\nThe notebook includes a structural audit immediately after the Codex name/ID join, followed by a target-build fact-review queue. It checks expected per-type counts (719 collectibles, 188 trinkets), unique `(entity_type, entity_id)` keys, resolved names, non-empty summaries, source attribution/license provenance, and ensures candidates remain explicitly unverified for the target build. It writes `isaac_codex_named_candidates_audit.json`. A clean audit is a structural gate only; it does not validate the truth of item effects or synergies. The next cell creates a full 907-record review CSV and a separate high-priority CSV for records carrying historical Added/Removed markers. Every record remains `pending`; the queue does not automatically approve or rewrite game facts.\n\nThe notebook has a bounded category-first MediaWiki API ingestion path for wiki.gg: it tests API access and declared rights, then exports article wikitext with page/revision/timestamp provenance in small batches. The current crawl cap is 3,000 articles and 150 categories, with a one-second request delay; review the first export and site terms before changing those limits. It does not fetch images or other media. IsaacGuru's Repentance+ Item Laboratory is included as a cross-check for manually tested item effects, pools, tags, unlocks and special synergies; the site reports build 1.9.7.22 at discovery. Version-specific facts must remain separated.

## Expanded source research — 2026-12-28

See [source-research-2026-12-28.md](./source-research-2026-12-28.md) for the reviewed discovery catalog, source types, coverage and caveats.

### Unlock/challenge material

- **CrafterLynx — 0 to DEAD GOD GUIDE #2:** Repentance+ guide with timestamped unlock events for Jera, Ehwaz, SMB Super Fan, Death's Touch and Tech.5. The description says full streams are reuploaded separately; the exact full-VOD playlist still needs to be resolved. Treat the edited guide as an unlock index, not a ground-truth movement demonstration.
- **CrafterLynx — guide #6:** timestamped unlock events for Perthro, Algiz, Chaos Card, Epic Fetus and Gold Heart. Same use limitation as above.
- **Cobalt Streak — DEATHLESS UNLOCK FILE #58/#60:** candidate challenge episodes for Demo Man and It's in the Cards. The linked challenges reward Chaos Card and SMB Super Fan respectively if completed; each episode's outcome and full-run continuity still need checking.

### Additional gameplay candidates

- **CrafterLynx VOD channel:** a direct [full-stream archive example from 2026-07-01](https://www.youtube.com/watch?v=TVShg9IrJlM) has now been added as a gameplay-VOD candidate. It is not approved yet: confirm the build, run boundaries, continuity, mods and permission. The broader playlist link remains unresolved.


- **Sinvicta #730** is an adverse-run candidate by title; its outcome, version and reset policy remain unknown.
- **AnotherMatt !GAUNTLET+** is a long-form challenge VOD index; verify mod rules and the original stream before use.
- **Northernlion's The Streaming of Isaac** is a large historical variety archive, not an expert-only or Repentance+ source. Use only as a separate, older-version diversity set.
- Isaac Streaking now stores the full 40-player Eden–Chest discovery snapshot, not only the first eight. This is a player search index, not 40 verified VODs. Account for winner-survivor bias and seek streak-ending losses as well.

### Wiki coverage

The notebook now crawls high-value wiki categories recursively instead of taking the first 100 alphabetic articles. It begins with collectibles, trinkets, characters, challenges, bosses, rooms, mechanics, transformations, monsters, item pools, pickups, stages, objects and modes, plus core reference pages. Current caps are 3,000 articles / 150 categories with a one-second request delay. The crawl records revision metadata and declared rights; it does not fetch game assets or video.

## Additional structured knowledge and unlock sources

- **Isaac Codex Open Content:** [source/credits](https://isaaccodex.com/open-content) publishes a JSON starter export with 719 collectible summaries and 188 trinket summaries. Each record carries a wiki source revision, attribution and CC BY-SA 4.0 metadata. The Colab notebook now downloads it, validates IDs/licenses, preserves the raw snapshot and writes attributed JSONL candidates. The records are ID + summary, not full mechanics, names or strategic preferences; source revision `oldid=268993` is not a current Repentance+ build guarantee. Historical Added/Removed-in-DLC markers remain attached for later version filtering.
- **IsaacGuru Challenges:** the Repentance+ selector exposes 45 challenge records with character, starting items, special rules, ending goal, unlock condition and reward, and reports game build 1.9.7.22. This is a high-quality manual cross-check for unlock logic. Its bulk-reuse permission is unconfirmed, so the notebook records it as a reference-only source; the open wiki remains the bulk-ingestion source.
- **CrafterLynx fresh-save progression:** the registry includes new-file episodes for first Hush with Blue Baby, a second save-file run, unlocking Greedier Mode and unlocking The Forgotten. The series description says it progresses from a fresh save toward Dead God. These are older Repentance (2021) videos, not Repentance+ data, and continuity/restarts still need review.
- **Team Hitless specialist subset:** added candidate VODs for Tainted Lost no-hit/no-damage, a fresh-file Isaac-to-Lamb run and Challenge 37. These are not the core policy dataset: the challenge rules permit restarts, entries are selected for exceptional hitless success, and exact builds/permissions require review. Use only as a specialist combat-positioning subset if an uninterrupted VOD is confirmed.

### Name/ID resolution for collectible and trinket facts

- The core wiki crawl uses the canonical [Items](https://bindingofisaacrebirth.wiki.gg/wiki/Items) listing (the `Item_id` URL redirects to it) and the [Trinkets](https://bindingofisaacrebirth.wiki.gg/wiki/Trinkets) article. Collectibles use entity IDs in the `5.100.x` namespace; trinkets use `5.350.x`. The extractor reports the resolved title, revision, HTML length and a short preview if a page returns no HTML tables.
- A new Colab step requests the rendered wiki tables, extracts rows with those exact namespaces, preserves page revision IDs, and joins Isaac Codex summaries using both `entity_type` and numeric ID. Collectible 15 and trinket 15 therefore remain separate entities.
- Conflicting names are recorded as conflicts; missing matches stay missing. The join does not invent item names or silently choose one.
- The named export remains a candidate dataset with `target_build_verified=false`. It still needs current Repentance+ 1.9.7.22 cross-checks; the Codex summaries cite an older fixed wiki revision.

## Long-form VOD archive discovery — 2026-12-28

The source registry now includes 28 discovery records total (not 28 verified training runs): 40 player leads plus individual guides, VODs, VOD game segments and archive indexes. Long-form segments have segment_start_seconds and segment_end_seconds so the Isaac chapter can be separated from other games in the same stream.

- **CobaltStreak:** eight Isaac segments across seven long stream VODs from Nov–Dec 2026. The archive titles mention Deathless Isaac File and Tainted Lost streaks. These are live-streamed candidate segments; the stream-level Isaac chapter may contain multiple runs, so split at actual start/end boundaries and review resets, build and permissions per run.
- **AnotherMatt_:** four recent Isaac !GAUNTLET+ / Wacky Bingo VOD candidates from the TwitchVods archive. Keep them in a separate custom-challenge pool until rules/mods are identified.
- **MaflaTV:** an archive index with 86 Isaac VODs (about 280 hours in the archive snapshot) and an ongoing fresh-save “0 to Dead God” progression series. This is a discovery index, not a claim of 86 complete or usable demonstrations. Review videos individually.
- All VOD use permissions remain unchecked. Archive availability is not a license to download, annotate for training or redistribute. Use stream archives as source pointers and ask the creator for permission where required.
- The exact game category shown by the archive is Repentance; do not silently label these streams Repentance+. Verify build and mods for every run. The full_run and uninterrupted fields remain unknown until reviewed.

## Demonstration schema

- `schemas/demonstration-v2.schema.json`: professional full-run source metadata, timestamped observations, low-level actions, strategic decisions, outcomes and annotation provenance.
- `schemas/demonstration-v1.schema.json`: retained legacy schema for earlier samples.
- Wiki knowledge uses a separate `isaac-knowledge-v1` record, including source/revision and per-fact confidence.

## Dataset quality rules

- Keep train/validation/test splits grouped by complete run or VOD, never random adjacent frames from the same run.
- Preserve game version/build, character, difficulty, goal, source URL, run outcome and retrieval time.
- Keep full-run and uninterrupted status explicit. Do not silently include resets as uninterrupted gameplay.
- Track action label provenance and confidence. Do not silently convert inferred labels into ground truth.
- Only verified annotations from sources whose use is permitted should enter supervised training.
- Keep failures and losses; label their outcomes accurately rather than discarding them.
- Keep copyrighted game images/video and third-party recordings subject to their own terms. Do not commit raw video or large media to Git.


### Colab name-join correction — 2026-12-28

The Codex candidate export already contains an intentionally empty `entity_name` field. The wiki identity index also supplies `entity_name`; merging both under the same name caused pandas to suffix the columns and the later lookup to fail with `KeyError: 'entity_name'`. The notebook now renames the wiki field to `resolved_entity_name` before the merge and explicitly copies that resolved value into the canonical `entity_name` field. The validator checks this contract. The collectible source metadata now records the canonical `Items` page rather than the redirect alias. This is a schema/join correction only; it does not verify target-build facts or start model training.


### Historical marker profiling — 2026-12-28

After running the target-build review queue cell, run the next notebook cell to profile the 71 records carrying historical version markers. It creates:

- `isaac_codex_historical_records_review.csv`: one row per affected object, with its full Codex summary and source metadata.
- `isaac_codex_historical_markers_review.csv`: one row per marker, with the marker action and version parsed when the format is recognized.
- `isaac_codex_historical_marker_profile.json`: counts by marker version/action, multiple-marker count and any unparsed marker strings.

This is an inventory only. An Added/Removed marker is not proof that a gameplay effect changed or that it is incompatible with Repentance+ 1.9.7.22. Every fact remains pending independent source review; no model training is started.


### Historical marker parser correction — 2026-12-28

The first profiling run classified all 71 marker strings as `UNPARSED`. The parser had anchored its pattern to the entire line, even though a marker can be followed by additional summary text. Cell 33 searches for the `[Added in ...]` or `[Removed in ...]` tags within each marker string. The diagnostic then showed that a single stored summary line can contain both tags, so the parser now uses `re.finditer()` and emits one row per individual tag. The profile distinguishes source-line count from individual version-tag count and records with multiple tags. Re-run cell 33 to regenerate the CSV and JSON reports. This only parses version-note labels; it does not verify item effects or target-build compatibility.


### Compound historical labels — 2026-12-28

The historical marker profiler now preserves each original bracketed tag and its complete source line while deriving separate history-event rows only when a slash-separated continuation explicitly contains another `Added in` or `Removed in` clause. For example, `[Added in Afterbirth / Removed in Repentance]` becomes two pending event rows: Added / Afterbirth and Removed / Repentance. The CSV retains the original combined label in `marker_version_raw` and `marker_text`, and includes event index/count and parse status.

Version labels without an explicit second action are not split. In particular, `Afterbirth †` remains literal and is not silently normalized. The JSON profile now reports raw label counts, expanded event counts, compound/unresolved counts, and action/version counts over derived events. These are historical annotations only: all effects remain pending independent verification for Repentance+ 1.9.7.22; no facts are auto-approved and no training starts.


### Notebook cell version labels

Every notebook cell modified or created from this convention onward must carry a visible version label at the top of its source, such as `# CELL VERSION: v1`, `v2`, `v3`, and so on. Increment the version only when that specific cell changes; do not reset it because another cell was edited. Where practical, print the same label in the cell output (for example, `Cell 33 version: v3`) so the executed output can be matched to the source. When editing a cell, preserve its previous version history in Git commits and increment its label before asking the user to run it. This is a per-cell version, independent of the notebook-wide version or parser schema version.


## Independent historical fact-check packet — 2026-12-28

The 34-cell notebook adds a manual cross-check packet for the 71 Codex records carrying historical version markers and their 149 parsed history events. Cell 34 creates:

- `isaac_codex_historical_independent_review_queue.csv`: one row per affected collectible/trinket, with the Codex summary, original marker history, and a manual lookup prompt for IsaacGuru.
- `isaac_codex_historical_independent_event_queue.csv`: one row per parsed Added/Removed event, preserving the original label and source line.
- `isaac_codex_historical_independent_review_manifest.json`: target build, source-method caveats, required evidence fields, and review rules.

IsaacGuru's [About page](https://isaacguru.com/about) says its current reference is based on game XML for core fields and manually tested detailed descriptions, and reports build 1.9.7.22. It is used as a manual cross-check only: bulk-reuse permission is not confirmed, so the notebook does not scrape it. The queues begin entirely `pending`; the user must record the observed target-build effect, a short evidence excerpt, and the exact source URL before choosing a verdict. Conflicts remain ambiguous until resolved. No effects are auto-approved and no model training starts.

## First executable model-training stage — professional VODs

The final notebook code cell (cell 35, `CELL VERSION: v2`) trains the first movement policy from timestamped annotations of professional gameplay VODs. The user does not need to play or record demonstrations.

### Source and annotation contract

- Candidate VODs are indexed in the curated source registry; candidates are not automatically approved.
- Each VOD/run must be reviewed for skill evidence, complete-run boundaries, resets, exact game build, outcome, mods, and permission for dataset/model-training reuse.
- Only `license_status=allowed`, `full_run=yes`, `uninterrupted=yes`, and `review_status=verified|approved` sources enter training.
- Annotation rows require a unique `run_id`, video URL, timestamp, exact build `Repentance+ 1.9.7.22`, 14 numeric visual-state features, a movement label, label source, confidence, and verification status.
- Labels inferred from player sprite movement remain `inferred`; the pipeline never pretends video reveals exact keyboard input.
- Rows below 0.70 confidence, with unknown build/provenance, or without permission are rejected.
- Runs ending in losses/deaths remain eligible. The dataset must not be filtered to successful runs only.

### Training behavior

The cell reads:
- `sources/reviewed_sources.csv`
- `annotations/professional-gameplay-annotation-queue.csv`

It requires at least 100 eligible annotations across at least 3 distinct runs, performs train/validation/test splitting by whole run, trains a softmax movement classifier, and exports:
- `models/isaac_professional_vod_movement_policy.json`
- `models/isaac_professional_vod_training_metrics.json`

This is supervised behavior cloning for movement only. It is not reinforcement learning, does not yet learn strategic item/route choices, and is not evidence of full-run competence. No user-played or synthetic demonstrations are substituted when professional VOD annotations are missing.


## Enemy and boss knowledge

The project now has a separate enemy/boss knowledge stream. Colab cell **36 v2** crawls the wiki.gg `Category:Monsters` and `Category:Bosses` trees, preserves page/revision/rights provenance, and writes a raw article snapshot plus a pending review CSV. It indexes monsters, champions, mini-bosses and bosses without pretending that a category listing verifies mechanics or Repentance+ compatibility. Enemy attack patterns, telegraphs and phases remain unverified until independently checked against Repentance+ 1.9.7.22 and the live web port. The Rust runtime has a typed, validated enemy knowledge schema in `src/enemy_knowledge.rs` and `knowledge/enemies.json`; the initial runtime catalog is intentionally empty until reviewed records are curated. See [enemy-knowledge.md](./enemy-knowledge.md).


## Enemy, boss and world knowledge

- **Cell 36 v3** indexes wiki.gg monster/boss articles, preserves page revisions and extracts candidate behavior, movement, attack-pattern, telegraph and boss-phase sections into a pending review queue. It does not certify mechanics automatically.
- **Cell 37 v1** indexes chapter/floor pages, alternate stages, room types and the Level Generation reference. It exports raw snapshots and a pending review queue for floor order, route, environment hazards, enemy/boss pools, room features and generation rules.
- Rust runtime contracts: `src/enemy_knowledge.rs` + `knowledge/enemies.json`, and `src/world_knowledge.rs` + `knowledge/world.json`. Both runtime catalogs start empty until their records are independently reviewed for Repentance+ 1.9.7.22 and the tboi.online port.
- See [enemy-knowledge.md](./enemy-knowledge.md) and [world-knowledge.md](./world-knowledge.md). Neither crawler approves facts or starts model training.

## Notebook validator correction — 2026-12-28

The professional VOD annotation contract is cell 9 / notebook index 8 and correctly remains v1. The static validator had a stale v2 assertion, causing CI to fail even though the cell was unchanged. The validator now expects v1 and checks the new v3 enemy/boss collector plus the new v1 floor/room collector.


## Training readiness diagnosis — 2026-12-28

The first professional VOD training attempt correctly stopped with zero eligible annotations. This is not a model or Colab runtime defect: cell 7 initializes `reviewed_sources.csv` as an empty review table, and cell 9 initializes `professional-gameplay-annotation-queue.csv` as an empty annotation template. Cell 5's candidate registry is a discovery list only; its entries have not been approved for training. The training cell cannot turn candidate VODs into verified labels by itself.

Cell 35 **v3** now prints candidate-source count, reviewed-source count, approved-source count, annotation-row count, and rejection reasons before stopping. It explicitly identifies an empty annotation template and does not silently train on synthetic or personal demonstrations. To start training, the pipeline still needs professionally sourced full-run VODs with documented permission, verified target build/continuity, and at least 100 timestamped annotations across at least 3 distinct runs.


## Current professional-source review — 2026-12-28

The candidate registry contains 40 Isaac Streaking player leads and 31 video, VOD, playlist, or archive leads. These are discovery records only; they are not 31 approved training recordings.

Two especially relevant current-build leads were added:

- **Isaac Heonyoung — Eden run (2026-12-26):** [YouTube VOD](https://www.youtube.com/watch?v=Jgxkt57Lm-k). Its title explicitly names Repentance+ 1.9.7.22. The channel describes itself as Isaac-focused and self-reports 30,946 hours played as of 2026-07-31. Still unknown: complete run boundaries, uninterrupted status, outcome, game build visible in footage, mod configuration and reuse permission.
- **chewy4u — Eden streak 533+ (2026-12-26):** [YouTube upload candidate](https://www.youtube.com/watch?v=3JPOPo12lbw). The creator's Eden–Chest personal best appears as 4,822 in the [Isaac Streaking leaderboard](https://www.isaacstreaking.com/leaderboards/eden-chest) (verify the current exact board URL before use). A same-date Twitch stream lead exists, but it is not yet confirmed that the YouTube video is the same recording. Exact build, full-run continuity, mods, outcome and permissions remain unverified.

The [Isaac Streaking rules](https://www.isaacstreaking.com/about) make this a useful high-skill discovery source: runs must be live-streamed with VODs enabled, played on Hard with a fully unlocked save, and gameplay-changing mods are forbidden. The rules page describes its game as Repentance, so the actual footage still must be checked for the exact Repentance+ 1.9.7.22 build.

### Rights and acquisition gate

Public playback is not permission to download, extract frames, or train. YouTube says its third-party-training setting is off by default and that applicable rights holders must explicitly allow use; unauthorized downloads and scraping remain prohibited. Twitch's terms prohibit data-mining/robots and downloading materials except where expressly permitted or separately authorized in writing. A creator's consent alone does not automatically clear the game's assets, music, or other third-party rights. See the permission checklist and request template in [vod-permission-request.md](./vod-permission-request.md).

### Feature compatibility

The current live movement model consumes 14 internal entity-telemetry features. Ordinary VOD pixels do not reveal that internal state or the player's true keyboard inputs. Cell 35 v4 therefore rejects any training row that lacks paired `runtime_entity_telemetry_v1` provenance with feature confidence of at least 0.70. This is intentional: no state vectors or input labels are to be invented from footage. A separate visual policy will need a documented image/sequence feature contract and a validated method for deriving uncertain motion labels before it can learn from VOD frames.

No source has been approved, no footage has been downloaded, no annotations have been created, and no model has been trained.
