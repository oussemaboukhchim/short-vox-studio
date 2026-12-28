import json
from pathlib import Path
import sys
import tempfile
import unittest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from documentary_vox_gate import verify_vox_review, digest


class DocumentaryVoxGateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.ep = self.root / "src/episodes/01-long-01"
        self.ep.mkdir(parents=True)
        self.source = self.ep / "Native.tsx"
        self.source.write_text(
            "import {VoxProStage} from '../../engine/vox/VoxProTactile';\n"
            "import {CinemaStage} from '../../engine/vox/CinemaStage';\n"
            "const Movie = () => <VoxProStage><CinemaStage cuts={[]}/></VoxProStage>;\n"
            "export const movie = {id:'NativeLong', component:Movie};"
        )
        (self.root / "src/Root.tsx").write_text("import {movie} from './episodes/01-long-01/Native';")
        self.review = self.ep / "vox-review.json"
        self.data = {"id": "01-long-01", "composition_id": "NativeLong", "visual_pass": True,
                     "scene_files": [{"path": str(self.source.relative_to(self.root)), "sha256": digest(self.source)}],
                     "previews": []}
        for i, phase in enumerate(("opening", "progression", "ending")):
            p = self.ep / f"still{i}.jpg"
            # Fixture only: checks integrity and fields, not artistic quality.
            Image.new("RGB", (640, 360), (i * 80, 15, 45)).save(p)
            self.data["previews"].append({"path": str(p.relative_to(self.root)), "sha256": digest(p),
                                           "phase": phase, "observation": f"Distinct preview {i}"})

    def run_gate(self):
        self.review.write_text(json.dumps(self.data))
        return verify_vox_review(self.root, "01-long-01", self.review)

    def test_accept_native_evidence(self):
        self.assertEqual(self.run_gate()["composition_id"], "NativeLong")

    def test_reject_flat_wrapper(self):
        self.source.write_text("export const movie={id:'NativeLong', component:()=> <OffthreadVideo/>};")
        self.data["scene_files"][0]["sha256"] = digest(self.source)
        with self.assertRaisesRegex(SystemExit, "VoxProStage"):
            self.run_gate()

    def test_reject_stale_composition(self):
        self.source.write_text(self.source.read_text() + "\n// changed")
        with self.assertRaisesRegex(SystemExit, "changed since"):
            self.run_gate()

    def test_reject_missing_phase(self):
        self.data["previews"][-1]["phase"] = "progression"
        with self.assertRaisesRegex(SystemExit, "opening, progression and ending"):
            self.run_gate()

    def test_reject_missing_review(self):
        with self.assertRaisesRegex(SystemExit, "--vox-review"):
            verify_vox_review(self.root, "01-long-01", None)


if __name__ == "__main__":
    unittest.main()
