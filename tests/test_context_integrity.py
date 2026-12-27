"""Context engineering integrity checks: zero broken Markdown links, Goal-Driven skill preserved, concise AGENTS.md."""
from __future__ import annotations

from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
MD_LINK_RE = re.compile(r"\[[^\]]+\]\(([^)]+)\)")


class ContextIntegrityTests(unittest.TestCase):
    def test_all_relative_markdown_links_resolve_to_existing_files(self):
        docs = [
            ROOT / "AGENTS.md",
            ROOT / "README.md",
            ROOT / "references" / "INDEX.md",
            *(ROOT / "factory").glob("*.md"),
            ROOT / "factory" / "cta" / "README.md",
            *(ROOT / "src" / "engine" / "docs").glob("*.md"),
            *(ROOT / ".agents" / "skills").rglob("*.md"),
        ]
        broken: list[str] = []
        for doc in docs:
            if not doc.exists():
                broken.append(f"Missing expected doc: {doc}")
                continue
            text = doc.read_text(encoding="utf-8")
            for target in MD_LINK_RE.findall(text):
                clean = target.strip().split("#", 1)[0].split(" ", 1)[0]
                if not clean or clean.startswith(("http://", "https://", "mailto:")):
                    continue
                resolved = (doc.parent / clean).resolve()
                if not resolved.exists():
                    broken.append(f"{doc.relative_to(ROOT)} -> {target} (resolved {resolved})")
        self.assertEqual(broken, [], "Broken relative Markdown links detected:\n" + "\n".join(broken))

    def test_goal_driven_skill_and_references_preserved(self):
        base = ROOT / ".agents" / "skills" / "goal-driven-historical-shorts"
        self.assertTrue((base / "SKILL.md").exists())
        self.assertTrue((base / "references" / "benchmark.md").exists())
        self.assertTrue((base / "references" / "hudhayfa-original.txt").exists())
        self.assertTrue((base / "references" / "editorial-judgment.md").exists())
        self.assertTrue((base / "references" / "hudhayfa-narrative-analysis.md").exists())

    def test_agents_md_is_concise_router_with_single_sources_of_truth(self):
        agents = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
        lines = agents.splitlines()
        self.assertLessEqual(len(lines), 100, f"AGENTS.md should stay a concise router (got {len(lines)} lines)")
        for required_pointer in (
            "factory/CHARTER.md",
            "factory/AGENT_ARCHITECTURE.md",
            "factory/QUALITY_FRAMEWORK.md",
            "factory/LEARNING_LOG.md",
            "src/engine/docs/API_CHEATSHEET.md",
            "scripts/preflight.py",
            "scripts/preview_stills.py",
        ):
            self.assertIn(required_pointer, agents)

    def test_restored_abu_dharr_approved_reference_exists(self):
        ref = ROOT / "factory" / "references" / "abu-dharr-approved-bf8e21b.txt"
        self.assertTrue(ref.exists())
        self.assertIn("أَبُو ذَرٍّ", ref.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
