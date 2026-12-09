"""Package the standalone Duplex Lab site for GitHub Pages using Python 3."""
from pathlib import Path
from shutil import copyfile


ROOT = Path(__file__).resolve().parent
PUBLIC_FILES = ("index.html", "styles.css", "duplex-data.js", "cutaway.js", "demo.js", "LICENSE")


def build():
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    extra = {entry.name for entry in output.iterdir()} - set(PUBLIC_FILES)
    if extra:
        raise ValueError("Unexpected files in dist: " + ", ".join(sorted(extra)))
    for name in PUBLIC_FILES:
        copyfile(ROOT / name, output / name)


if __name__ == "__main__":
    build()
