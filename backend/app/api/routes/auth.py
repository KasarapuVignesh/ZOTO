from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.api.deps import DB, Account, AdminUser, CurrentUser
from app.constants import STAFF_ROLES
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.schemas import LoginIn, TokenOut, UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: DB):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not user.is_active or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: Account):
    return user


@router.get("/users", response_model=list[UserOut])
def list_users(db: DB, _: CurrentUser):
    return db.scalars(select(User).where(User.role.in_(STAFF_ROLES)).order_by(User.full_name)).all()


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(data: UserCreate, db: DB, _: AdminUser):
    if data.role.value not in STAFF_ROLES:
        raise HTTPException(status_code=422, detail="Team accounts must be admin, sales or delivery")
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="A user with this email already exists")
    user = User(
        email=email,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        role=data.role.value,
    )
    db.add(user)
    db.commit()
    return user
