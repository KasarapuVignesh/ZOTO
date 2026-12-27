"""Admin management of website content: portfolio, testimonials and job openings."""

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import DB, CurrentUser, columns, get_or_404
from app.models import JobOpening, PortfolioItem, Testimonial
from app.schemas import (
    JobIn,
    JobOut,
    PortfolioIn,
    PortfolioOut,
    TestimonialIn,
    TestimonialOut,
)

router = APIRouter(prefix="/content", tags=["content"])


def _save(db, obj):
    db.add(obj)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="An item with this slug already exists")
    db.refresh(obj)
    return obj


@router.get("/portfolio", response_model=list[PortfolioOut])
def list_portfolio(db: DB, _: CurrentUser):
    return db.scalars(select(PortfolioItem).order_by(PortfolioItem.sort_order, PortfolioItem.id)).all()


@router.post("/portfolio", response_model=PortfolioOut, status_code=201)
def create_portfolio(data: PortfolioIn, db: DB, _: CurrentUser):
    return _save(db, PortfolioItem(**columns(data)))


@router.put("/portfolio/{item_id}", response_model=PortfolioOut)
def update_portfolio(item_id: int, data: PortfolioIn, db: DB, _: CurrentUser):
    item = get_or_404(db, PortfolioItem, item_id)
    for k, v in columns(data).items():
        setattr(item, k, v)
    return _save(db, item)


@router.delete("/portfolio/{item_id}", status_code=204)
def delete_portfolio(item_id: int, db: DB, _: CurrentUser):
    db.delete(get_or_404(db, PortfolioItem, item_id))
    db.commit()


@router.get("/testimonials", response_model=list[TestimonialOut])
def list_testimonials(db: DB, _: CurrentUser):
    return db.scalars(select(Testimonial).order_by(Testimonial.id.desc())).all()


@router.post("/testimonials", response_model=TestimonialOut, status_code=201)
def create_testimonial(data: TestimonialIn, db: DB, _: CurrentUser):
    return _save(db, Testimonial(**columns(data)))


@router.put("/testimonials/{item_id}", response_model=TestimonialOut)
def update_testimonial(item_id: int, data: TestimonialIn, db: DB, _: CurrentUser):
    item = get_or_404(db, Testimonial, item_id)
    for k, v in columns(data).items():
        setattr(item, k, v)
    return _save(db, item)


@router.delete("/testimonials/{item_id}", status_code=204)
def delete_testimonial(item_id: int, db: DB, _: CurrentUser):
    db.delete(get_or_404(db, Testimonial, item_id))
    db.commit()


@router.get("/jobs", response_model=list[JobOut])
def list_jobs(db: DB, _: CurrentUser):
    return db.scalars(select(JobOpening).order_by(JobOpening.id.desc())).all()


@router.post("/jobs", response_model=JobOut, status_code=201)
def create_job(data: JobIn, db: DB, _: CurrentUser):
    return _save(db, JobOpening(**columns(data)))


@router.put("/jobs/{item_id}", response_model=JobOut)
def update_job(item_id: int, data: JobIn, db: DB, _: CurrentUser):
    item = get_or_404(db, JobOpening, item_id)
    for k, v in columns(data).items():
        setattr(item, k, v)
    return _save(db, item)


@router.delete("/jobs/{item_id}", status_code=204)
def delete_job(item_id: int, db: DB, _: CurrentUser):
    db.delete(get_or_404(db, JobOpening, item_id))
    db.commit()
