# ISAAC AI — Source research catalog
**Research snapshot:** 2026-12-28  
**Purpose:** Find varied, high-quality material for a robust Repentance+ agent, including ordinary runs, poor runs, challenge runs and unlock progression.

## How sources are classified

| Role | What it teaches | Required checks |
|---|---|---|
| Declarative knowledge | Item effects, pools, enemies, rooms, characters, unlocks, mechanics and transformations | Revision, target build, license and conflict resolution |
| High-skill gameplay | Survival, routing, resource management and decisions under pressure | Complete VOD, game build, continuity, source permission |
| Unlock/challenge progression | Goal prerequisites, route planning, challenge mechanics and rewards | Exact unlock reward, successful completion, version, recording continuity |
| Adverse/ordinary gameplay | Recovery from weak builds, errors, damage, poor item pools and losses | Do not assume title proves outcome; retain honest labels |
| Secondary historical variety | More characters/items/rooms and diverse decision contexts | Keep older versions separate; do not overstate skill level |

**Important:** A public YouTube/Twitch VOD is not automatically licensed for machine-learning use. All video entries below remain `not_checked` until explicit permission or an applicable license is verified. No videos are downloaded or committed to Git. Do not train from unreviewed entries.

## 1. Primary game encyclopedia: wiki.gg

Main site: https://bindingofisaacrebirth.wiki.gg/

The wiki reports a large article corpus, including more than 1,700 articles in the current discovery snapshot. Main categories located:

| Category | Pages shown at discovery | Why it matters |
|---|---:|---|
| Collectibles | 728 | Item effects, room/pool weighting, synergies and choices |
| Trinkets | 189 | Passive effects and combinations |
| Characters | 37 | Starting stats, abilities and unlock requirements |
| Challenges | 46 | Special run rules and unlock rewards |
| Bosses | 132 | Patterns, phases, hazards and route endpoints |
| Rooms | 23 | Room layouts and rules |
| Mechanics | 50 | General game systems |
| Transformations | 18 | Multi-item synergy thresholds |
| Monsters | 105 | Enemy roster and behavior |
| Item pools | 33 | Item appearance pools and weights |
| Pickups | 10 | Hearts, coins, keys, bombs and related resources |
| Stages | 30 | Floors, alternate paths and progression |
| Objects | 23 | Room objects and interactables |
| Modes | 7 | Game modes and their rules |

These are overlapping category snapshots, not a sum of unique pages. They can change. The Colab notebook now recursively crawls these categories and their subcategories, plus core reference pages, with caps of 3,000 articles and 150 categories and a one-second delay between requests. It preserves article URL, page ID, revision ID, revision timestamp, retrieval time, source category and declared rights.

High-value reference pages:
- [Items](https://bindingofisaacrebirth.wiki.gg/wiki/Items)
- [Trinkets](https://bindingofisaacrebirth.wiki.gg/wiki/Trinkets)
- [Achievements](https://bindingofisaacrebirth.wiki.gg/wiki/Achievements)
- [Challenges](https://bindingofisaacrebirth.wiki.gg/wiki/Challenges)
- [Character unlocks](https://bindingofisaacrebirth.wiki.gg/wiki/Character_unlocks)
- [Bosses](https://bindingofisaacrebirth.wiki.gg/wiki/Bosses)
- [Bestiary](https://bindingofisaacrebirth.wiki.gg/wiki/Bestiary_(Repentance))
- [Rooms](https://bindingofisaacrebirth.wiki.gg/wiki/Rooms)
- [Transformations](https://bindingofisaacrebirth.wiki.gg/wiki/Transformations)
- [Item pools](https://bindingofisaacrebirth.wiki.gg/wiki/Item_pool)

### Rights and build separation

The wiki copyright page describes CC BY-SA 4.0 for text/graphics the wiki is legally able to license; game content remains the intellectual property of its respective rights holders. Treat this as permission only for material actually covered by the wiki's license, preserve attribution and share-alike obligations, and do not assume the license covers game sprites, screenshots, official artwork or embedded videos. Record the exact page revision and keep Repentance/Repentance+ facts separated. Target build reference at discovery: 1.9.7.22 (2026-12-25).

## 2. Secondary item/mechanics cross-check: IsaacGuru

- [IsaacGuru Item Laboratory — About](https://isaacguru.com/about)
- The site describes data for items, trinkets, pickups, characters, transformations, curses, pools, tags and special synergies, with manually tested item-effect notes.
- It reports Repentance+ build 1.9.7.22 at the time of discovery.
- Use it as a fact-checking source against wiki.gg and the actual game, particularly where details are version-sensitive.
- Its bulk-reuse license/permission has not been confirmed. Do not scrape or bulk-copy the database until its terms or the site owner's permission are checked. The item-lab is a cross-check, not the sole source of truth.

## 2A. Structured item-effect starter export: Isaac Codex Open Content

- Source page: https://isaaccodex.com/open-content
- Download: https://isaaccodex.com/open-data/en.json
- The page reports 719 collectible summaries and 188 trinket summaries. Each record includes a kind, game ID, locale, summary, wiki source URL/revision, contributor attribution and license metadata.
- The wiki-derived text is explicitly published under CC BY-SA 4.0. Keep the attribution, source and license links, note adaptations, and release any distributed adaptations under the same or a compatible license. Do not include game sprites or artwork under this text license.
- The records are a useful structured starter set, not a complete knowledge graph: they provide IDs and short summaries rather than item names, full mechanics, unlock routes or strategic preferences. The linked revision (example `oldid=268993`) is not a guarantee of current Repentance+ accuracy.
- The Colab notebook now downloads the export, validates uniqueness and record-level license metadata, preserves the original JSON snapshot and writes normalized JSONL candidates with historical version markers. Every version-sensitive fact remains unverified until cross-checked against the target build.

## 2B. Repentance+ challenge/unlock reference: IsaacGuru

- [IsaacGuru Repentance+ Challenges](https://isaacguru.com/challenges) displays 45 challenge entries, including character, starting items, special rules, goal, unlock condition and completion reward.
- The page's build footer reports version 1.9.7.22 and offers a separate selector for Repentance versus Repentance+ (Online Co-op). This makes it valuable for checking challenge IDs and reward/requirement mappings in the target version.
- [About the Item Laboratory](https://isaacguru.com/about) explains that base item metadata is read from game XML and detailed descriptions are manually tested; it also includes modded items.
- No blanket permission for bulk reuse has been established. The notebook therefore records these pages for manual cross-check only and does not scrape/copy their whole tables. Bulk unlock/achievement text should come from the openly licensed wiki corpus unless the site owner grants permission.

## 2C. Name-to-ID reconciliation for item knowledge

- [wiki.gg Item ID index](https://bindingofisaacrebirth.wiki.gg/wiki/Item_id) redirects to the canonical [Items listing](https://bindingofisaacrebirth.wiki.gg/wiki/Items), which exposes collectible names, entity IDs, descriptions and quality. An example entity ID is `5.100.15` for a collectible. The page documents DLC-specific additions/removals and ID gaps, so IDs must always remain version-scoped.
- [wiki.gg Trinkets](https://bindingofisaacrebirth.wiki.gg/wiki/Trinkets) exposes trinket names and their `5.350.x` entity IDs; an example trinket entry is ???'s Soul, trinket ID 57 / entity ID `5.350.57`, with its unlock condition.
- The first Colab run exposed that parsing the `Item_id` redirect page returned no HTML tables. The extractor now requests the canonical `Items` page directly, while keeping `Trinkets` separate. It reports resolved page title, revision, HTML length and a short HTML preview if the wiki returns no tables. The notebook extracts only rows with the respective ID namespace, records source revisions, and joins Codex summaries on both entity type and numeric ID.
- Conflicting names remain marked as conflicts and unmatched records remain unmatched. The output is still a candidate set, not target-build truth. Historical/removed IDs, DLC markers and version differences require review against Repentance+ 1.9.7.22.
- References: [Items](https://bindingofisaacrebirth.wiki.gg/wiki/Items), [Item ID redirect](https://bindingofisaacrebirth.wiki.gg/wiki/Item_id), [Trinkets](https://bindingofisaacrebirth.wiki.gg/wiki/Trinkets), [example collectible record](https://bindingofisaacrebirth.wiki.gg/wiki/The_Sad_Onion), [example trinket with unlock condition](https://bindingofisaacrebirth.wiki.gg/wiki/%3F%3F%3F%27s_Soul).

## 3. High-skill player discovery: Isaac Streaking

- Rules: https://www.isaacstreaking.com/about
- Eden–Chest leaderboard: https://www.isaacstreaking.com/leaderboards/eden
- The rules require PC/latest version, each attempt to be streamed live with VODs enabled, Hard mode, a fully unlocked Dead God save and no gameplay-changing mods. Death resets the streak.
- This is useful for identifying players with consistent high-difficulty performance and no-reset discipline. It is **not** a speedrun leaderboard.
- Important bias: the displayed table rewards consecutive wins, so it overrepresents successful survivor streaks. We need complete VODs and, where available, streak-ending failures as well as wins.
- The leaderboard uses a Dead God save; therefore it is not the right source for fresh-save unlock progression.
- The Eden–Chest table had 40 entries on 2026-12-28. The notebook stores all 40 names/ranks/streak counts as discovery metadata. Those numbers are dated leads, not current stats and not demonstrations. Individual VODs remain unreviewed.
- Exact build must be checked. The project rules page describes Repentance; do not silently call it Repentance+.
- The Tainted Lost leaderboard page still reports that it is under development; do not claim that character's high-streak VOD pool is already available.

## 4. Unlock and challenge run candidates

### CrafterLynx — best currently discovered unlock index

Channel: https://www.youtube.com/@crafterlynx  
The creator's channel also appears in the Isaac Streaking Eden–Chest table (rank 11, 252 streak at the research snapshot). This provides a separate, limited skill signal; it does not prove every linked run is expert or complete.

**Guide #2 — Completing the FIRST CHALLENGES**  
https://www.youtube.com/watch?v=p3knBIbGmuY  
Published 2025-01-10. The description identifies Repentance+ and explains an unlock/achievement progression guide. Listed event timestamps:
- 00:00 — Jera Rune
- 21:55 — Ehwaz Rune
- 45:45 — SMB Super Fan
- 1:08:30 — Death's Touch
- 1:24:40 — Tech.5

**Guide #6 — Challenges with IMPORTANT ITEMS**  
https://www.youtube.com/watch?v=cF9MkstAC8s  
Published 2025-01-12. Listed event timestamps:
- 00:00 — Perthro Rune
- 19:52 — Algiz Rune
- 35:17 — Chaos Card
- 48:06 — Epic Fetus
- 1:08:14 — Gold Heart

The creator's descriptions state that full livestreams are reuploaded separately in a "Directos completos" playlist, but the exact playlist URL has not yet been resolved. One direct archive entry has been found: [VOD — The Binding of Isaac, full stream 2026-07-01](https://www.youtube.com/watch?v=TVShg9IrJlM), from the [CrafterLynx VOD channel](https://www.youtube.com/@crafterlynxvods). It is a useful full-stream candidate, but the actual run boundaries, build, continuity, mods and permission still need review. These edited guide uploads should be used as **unlock-event indexes and strategy-reference pointers**, not as ground-truth movement demonstrations or full-run VODs. The full live VODs are the preferred target for behavioral annotation.

### Cobalt Streak — challenge/deathless series candidates

Channel: https://www.youtube.com/@CobaltStreak

- [DEATHLESS UNLOCK FILE 10.0 #58 — Demo Man](https://www.youtube.com/watch?v=d2ejXp0kMdE) — published 2026-12-26; description says stream date 2026-11-09; title states Repentance. Demo Man is challenge #9 and rewards Chaos Card **if completed**. Episode outcome, complete run, continuity, mods and permissions need review.
- [DEATHLESS UNLOCK FILE 10.0 #60 — It's in the Cards!](https://www.youtube.com/watch?v=CoS5kRQAuFA) — published 2026-12-27; description says stream date 2026-11-09; title states Repentance. It's in the Cards is challenge #14 and rewards SMB Super Fan **if completed**. Episode outcome, complete run, continuity, mods and permissions need review.
- The series title suggests a deathless/unlock-oriented selection, so test for selection bias and restarts. These specific episodes are promising challenge examples, but Repentance+ compatibility is not verified.

The challenge references confirm the reward mapping:
- [Demo Man — wiki entry](https://bindingofisaacrebirth.wiki.gg/wiki/Demo_Man)
- [It's in the Cards — wiki entry](https://bindingofisaacrebirth.wiki.gg/wiki/It%27s_in_the_Cards)
- [Challenge rules and challenge unlocks](https://bindingofisaacrebirth.wiki.gg/wiki/Challenges)

## 4A. Fresh-save unlock and progression footage

CrafterLynx's [New Save File — 0 to 100% series](https://www.youtube.com/@crafterlynx) explicitly describes beginning with a completely new save and progressing toward Dead God. Additional individual candidates now indexed:

- [First to Hush with Blue Baby](https://www.youtube.com/watch?v=bGeb_gVj6-8) — published 2021-07-14; early fresh-save boss progression.
- [Second Daily Run of the Save File](https://www.youtube.com/watch?v=9YTWpwV9Eko) — published 2021-07-15; early-file decision diversity.
- [How to Unlock Greedier Mode](https://www.youtube.com/watch?v=gwsJFE_svGM) — published 2021-07-21; fresh-file unlock route.
- [How to Unlock The Forgotten](https://www.youtube.com/watch?v=03SVqx4unEA) — published 2021-07-22; important multi-step unlock route.

All four are **Repentance-era 2021 videos, not Repentance+**. Their titles/series descriptions are discovery evidence, not proof of an uninterrupted full run or exact unlock completion. Review cuts, resets, character, difficulty, route, final unlock state and media permissions before annotation. Use them for unlock milestones and historical strategy only; do not mix their item mechanics with the target build without version tags.

## 5. Poor-run and difficult-build candidates

### Sinvicta

Channel: https://www.youtube.com/@Sinvicta  
[Episode #730 — “The new new WORST run of the year (so far)”](https://www.youtube.com/watch?v=nvk340mh84M) — published 2026-12-23; duration approximately 1:05:31. Candidate for adverse-run analysis because the title explicitly frames it as a poor run. It does not prove that the player loses or that the recording is uninterrupted. Version, reset policy, mod state and permission remain unknown.

### AnotherMatt

Channel: https://www.twitch.tv/anothermatt_  
[VOD archive index — The Isaac !GAUNTLET+](https://twitchvods.app/anothermatt_/2951599635) — archive reports a 2026-12-07 stream lasting about 4h52. This is a long-form challenge candidate, not confirmed vanilla gameplay; retrieve/check the original Twitch VOD, challenge rules and mod status. The archive site is an index, not the source of media rights.

## 6A. Specialist defensive footage: Team Hitless

- Index and rules: https://www.teamhitless.com/binding-of-isaac/
- The submission index names performers and individual videos by character, route ending and challenge. One detailed player page is [Gon_UT](https://www.teamhitless.com/project/gon_ut/), which lists a large set of Hard Mode no-hit/no-damage Isaac runs across characters and endings.
- Added video candidates: [Tainted Lost — Isaac ending, no hit/no damage](https://www.youtube.com/watch?list=PLgeHMiTo_gJ9HRpVgc-eIxpckWZKpJCkP&v=7Sj-3D6UdiI); [Isaac — fresh-file Lamb ending, no hit](https://www.youtube.com/watch?list=PLgeHMiTo_gJ9HRpVgc-eIxpckWZKpJCkP&v=PVVWuXHfdVU); and [Challenge 37 — no hit](https://www.youtube.com/watch?list=PLgeHMiTo_gJ9HRpVgc-eIxpckWZKpJCkP&v=Bws6kCnRZZk).
- This is **not** a representative baseline policy dataset. Its entries are selected for hitless success, and the posted rules explicitly allow restarts for ordinary submissions; the rules also require verifying seed, difficulty, character, ending and mod configuration. Exact Repentance+ build and creator permission remain unverified.
- Keep it in a separate specialist pool for defensive movement/positioning only after confirming a complete uninterrupted VOD. Do not treat visual movement inferred from a video as ground-truth keyboard input.

## 6. Secondary historical variety pool

### Northernlion — The Streaming of Isaac

[Playlist](https://www.youtube.com/playlist?list=PL1bauNEiHIgzvbyxKeFpJUK04l1CEd9IH)

Archive discovery snapshot: 257 episodes, about 38h31 total, primarily 2021–2022. It can contribute character/item/room variety and general narration/context, but it is not classified as elite-level play and is not a Repentance+ ground-truth corpus. Keep historical versions separate and only use reviewed, permitted recordings.

## 6B. Long-form streamed gameplay archives

These are useful discovery leads because their archives identify the Isaac portion of a longer stream. The Isaac chapter may contain multiple separate runs; a timestamped category segment is not proof of a single full, uninterrupted run.

### CobaltStreak — Deathless Isaac File / Tainted Lost streak

The archive labels these segments as The Binding of Isaac: Repentance. Exact build, run count, game mods, continuity, restart policy and media permissions remain unverified.

| VOD archive | Date | Isaac chapter in stream | Overall stream |
|---|---|---:|---:|
| [Deathless Isaac File + Tainted Lost and more](https://twitchvods.app/cobaltstreak/2946481716) | 2026-12-01 | 00:00–05:31:00 | 10h03 |
| [Ghost Pepper — Deathless Isaac File + Tainted Lost Streak](https://twitchvods.app/cobaltstreak/2949287980) | 2026-12-04 | 00:00–04:31:54 | 10h27 |
| [Deathless Isaac File + Tainted Lost Streak](https://twitchvods.app/cobaltstreak/2953262692) | 2026-12-08 | 00:00–01:14:55 | 6h49 |
| [Deathless File Grind + Tainted Lost Streak](https://twitchvods.app/cobaltstreak/2958913790) | 2026-12-14 | 00:00–02:03:53 | 9h22 |
| [Deathless Isaac File + Tainted Lost Streak](https://twitchvods.app/cobaltstreak/2960852440) | 2026-12-17 | 00:00–02:59:20 | 6h49 |
| [WE are BACK — Deathless Isaac](https://twitchvods.app/cobaltstreak/2927781606) | 2026-11-13 | 00:00–02:31:40 | 14h12 |
| same VOD, second Isaac chapter | 2026-11-13 | 04:01:13–05:54:42 | 14h12 |
| [Uncathon — Deathless Isaac up first](https://twitchvods.app/cobaltstreak/2937829884) | 2026-11-22 | 00:00–01:18:19 | 7h49 |

These are candidate stream segments, not eight runs. The Deathless/streak format has survivor bias and is likely a selected sample of high-risk situations. Use for skilled decisions and Tainted Lost context only after splitting the stream into individual runs and marking any resets/failures honestly.

### AnotherMatt_ — custom challenge archive

Archive index: https://twitchvods.app/anothermatt_

The channel index reports 41 VODs, 26 categorized as Repentance, about 182 hours of archived video, and 21.7K followers at discovery. This is evidence of a large creator archive, not a formal skill ranking.

Individual candidates:
- [Isaac !GAUNTLET+](https://twitchvods.app/anothermatt_/2967265703) — 3h51 Isaac segment.
- [Isaac !GAUNTLET+](https://twitchvods.app/anothermatt_/2966351576) — 4h46 Isaac segment.
- [Isaac WACKY BINGO vs Gross Vtuber](https://twitchvods.app/anothermatt_/2962433289) — 3h41 Isaac segment.
- [Isaac !GAUNTLET+](https://twitchvods.app/anothermatt_/2960846367) — 3h53 Isaac segment.

These belong in a custom-challenge/modded variety pool, not the core vanilla policy dataset. Verify the mod list, challenge rules and whether the stream segment includes multiple runs before annotation.

### MaflaTV — Spanish fresh-save-to-Dead-God archive

- [Twitch VOD archive index](https://twitchvods.app/es/maflatv)
- The discovery snapshot reports 89 total VODs, 86 The Binding of Isaac: Repentance VODs, approximately 280 hours, and an archive date range from 2021-09-30 to 2026-12-18.
- The archive includes a “+6000h 0 a Dead God” progression series. Its day-23 stream title reports progress at 373/641 achievements.
- This is a useful Spanish-language discovery index for fresh-save unlock/progression and ordinary gameplay diversity. It is not a claim that all 86 VODs are complete, uninterrupted, vanilla or available for training.

All archive sites are discovery indexes; the recording still belongs to its creator. Do not scrape/download or train from an archive without checking the creator/platform terms and obtaining permission where necessary.

## 7. Explicit exclusions

- Speedrun.com leaderboards and speedrun VODs: excluded from behavioral training by project decision because restart/seed-fishing and speed optimization conflict with robust poor-run completion.
- Racing+ and other speedrun-oriented modded race datasets: excluded from the core corpus; they optimize a different objective and may alter game mechanics.
- The 178-hour fresh-file-to-Dead-God speedrun playlist: excluded despite being an unlock progression source because it is explicitly a speedrun.
- Edited highlight reels: not behavioral ground truth. They may point to unlock events but cannot substitute for full VODs.
- Unverified third-party video: never mark as licensed or trainable merely because it is publicly viewable.

## 8. Required review before a video enters training

For each individual VOD, record:
1. Original creator/platform URL and exact start/end timestamps.
2. Publication and recording dates, duration, whether the whole run is shown and whether the VOD has cuts or pauses.
3. Target game build, DLC, mods and challenge rules.
4. Character, mode, difficulty, goal, run outcome and unlock result.
5. Whether resets/restarts occurred and whether the selected series filters out losses.
6. Permission/license status for the proposed ML use.
7. Annotation label provenance: ground-truth input, visually inferred action, strategic decision, or unknown.

A full recording ending in a loss is still a complete uninterrupted **failed run** and should be retained with its true outcome. A cut-off VOD or a run with strategic resets is not an uninterrupted full-run demonstration. Do not convert visual movement estimates into ground-truth keyboard inputs.

## 9. Current status

- Source discovery is in progress; the registry now has 40 Isaac Streaking player leads plus 28 video, guide, segment and archive candidates, including fresh-save progression and a separate Team Hitless specialist subset.
- The notebook now has 28 cells: category-first wiki crawling, a licensed Isaac Codex import for 719 collectible and 188 trinket summaries, and a separate knowledge-source registry. It includes 15 video/playlist candidates.
- The Colab notebook has **not** yet been executed to fetch the wiki corpus or Isaac Codex JSON. The VODs have **not** been downloaded, licensed, reviewed or annotated.
- No model has been trained from these sources. Do not start model training until the wiki export has been quality-checked and the VOD permissions/reviews/annotations are in place.

## Source links and supporting references

- wiki.gg: https://bindingofisaacrebirth.wiki.gg/
- wiki.gg rights: https://bindingofisaacrebirth.wiki.gg/wiki/Copyrights
- IsaacGuru: https://isaacguru.com/about
- Isaac Streaking rules: https://www.isaacstreaking.com/about
- Isaac Streaking Eden board: https://www.isaacstreaking.com/leaderboards/eden
- CrafterLynx: https://www.youtube.com/@crafterlynx
- Cobalt Streak: https://www.youtube.com/@CobaltStreak
- Sinvicta: https://www.youtube.com/@Sinvicta
- AnotherMatt: https://www.twitch.tv/anothermatt_


### Colab entity-name merge correction — 2026-12-28

A subsequent Colab execution exposed a pandas `KeyError: 'entity_name'` after the Codex candidate frame (which already has an empty `entity_name` field) was merged with the wiki identity index (also containing `entity_name`). Pandas suffixed the colliding fields, so the canonical name column no longer existed. The notebook now renames the wiki field to `resolved_entity_name` before merging and then assigns it to `entity_name`. The source metadata identifies the canonical `Items` page. This fixes the column contract; it does not imply that all names/effects are verified for the target build.


## Independent manual cross-check for historical item markers — 2026-12-28

IsaacGuru's [About page](https://isaacguru.com/about) states that the current Item Laboratory is based on game version 1.9.7.22, reads core item fields from game XML, and uses manually tested detailed descriptions. This makes it a useful independent manual reference against the Codex summaries, which are wiki-derived and tied to a historical wiki revision. It is not treated as an automatic authority: manual descriptions can still contain mistakes, and disagreements require review.

- Reference: https://isaacguru.com/
- Method and accuracy claims: https://isaacguru.com/about
- Changelog: https://isaacguru.com/changelog
- Reuse boundary: no bulk-reuse permission was confirmed. Use manual lookup only; do not scrape or bulk-copy the site.
- The new Colab cell 34 builds a 71-object / 149-event review packet with blank evidence fields and pending verdicts. It does not fetch IsaacGuru content. Reviewers must record the observed target-build effect, a short evidence excerpt, and the exact page URL. Any unresolved disagreement stays ambiguous.


## New-current-build VOD discovery — 2026-12-28

The notebook's source registry now includes two current-build discovery leads and one direct video link. All entries remain `candidate_only`, with `license_status=not_checked`.

### Isaac Heonyoung — 2026-12-26

- [YouTube VOD](https://www.youtube.com/watch?v=Jgxkt57Lm-k)
- Title: “🔥생] 아이작 리펜턴스+ 1.9.7.22 공식 패치 기념 에덴런” (Eden run celebrating the official 1.9.7.22 patch).
- Channel: [아이작 오헌영](https://www.youtube.com/@iwt2hw), described as an Isaac-focused channel. Its own description reports 30,946 hours of play as of 2026-07-31; this is self-reported experience, not an independent rank.
- What is evidenced: title, creator, publication date, target build stated in title.
- What remains unknown: whether the recording is one full uninterrupted run, outcome, visible in-game build, active mods, and reuse rights. Do not mark approved until these are checked.

### chewy4u — Eden streak candidates

- [YouTube upload candidate](https://www.youtube.com/watch?v=3JPOPo12lbw), title “eden streak 533+ | pb: 4822”, published 2026-12-26.
- [Creator channel](https://www.youtube.com/@chewy4u); [Twitch profile](https://www.twitch.tv/chewy4u).
- The [Isaac Streaking Eden–Chest board](https://www.isaacstreaking.com/leaderboards/eden) lists a creator high streak of 4,822. This is evidence for finding a high-skill creator; it does not prove the individual video's quality or exact build.
- A 2026-12-26 Twitch broadcast is also listed in external archive indexes, but it is not yet proven to be the same recording as the YouTube upload. Its game category appears as Repentance, not a verified Repentance+ build.
- What remains unknown: whether the YouTube upload is a complete VOD, run boundaries, continuity, outcome, exact build, mods and reuse rights.

### Why Isaac Streaking is a useful discovery index

The official [rules page](https://www.isaacstreaking.com/about) states that runs must be live-streamed with VODs enabled, played on Hard with a fully unlocked save, use the latest game version, and avoid gameplay-changing mods. This gives useful provenance signals and explains why streak runs include adverse outcomes. However, the page identifies the game as Repentance; check actual footage for the required Repentance+ 1.9.7.22 build.

### Rights and technical limits

- [YouTube third-party training policy](https://support.google.com/youtube/answer/15509945): the setting is off by default; all applicable rights holders must allow training; unauthorized downloads and scraping are prohibited. A local hobby model is not automatically an approved third-party YouTube training partner.
- [Twitch Terms of Service](https://www.twitch.tv/p/en/terms-of-service/): its current service license does not authorize data-mining, robots, or downloading except where Twitch expressly allows it or prior written permission applies.
- Creator permission may not cover underlying game footage, licensed music, overlays, or other third-party material. The project must confirm which rights are actually controlled and use an acquisition method consistent with platform terms.
- Ordinary video frames cannot reveal the current runtime's hidden entity IDs, coordinates, internal player/resource state, or actual keyboard events. Cell 35 v4 refuses to pretend otherwise. A separate image/sequence model or permissioned paired telemetry stream is required before VOD footage can supply the runtime policy's training features.

No VOD is approved or downloaded, no training labels have been produced, and no model has been trained.
