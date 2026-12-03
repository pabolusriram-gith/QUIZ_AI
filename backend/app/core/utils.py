import json
from datetime import datetime, timezone
from typing import Any, List, Optional
from fastapi import HTTPException, status


def to_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalize a naive or timezone-aware datetime into UTC."""
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def validate_availability_window(
    available_from: Optional[datetime],
    available_until: Optional[datetime],
) -> None:
    """Ensure available_until is strictly later than available_from when both are set."""
    from_utc = to_utc(available_from)
    until_utc = to_utc(available_until)
    if from_utc and until_utc and until_utc <= from_utc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Available Until must be later than Available From.",
        )


def coerce_id_list(raw: Any) -> Optional[List[str]]:
    """Normalize a list of string IDs from JSON columns, JSON strings, or split character lists."""
    if raw is None:
        return None

    if isinstance(raw, list):
        # Repair legacy rows where list(json_string) split '["uuid", ...]' into single characters
        if len(raw) >= 2 and raw[0] == "[" and raw[-1] == "]" and all(isinstance(x, str) and len(x) == 1 for x in raw):
            try:
                parsed = json.loads("".join(raw))
                if isinstance(parsed, list):
                    return [str(x) for x in parsed]
            except (json.JSONDecodeError, ValueError):
                pass
        return [str(x) for x in raw]

    if isinstance(raw, str):
        stripped = raw.strip()
        if not stripped:
            return []
        try:
            parsed = json.loads(stripped)
            if isinstance(parsed, list):
                return [str(x) for x in parsed]
        except (json.JSONDecodeError, ValueError):
            pass

    return None


def parse_id_list(raw: Any) -> List[str]:
    """Return a non-null list of string IDs from raw DB/JSON input."""
    return coerce_id_list(raw) or []
