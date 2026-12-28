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

    assert parsed_code_cells >= 8, "Unexpectedly few executable cells"
    assert len(cells) >= 24, "Expected source registry and wiki ingestion cells"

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
    video_candidate_count = len(video_rows) + len(video_appends)
    assert len(player_rows) == 40, f"Expected 40 discovery leads, got {len(player_rows)}"
    assert video_candidate_count == 8, (
        f"Expected 8 video/playlist candidates, got {video_candidate_count}"
    )

    wiki_code = source_text(cells[22])
    assert "MAX_WIKI_PAGES = 3000" in wiki_code
    assert "MAX_CATEGORIES = 150" in wiki_code
    assert "CORE_WIKI_PAGES + list(page_titles.keys())" in wiki_code
    assert "categorymembers" in wiki_code
    assert "declared_rights" in wiki_code
    assert "speedrun.com/api" not in "\n".join(source_text(c) for c in cells)

    print(
        f"Notebook valid: {len(cells)} cells; {parsed_code_cells} Python cells parsed; "
        "40 player leads; 8 individual source candidates; category-first wiki crawl."
    )


if __name__ == "__main__":
    main()
