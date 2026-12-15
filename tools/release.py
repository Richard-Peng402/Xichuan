"""Package only the standalone game, its 19 starting points and player docs."""
import argparse
import hashlib
from pathlib import Path
import re
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
FOLDER = "栖川"
DEFAULT = ROOT / "栖川-全模型优化版.zip"
# Keep the allowlist independent of local saves or exports placed in examples/.
SCENARIOS = ("city ferry bridge night vote steel rain budget election parliament "
             "commute pension south move forum chengpu civic subway junction").split()


def assets():
    files = {s: ROOT / s for s in ("index.html", "gallery.html", "docs/游玩指南.md",
                                   "vendor/Three-LICENSE.txt")}
    files["开始游玩.txt"] = ROOT / "docs/开始游玩.txt"
    for index, theme in enumerate(("精选", "中式", "欧式", "复古", "哥特", "日式")):
        name = f"previews/collections/图鉴/{index:02d}-{theme}.webp"
        files[name] = ROOT / name
    for case in SCENARIOS:
        name = f"examples/{case}.qichuan.json" + (".gz" if case == "chengpu" else "")
        files[name] = ROOT / name
    return {FOLDER + "/" + key: path for key, path in files.items()}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def package(target):
    files = assets()
    page = (ROOT / "index.html").read_bytes()
    ids = re.findall(b'<script id="world-([a-z]+)"', page)
    if sorted(x.decode() for x in ids) != sorted(SCENARIOS):
        raise ValueError("Run node build.mjs and check the built-in scenarios before packing")
    if target.is_symlink() or target.suffix != ".zip":
        raise ValueError("Select a regular .zip output path")
    # The live page embeds the full bake. The gallery only loads a subset.
    atlas = (ROOT / "src/baked/atlas.mjs").read_bytes().partition(b"export const atlas=")[2].strip()
    if not atlas or atlas not in page:
        raise ValueError("The game page has stale model data. Run node build.mjs before packing")
    del page, atlas
    for test in ("tests/bake.mjs", "tests/model-coverage.mjs"):
        subprocess.run(["node", test], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        archive = Path(temp) / target.name
        with ZipFile(archive, "x", compression=ZIP_DEFLATED, compresslevel=6) as out:
            for name, path in files.items():
                if not path.is_file() or path.is_symlink():
                    raise ValueError(f"Missing or unsafe release file {path}")
                out.write(path, name)
        with ZipFile(archive) as check:
            if check.namelist() != list(files):
                raise ValueError("Wrong archive contents")
            for name, path in files.items():
                # Reading each member verifies the ZIP CRC as well.
                if digest(check.read(name)) != digest(path.read_bytes()):
                    raise ValueError(f"Inconsistent copy of {name}")
        archive.replace(target)
    print(f"{target.name} · {len(files)} files · {target.stat().st_size:,} bytes")
    print("sha256", digest(target.read_bytes()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT)
    package(parser.parse_args().output.absolute())
