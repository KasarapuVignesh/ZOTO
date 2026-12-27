import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import accounts, auth, content, dashboard, leads, mentorship, programmes, public
from app.core.config import get_settings

logging.basicConfig(level=logging.INFO)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Backend for the ZOTO website, founder admin and the student & mentor mobile app.",
    docs_url="/docs" if settings.environment != "production" else None,
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)

API_PREFIX = "/api/v1"
for router in (
    public.router, programmes.public, auth.router, leads.router, accounts.router,
    content.router, dashboard.router, programmes.router,
    mentorship.public, mentorship.app_router, mentorship.mentor_router, mentorship.router,
):
    app.include_router(router, prefix=API_PREFIX)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
