"""Punto de entrada FastAPI. Arranque: uvicorn app.main:app --port 8081."""

import asyncio
import logging
import re
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.db import Base, get_session_factory, get_engine, init_db
from app.routers import (
    auth,
    catalog,
    finance,
    orders,
    organizations,
    print_jobs,
    printers,
    public,
    queue,
    stats,
    ws,
)
from app.seed import seed_demo
from app.seed_nova202 import seed_nova202
from app.seed_all_orgs import PEDIDOS_MINIMOS_PARA_SKIP, seed_all_orgs

log = logging.getLogger("novalab")

# Orígenes permitidos para CORS (mismo patrón que CORSMiddleware).
_CORS_ORIGIN_REGEX = re.compile(
    r"https?://(localhost|127\.0\.0\.1|192\.168\.1\.84)(:\d+)?|"
    r"https://hibiinova\.github\.io|https?://.*\.pages\.dev|"
    r"https?://.*\.vercel\.app"
)


def _hay_org_con_pocos_pedidos(session) -> bool:
    """Devuelve True si alguna organización tiene menos de 20 pedidos."""
    from app.models import Order, Organization
    for org in session.scalars(select(Organization)).all():
        n = session.scalar(
            select(func.count(Order.id)).where(
                Order.organization_id == org.id
            )
        ) or 0
        if n < PEDIDOS_MINIMOS_PARA_SKIP:
            return True
    return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db(settings.db_url)
    # Crea las tablas si faltan (idempotente). Alembic queda para migraciones
    # de producción; en dev/tests esto evita el paso manual inicial.
    Base.metadata.create_all(get_engine())
    if settings.seed_demo:
        session = get_session_factory()()
        try:
            try:
                seed_demo(session)
                # Poblado idempotente de la organización demo ORG-NOVA-202
                # ("NOVALAB Studio Bajío") con datos históricos de los últimos 6
                # meses para Finanzas (pedidos, print_jobs, gastos).
                seed_nova202(session)
                # Poblado idempotente de datos históricos de 6 meses (jul-dic
                # 2026) para TODAS las organizaciones que tengan menos de 20
                # pedidos (ORG-NOVA-101, ORG-NOVA-202 y cualquier otra activa).
                # Solo se ejecuta si alguna organización tiene menos de 20 pedidos.
                if _hay_org_con_pocos_pedidos(session):
                    seed_all_orgs(session)
            except Exception as e:
                # Nunca permitir que un fallo del seed impida que el backend
                # levante y responda peticiones HTTP (evita 502 Bad Gateway).
                log.exception("Seed falló (no crítico): %s", e)
                session.rollback()
        finally:
            session.close()
    # BE-02: poller de impresoras OctoPrint (se omite en tests vía flag).
    poller_task: asyncio.Task | None = None
    if settings.poller_enabled:
        from app.services.poller import poller_loop

        poller_task = asyncio.create_task(poller_loop())
    yield
    if poller_task is not None:
        poller_task.cancel()
        with suppress(asyncio.CancelledError):
            await poller_task


app = FastAPI(
    title="NOVALAB API",
    version="0.1.0",
    description="Backend único (BE-01..BE-21) para el ecosistema NOVALAB.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    # Flutter web usa puertos aleatorios en dev; cualquier localhost pasa.
    # Hosting estático gratuito (*.pages.dev, *.vercel.app) y LAN de la Pi.
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|192\.168\.1\.84)(:\d+)?|https://hibiinova\.github\.io|https?://.*\.pages\.dev|https?://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Respuesta uniforme `{code, message}` (schema Error del contrato)."""
    detail = exc.detail
    if isinstance(detail, dict) and "code" in detail:
        return JSONResponse(status_code=exc.status_code, content=detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": "error", "message": str(detail)},
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_error_handler(request: Request, exc: SQLAlchemyError):
    """Errores de base de datos: 503 si está bloqueada, 500 en otro caso.

    Nunca deja escapar una excepción no controlada que FastAPI/CORS no pueda
    envolver con cabeceras CORS (evita que el navegador enmascare el error).
    """
    log.exception("Error de base de datos: %s", exc)
    status = 503 if "database is locked" in str(exc) else 500
    return _json_response_with_cors(
        request,
        status_code=status,
        content={"code": "database_error",
                 "message": "No se pudo acceder a la base de datos. Inténtelo de nuevo."},
    )


@app.exception_handler(Exception)
async def api_error_handler(request: Request, exc: Exception):
    """Respuesta 500 uniforme con cabeceras CORS para que el navegador nunca
    enmascare un error del backend con un bloqueo CORS."""
    log.exception("Error interno no controlado: %s", exc)
    return _json_response_with_cors(
        request,
        status_code=500,
        content={"code": "internal_error",
                 "message": "Error interno del servidor."},
    )


def _json_response_with_cors(request: Request, *, status_code: int,
                             content: dict) -> JSONResponse:
    """JSONResponse que repite las cabeceras CORS de la petición de origen.

    FastAPI solo inyecta cabeceras CORS en respuestas que atraviesan
    CORSMiddleware; los manejadores de excepción de 500 devuelven una
    respuesta directa que el navegador puede interpretar como error CORS si
    falta `Access-Control-Allow-Origin`.
    """
    origin = request.headers.get("origin")
    allow_origin = ""
    if origin:
        allow_origin = origin if _origin_allowed(origin) else "*"
    headers = {"Vary": "Origin"}
    if allow_origin:
        headers["Access-Control-Allow-Origin"] = allow_origin
    if request.headers.get("access-control-request-method"):
        headers["Access-Control-Allow-Methods"] = "*"
    if request.headers.get("access-control-request-headers"):
        headers["Access-Control-Allow-Headers"] = "*"
    return JSONResponse(status_code=status_code, content=content,
                        headers=headers)


def _origin_allowed(origin: str) -> bool:
    allowed = settings.cors_origins_list
    if origin in allowed:
        return True
    return bool(_CORS_ORIGIN_REGEX.match(origin))


@app.get("/health", tags=["health"], operation_id="health")
def health():
    return {"status": "ok", "version": "0.1.0"}


# Routers
app.include_router(auth.router)
app.include_router(organizations.router)
app.include_router(public.router)
app.include_router(printers.router)
app.include_router(queue.router)
app.include_router(print_jobs.router)
app.include_router(orders.router)
app.include_router(catalog.router)
app.include_router(finance.router)
app.include_router(stats.router)
app.include_router(ws.router)
