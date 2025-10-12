#!/usr/bin/env python3
"""
Build script for Cassie Firefox Add-on
Copies source files to dist/ directory maintaining structure
"""

import shutil
from pathlib import Path

# Define project root and directories
PROJECT_ROOT = Path(__file__).parent.parent
SRC_DIR = PROJECT_ROOT / "src"
DIST_DIR = PROJECT_ROOT / "dist"

# File patterns to automatically copy from src root to dist
FILE_PATTERNS = [
    "*.html",
    "*.js",
]

# Files to exclude from automatic copying
EXCLUDE_FILES = [
    "firefox.manifest.json",  # Handled separately
    "chrome.manifest.json",   # Not needed for Firefox
]

# Directories to copy recursively from src to dist
DIRS_TO_COPY = [
    "vendor",
    "core",
    "plugins",
    "icons",
]

# Manifest file mapping (rename during copy)
MANIFEST_MAPPING = {
    "firefox.manifest.json": "manifest.json"
}


def clean_dist():
    """Remove existing dist directory"""
    if DIST_DIR.exists():
        print(f"Cleaning {DIST_DIR}...")
        shutil.rmtree(DIST_DIR)


def create_dist():
    """Create dist directory structure"""
    print(f"Creating {DIST_DIR}...")
    DIST_DIR.mkdir(exist_ok=True)


def copy_files():
    """Copy files matching patterns to dist"""
    print("Copying files...")
    copied_count = 0

    for pattern in FILE_PATTERNS:
        for src_file in SRC_DIR.glob(pattern):
            # Skip excluded files and directories
            if src_file.is_dir():
                continue
            if src_file.name in EXCLUDE_FILES:
                continue

            dst_file = DIST_DIR / src_file.name
            print(f"  {src_file.name}")
            shutil.copy2(src_file, dst_file)
            copied_count += 1

    if copied_count == 0:
        print("  WARNING: No files found matching patterns")


def copy_directories():
    """Copy directories to dist"""
    print("Copying directories...")
    for dir_name in DIRS_TO_COPY:
        src_dir = SRC_DIR / dir_name
        dst_dir = DIST_DIR / dir_name

        if src_dir.exists():
            print(f"  {dir_name}/")
            shutil.copytree(src_dir, dst_dir, dirs_exist_ok=True)
        else:
            print(f"  WARNING: {dir_name}/ not found in src/")


def copy_manifest():
    """Copy and rename manifest file"""
    print("Copying manifest...")
    for src_name, dst_name in MANIFEST_MAPPING.items():
        src_file = SRC_DIR / src_name
        dst_file = DIST_DIR / dst_name

        if src_file.exists():
            print(f"  {src_name} -> {dst_name}")
            shutil.copy2(src_file, dst_file)
        else:
            print(f"  WARNING: {src_name} not found in src/")


def build():
    """Main build function"""
    print("=" * 50)
    print("Building Cassie Firefox Add-on")
    print("=" * 50)

    clean_dist()
    create_dist()
    copy_files()
    copy_directories()
    copy_manifest()

    print("=" * 50)
    print("Build complete!")
    print(f"Output: {DIST_DIR}")
    print("=" * 50)


if __name__ == "__main__":
    build()
