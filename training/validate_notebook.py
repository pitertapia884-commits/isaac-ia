#!/usr/bin/env python3
"""Static validation for the Google Colab training notebook.

This intentionally parses code cells without executing network requests, downloading
third-party media, or starting model training.
"""
from __future__ import annotations

import ast
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK_PATH = ROOT / "training" / "isaac_colab.ipynb"


def source_text(cell: dict) -> str:
    source = cell.get("source", "")
    return "".join(source) if isinstance(source, list) else str(source)


def assigned_list(module: ast.Module, variable: str) -> list[ast.expr]:
    for node in module.body:
        if isinstance(node, ast.Assign):
            if any(isinstance(target, ast.Name) and target.id == variable for target in node.targets):
                if isinstance(node.value, ast.List):
                    return node.value.elts
    raise AssertionError(f"Could not find list assignment: {variable}")


def main() -> None:
    notebook = json.loads(NOTEBOOK_PATH.read_text(encoding="utf-8"))
    assert notebook.get("nbformat") == 4, "Expected nbformat 4"
    cells = notebook.get("cells", [])
    assert cells, "Notebook has no cells"

    parsed_code_cells = 0
    for index, cell in enumerate(cells):
        if cell.get("cell_type") != "code":
            continue
        code = source_text(cell)
        try:
            ast.parse(code, filename=f"{NOTEBOOK_PATH.name}:cell-{index}")
        except SyntaxError as exc:
            raise AssertionError(
                f"Python syntax error in notebook cell {index}: {exc}"
            ) from exc
        parsed_code_cells += 1

    assert parsed_code_cells >= 14, "Unexpectedly few executable cells"

    source_code = source_text(cells[4])
    assert "# CELL VERSION: v1" in source_code
    assert 'print("Cell 5 version: v1")' in source_code

    annotation_code = source_text(cells[8])
    for required in (
        "# CELL VERSION: v2",
        'print("Cell 9 version: v2")',
        "'movement_features'",
        "'movement_action_source'",
        "'movement_feature_source'",
        "'movement_feature_confidence'",
        "'source_license_status'",
        "'source_full_run'",
        "'source_uninterrupted'",
        "'run_outcome'",
        "No user-played demonstrations are required",
    ):
        assert required in annotation_code, f"Missing professional VOD annotation field: {required}"

    training_code = source_text(cells[35])
    for required in (
        "# CELL VERSION: v4",
        'print("Cell 35 version: v4")',
        "professional-gameplay-annotation-queue.csv",
        "reviewed_sources.csv",
        "license_status",
        "Repentance+ 1.9.7.22",
        "movement_features",
        "movement_action_source",
        "movement_confidence",
        "movement_feature_source",
        "movement_feature_confidence",
        "runtime_entity_telemetry_v1",
        "feature_source_not_runtime_telemetry",
        "annotation_verified",
        "MIN_SAMPLES = 100",
        "MIN_RUNS = 3",
        "Professional VOD training readiness",
        "candidate_source_count",
        "annotation queue is an empty template",
        "Do not mark candidate sources as approved",
        "train_runs",
        "val_runs",
        "test_runs",
        "professional_vod_paired_telemetry_run_grouped_behavior_cloning",
        "isaac_professional_vod_movement_policy.json",
        "run_outcomes",
        "No user gameplay demonstrations or synthetic labels were used",
    ):
        assert required in training_code, f"Missing professional VOD training feature: {required}"

    assert "isaac-human-demonstrations.json" not in training_code
    assert "demonstrations.start()" not in training_code
    agent_code = (ROOT / "web" / "agent.mjs").read_text(encoding="utf-8")
    assert "untrained autonomous baseline" in agent_code
    assert "function chooseRoomExit" in agent_code
    assert "blockedExits" in agent_code
    assert "geometry-based room-exit navigation" in agent_code
    assert "await-demonstration" not in agent_code
    assert len(cells) >= 38, "Expected professional VOD, enemy/boss and floor/room knowledge cells"

    enemy_code = source_text(cells[36])
    for required in (
        "# CELL VERSION: v3",
        'print("Cell 36 version: v3")',
        "Category:Monsters",
        "Category:Bosses",
        "wiki_enemy_articles_raw.jsonl",
        "enemy_boss_candidate_review.csv",
        "enemy_boss_source_manifest.json",
        "behavior_section_candidates",
        "attack_pattern_section_candidates",
        "boss_phase_section_candidates",
        "target_build_verified",
        "verification_status",
        "No facts were auto-approved",
    ):
        assert required in enemy_code, f"Missing enemy/boss knowledge feature: {required}"

    world_code = source_text(cells[37])
    for required in (
        "# CELL VERSION: v1",
        'print("Cell 37 version: v1")',
        "Level Generation",
        "Chapters",
        "Basement",
        "Downpour",
        "Mines",
        "Corpse",
        "The Void",
        "floor_room_candidate_review.csv",
        "wiki_floor_room_articles_raw.jsonl",
        "floor_room_source_manifest.json",
        "environmental_hazards_candidate",
        "generation_rules_candidate",
        "target_build_verified",
        "No facts were auto-approved",
    ):
        assert required in world_code, f"Missing floor/room knowledge feature: {required}"

    registry = ast.parse(source_text(cells[4]))
    player_rows = assigned_list(registry, "streak_players")
    video_rows = assigned_list(registry, "video_candidates")
    video_appends = [
        node for node in ast.walk(registry)
        if isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and node.func.attr == "append"
        and isinstance(node.func.value, ast.Name)
        and node.func.value.id == "video_candidates"
    ]
    video_extends = [
        node for node in ast.walk(registry)
        if isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and node.func.attr == "extend"
        and isinstance(node.func.value, ast.Name)
        and node.func.value.id == "video_candidates"
        and node.args
        and isinstance(node.args[0], ast.List)
    ]
    appended_count = sum(len(node.args[0].elts) for node in video_extends)
    video_candidate_count = len(video_rows) + len(video_appends) + appended_count
    assert len(player_rows) == 40, f"Expected 40 discovery leads, got {len(player_rows)}"
    assert video_candidate_count == 31, (
        f"Expected 31 video/playlist candidates, got {video_candidate_count}"
    )

    codex_code = source_text(cells[25])
    assert "https://isaaccodex.com/open-data/en.json" in codex_code
    assert "CC-BY-SA-4.0" in codex_code
    assert "wiki_revision_id" in codex_code
    assert "target_build_verified': False" in codex_code

    knowledge_code = source_text(cells[27])
    assert "IsaacGuru Repentance+ Challenges" in knowledge_code
    assert "Team Hitless" in knowledge_code

    wiki_code = source_text(cells[22])
    assert "MAX_WIKI_PAGES = 3000" in wiki_code
    assert "MAX_CATEGORIES = 150" in wiki_code
    assert "CORE_WIKI_PAGES + list(page_titles.keys())" in wiki_code
    assert "categorymembers" in wiki_code
    assert "declared_rights" in wiki_code
    assert "'Item_id'" in wiki_code and "'Trinkets'" in wiki_code

    id_join_code = source_text(cells[29])
    assert "extract_entity_index('Items', 'collectible', '5.100')" in id_join_code
    assert "resolved title:" in id_join_code
    assert "HTML preview:" in id_join_code
    assert r"re.sub(r'\s+'" in id_join_code
    assert r"re.sub(r'\\s+'" not in id_join_code
    assert "extract_entity_index('Trinkets', 'trinket', '5.350')" in id_join_code
    assert "validate='many_to_one'" in id_join_code
    assert ".rename(columns={'entity_name': 'resolved_entity_name'})" in id_join_code
    assert "named_codex['entity_name'] = named_codex['resolved_entity_name']" in id_join_code
    assert "'page_title': 'Items'" in id_join_code
    assert "target_build_verified'] = False" in id_join_code
    assert "conflicting_names" in id_join_code
    assert "target_name_counts" in id_join_code
    assert "target_identity_status" in id_join_code
    assert "Recalculate conflicts AFTER removing historical identities" in id_join_code
    assert "collectible / 474" not in id_join_code

    audit_code = source_text(cells[30])
    for required in (
        "isaac_codex_named_candidates.jsonl",
        "duplicate_identity_keys",
        "missing_names",
        "missing_summaries",
        "missing_provenance",
        "wrong_license_metadata",
        "target_build_verified",
        "isaac_codex_named_candidates_audit.json",
        "structurally_clean",
        "does not certify gameplay effects",
    ):
        assert required in audit_code, f"Missing export-audit check: {required}"

    source_code = source_text(cells[4])
    assert "'segment_start_seconds', 'segment_end_seconds'" in source_code
    assert "heonyoung-repentance-plus-1-9-7-22-eden-2026-12-26" in source_code
    assert "chewy4u-eden-streak-twitch-2026-12-26" in source_code
    assert "chewy4u-youtube-eden-streak-2026-12-26" in source_code
    assert "cobalt-vod-2026-12-01-deathless" in source_code
    assert "anothermatt-vod-2967265703" in source_code
    assert "maflatv-fresh-save-archive-index" in source_code
    assert "speedrun.com/api" not in "\\n".join(source_text(c) for c in cells)

    review_queue_code = source_text(cells[31])
    for required in (
        "isaac_codex_target_build_review_queue.csv",
        "isaac_codex_historical_priority_review.csv",
        "high_historical_marker",
        "Repentance+ 1.9.7.22",
        "All records remain pending",
    ):
        assert required in review_queue_code, f"Missing target-build review-queue feature: {required}"

    historical_profile_code = source_text(cells[32])
    for required in (
        "isaac_codex_historical_records_review.csv",
        "isaac_codex_historical_markers_review.csv",
        "isaac_codex_historical_marker_profile.json",
        "marker_counts_by_version",
        "re.finditer",
        "flags=re.IGNORECASE",
        "Added|Removed",
        "parse_history_events",
        "expanded_compound",
        "compound_unresolved",
        "marker_version_raw",
        "marker_event_index",
        "marker_event_count",
        "raw_marker_label_counts",
        "Afterbirth †",
        "individual_version_tag_count",
        "expanded_history_event_count",
        "records_with_multiple_version_tags",
        "compound_tag_count",
        "unresolved_compound_count",
        "unparsed_line_count",
        "No effects were verified or auto-approved",
    ):
        assert required in historical_profile_code, f"Missing historical-marker profiling feature: {required}"

    independent_review_code = source_text(cells[33])
    for required in (
        "# CELL VERSION: v1",
        "isaac_codex_historical_independent_review_queue.csv",
        "isaac_codex_historical_independent_event_queue.csv",
        "isaac_codex_historical_independent_review_manifest.json",
        "ISAACGURU_REFERENCE_URL",
        "bulk_reuse_permission",
        "review_verdict",
        "expected_objects != 71",
        "expected_events != 149",
        "No facts were verified or auto-approved",
        "no model training was started",
    ):
        assert required in independent_review_code, f"Missing independent historical review feature: {required}"
    assert "requests.get" not in independent_review_code
    assert "requests.post" not in independent_review_code
    assert "target_build_verified'] = True" not in independent_review_code

    print(
        f"Notebook valid: {len(cells)} cells; {parsed_code_cells} Python cells parsed; "
        "40 player leads; 31 video/playlist candidates; category-first wiki crawl; "
        "licensed Isaac Codex JSON ingestion; ID/name cross-check; structural export audit; "
        "historical marker profiling."
    )


if __name__ == "__main__":
    main()
