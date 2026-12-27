from enum import Enum
from typing import Annotated

from fastapi import Depends, HTTPException, status
from pydantic import BaseModel
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.constants import STAFF_ROLES
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import User

DB = Annotated[Session, Depends(get_db)]

_bearer = HTTPBearer(auto_error=False)


def get_account(
    db: DB, creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if creds is None:
        raise unauthorized
    user_id = decode_access_token(creds.credentials)
    if user_id is None:
        raise unauthorized
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise unauthorized
    return user


Account = Annotated[User, Depends(get_account)]
"""Any signed-in user: staff, student or mentor."""


def get_current_user(user: Account) -> User:
    """ZOTO staff only. Students and mentors get 403 on every staff route."""
    if user.role not in STAFF_ROLES:
        raise HTTPException(status_code=403, detail="ZOTO team only")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_student(user: Account) -> User:
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Students only")
    return user


StudentUser = Annotated[User, Depends(require_student)]


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


def columns(data: BaseModel, **dump_kwargs) -> dict:
    """Pydantic model -> dict of column values (enums as plain strings, Decimals kept exact)."""
    return {
        k: (v.value if isinstance(v, Enum) else v)
        for k, v in data.model_dump(**dump_kwargs).items()
    }


def get_or_404(db: Session, model, obj_id: int):
    obj = db.get(model, obj_id)
    if obj is None:
        raise HTTPException(status_code=404, detail=f"{model.__name__} not found")
    return obj
