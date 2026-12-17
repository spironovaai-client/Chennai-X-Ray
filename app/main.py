from fastapi import FastAPI, Request
from starlette.middleware.gzip import GZipMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.staticfiles import StaticFiles

from app.config import ANALYTICS_TOKEN, PRODUCTION, ROOT, TRUSTED_HOSTS
from app.headers import security_headers
from app.routes.pages import not_found, router

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_exception_handler(404, not_found)
app.add_middleware(GZipMiddleware, minimum_size=1024)
if PRODUCTION:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=TRUSTED_HOSTS)


@app.middleware("http")
async def site_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.update(security_headers(analytics=bool(ANALYTICS_TOKEN), https=PRODUCTION))
    if request.url.path.startswith("/static/") and response.status_code in (200, 304):
        response.headers["Cache-Control"] = "public, max-age=86400" if PRODUCTION else "no-cache"
    return response


app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
app.include_router(router)
