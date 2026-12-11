from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from database import Base, engine
import models

import auth_routes
import inventory_routes
import request_routes
import matching_routes
import allocation_routes
import bank_response_routes

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="LifeLink API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)
app.include_router(request_routes.router)
app.include_router(matching_routes.router)
app.include_router(allocation_routes.router)
app.include_router(bank_response_routes.router)


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "service": "LifeLink"
    }


@app.get("/api/database/status")
def database_status():
    with engine.connect():
        return {"status": "connected"}


frontend_dist = (
    Path(__file__).resolve().parent.parent
    / "frontend" / "dist"
)

if frontend_dist.exists():
    app.mount(
        "/",
        StaticFiles(
            directory=str(frontend_dist),
            html=True
        ),
        name="frontend"
    )