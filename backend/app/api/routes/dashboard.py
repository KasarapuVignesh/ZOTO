from datetime import date

from fastapi import APIRouter, Query
from sqlalchemy import select

from app.api.deps import DB, AdminUser, CurrentUser
from app.models import RevenueTarget
from app.schemas import Dashboard, TargetsIn, TargetsOut
from app.services.dashboard import build_dashboard, get_targets

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=Dashboard)
def dashboard(db: DB, _: CurrentUser, year: int | None = Query(default=None, ge=2024, le=2100)):
    return build_dashboard(db, year or date.today().year)


@router.get("/targets/{year}", response_model=TargetsOut)
def read_targets(year: int, db: DB, _: CurrentUser):
    return get_targets(db, year)


@router.put("/targets/{year}", response_model=TargetsOut)
def set_targets(year: int, data: TargetsIn, db: DB, _: AdminUser):
    existing = {
        r.stream: r for r in db.scalars(select(RevenueTarget).where(RevenueTarget.year == year))
    }
    for stream, value in data.model_dump().items():
        if stream in existing:
            existing[stream].target_inr = value
        else:
            db.add(RevenueTarget(year=year, stream=stream, target_inr=value))
    db.commit()
    return get_targets(db, year)
