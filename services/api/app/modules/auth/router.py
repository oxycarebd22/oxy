from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.rate_limiter import login_rate_limit, register_rate_limit
from app.core.security import (
    blacklist_token,
    create_token_pair,
    decode_refresh_token,
    get_password_hash,
    rotate_refresh_token,
    validate_password_strength,
    verify_password,
)
from app.db.session import get_db
from app.dependencies.auth import get_current_active_user, require_admin
from app.dependencies.site import get_current_site
from app.modules.audit.service import write_audit_log
from app.modules.auth.models import User, UserRole
from app.modules.auth.schemas import (
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    TokenResponse,
    UserCreate,
    UserListResponse,
    UserResponse,
    UserUpdate,
)
from app.modules.sites.models import Site
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
@login_rate_limit
def login(
    request: Request,
    credentials: LoginRequest,
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> TokenResponse:
    """Authenticate user and return access/refresh tokens."""
    user = db.scalar(
        select(User).where(
            User.username == credentials.username,
            User.site_id == current_site.id,
            User.is_active.is_(True),
        )
    )
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Update last login
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    access_token, refresh_token = create_token_pair(user.id, user.role.value, current_site.id)

    write_audit_log(
        db,
        action="login",
        resource_type="user",
        resource_id=user.id,
        site_id=current_site.id,
        user_id=user.id,
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user.id,
        username=user.username,
        email=user.email,
        role=user.role.value,
        site_id=current_site.id,
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    request: RefreshRequest,
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> TokenResponse:
    """Refresh access token using refresh token (rotates refresh token)."""
    try:
        access_token, new_refresh_token = rotate_refresh_token(
            request.refresh_token, db, current_site.id
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        ) from e

    # Get user for response
    payload = decode_refresh_token(request.refresh_token)
    user_id = payload.get("sub") if payload else None
    user = db.scalar(
        select(User).where(
            User.id == int(user_id),
            User.site_id == current_site.id,
            User.is_active.is_(True),
        )
    ) if user_id else None

    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        user_id=user.id if user else 0,
        username=user.username if user else "",
        email=user.email if user else "",
        role=user.role.value if user else "",
        site_id=current_site.id,
    )


@router.post("/logout")
def logout(
    request: LogoutRequest,
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> dict[str, str]:
    """Logout user by blacklisting tokens."""
    if request.access_token:
        blacklist_token(request.access_token)
    if request.refresh_token:
        blacklist_token(request.refresh_token)

    # Get current user for audit
    current_user = db.scalar(
        select(User).where(User.site_id == current_site.id)
    )
    if current_user:
        write_audit_log(
            db,
            action="logout",
            resource_type="user",
            resource_id=current_user.id,
            site_id=current_site.id,
            user_id=current_user.id,
        )

    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
def get_current_user_profile(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Get current user's profile."""
    return current_user


@router.patch("/me", response_model=UserResponse)
def update_current_user_profile(
    updates: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> User:
    """Update current user's profile."""
    update_data = updates.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "password" and value:
            errors = validate_password_strength(value)
            if errors:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="; ".join(errors),
                )
            value = get_password_hash(value)
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@register_rate_limit
def create_user(
    request: Request,
    user_data: UserCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> User:
    """Create a new user (admin only)."""
    errors = validate_password_strength(user_data.password)
    if errors:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="; ".join(errors),
        )

    existing = db.scalar(
        select(User).where(
            (User.username == user_data.username) | (User.email == user_data.email),
            User.site_id == current_site.id,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already exists",
        )

    user = User(
        site_id=current_site.id,
        username=user_data.username,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=UserRole(user_data.role),
        is_active=True,
        is_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("", response_model=PaginatedResponse[UserListResponse])
def list_users(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> PaginatedResponse[UserListResponse]:
    """List users in the current site (admin only)."""
    from app.dependencies.pagination import PaginationParams

    pagination = PaginationParams(page=page, page_size=page_size)

    stmt = (
        select(User)
        .where(User.site_id == current_site.id)
        .order_by(User.created_at.desc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    )
    count_stmt = select(func.count(User.id)).where(User.site_id == current_site.id)

    total = int(db.scalar(count_stmt) or 0)
    users = list(db.scalars(stmt).all())
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return PaginatedResponse[UserListResponse](
        items=[UserListResponse.model_validate(u) for u in users],
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        pages=pages,
    )


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> User:
    """Get a specific user (admin only)."""
    user = db.scalar(
        select(User).where(
            User.id == user_id,
            User.site_id == current_site.id,
        )
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return user


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    updates: UserUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> User:
    """Update a user (admin only)."""
    user = db.scalar(
        select(User).where(
            User.id == user_id,
            User.site_id == current_site.id,
        )
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot modify your own admin privileges",
        )

    update_data = updates.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "role":
            value = UserRole(value)
        if field == "password" and value:
            errors = validate_password_strength(value)
            if errors:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="; ".join(errors),
                )
            value = get_password_hash(value)
        setattr(user, field, value)

    db.commit()
    db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
    current_site: Site = Depends(get_current_site),
) -> None:
    """Delete a user (admin only)."""
    user = db.scalar(
        select(User).where(
            User.id == user_id,
            User.site_id == current_site.id,
        )
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete yourself",
        )

    db.delete(user)
    db.commit()
