"""Shared environment & file-locking utilities for Short VOX Studio CLI tools."""
from __future__ import annotations

from contextlib import contextmanager
import os
from pathlib import Path
from typing import Iterator


def load_dotenv_if_present(root: Path | None = None) -> dict[str, str]:
    """Load key=value pairs from .env into os.environ without overriding existing env vars.

    Never prints or logs secret values. Returns the names of keys loaded (values omitted).
    """
    candidates = [Path(".env")]
    if root is not None:
        root_env = root / ".env"
        if root_env.resolve() != Path(".env").resolve():
            candidates.append(root_env)

    loaded: dict[str, str] = {}
    for env_file in candidates:
        if not env_file.exists():
            continue
        for raw_line in env_file.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if not key or not val:
                continue
            if key not in os.environ or not os.environ[key].strip():
                os.environ[key] = val
                loaded[key] = "***"
        break
    return loaded


@contextmanager
def advisory_file_lock(lock_path: Path, timeout: float = 15.0) -> Iterator[None]:
    """Acquire a cross-platform exclusive lock around read-modify-write state mutations."""
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        from filelock import FileLock, Timeout
    except ImportError:
        yield
        return

    lock = FileLock(str(lock_path), timeout=timeout)
    try:
        with lock:
            yield
    except Timeout as exc:
        raise RuntimeError(
            f"Could not acquire state lock {lock_path} within {timeout}s — another agent/process is mutating factory state."
        ) from exc
