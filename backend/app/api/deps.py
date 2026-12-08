import time
import uuid
from typing import Dict, Tuple
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select

from app.config.settings import settings
from app.core.security import decode_token
from app.database.session import AsyncSessionLocal, get_db
from app.models.user import User

# Configure OAuth2 scheme pointing to the login route
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login"
)

from app.core.blacklist import is_token_blacklisted

_USER_CACHE_TTL_SECONDS = 30.0
_user_cache: Dict[Tuple[uuid.UUID, int], Tuple[Dict[str, object], float]] = {}


def invalidate_user_cache(user_id: uuid.UUID) -> None:
    """Evict all cached token versions for a user when role/password/tokens change."""
    keys_to_remove = [k for k in _user_cache if k[0] == user_id]
    for k in keys_to_remove:
        _user_cache.pop(k, None)


def _snapshot_to_user(snap: Dict[str, object]) -> User:
    return User(
        id=snap["id"],
        email=snap["email"],
        hashed_password="",
        full_name=snap["full_name"],
        role=snap["role"],
        is_active=snap["is_active"],
        is_verified=snap["is_verified"],
        token_version=snap["token_version"],
        created_at=snap["created_at"],
        updated_at=snap["updated_at"],
    )


async def get_current_user(
    token: str = Depends(oauth2_scheme)
) -> User:
    """FastAPI dependency to retrieve the current authenticated user from JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Check if token is blacklisted
    if is_token_blacklisted(token):
        raise credentials_exception
        
    try:
        payload = decode_token(token)
        user_id_str: str = payload.get("sub")
        token_type: str = payload.get("type")
        token_version: int = payload.get("token_version")
        
        # Verify the subject exists and this is an access token
        if not user_id_str or token_type != "access":
            raise credentials_exception
            
        user_id = uuid.UUID(user_id_str)
    except (ValueError, Exception):
        raise credentials_exception

    cache_key = (user_id, int(token_version or 1))
    now = time.monotonic()
    cached = _user_cache.get(cache_key)
    if cached and cached[1] > now:
        snap = cached[0]
        if not snap["is_active"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user")
        return _snapshot_to_user(snap)

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
        
    # Verify token version matches user's current token version in DB
    if token_version != user.token_version:
        raise credentials_exception

    _user_cache[cache_key] = (
        {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "token_version": user.token_version,
            "created_at": user.created_at,
            "updated_at": user.updated_at,
        },
        now + _USER_CACHE_TTL_SECONDS,
    )
        
    return user


def check_role(allowed_roles: list[str]):
    """Returns a dependency that validates user roles."""
    async def role_dependency(
        current_user: User = Depends(get_current_user)
    ) -> User:
        user_role = str(current_user.role).strip().lower() if current_user.role else ""
        normalized_allowed_roles = [str(r).strip().lower() for r in allowed_roles]

        if user_role not in normalized_allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have enough permissions to access this resource."
            )
        return current_user
    return role_dependency



