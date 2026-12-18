"""FastAPI application factory and main entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events (startup/shutdown)."""
    # Startup logic here
    yield
    # Shutdown logic here


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="AdSense Publishing Network API",
        description="Multi-site educational publishing platform API",
        version="0.1.0",
        lifespan=lifespan,
    )

    # CORS middleware configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # Configure based on environment
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include routers here when they're defined
    
    return app


app = create_app()


@app.get("/", tags=["Health"])
async def root():
    """Root health check endpoint."""
    return {
        "status": "ok",
        "service": "AdSense Publishing Network API",
        "version": "0.1.0",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Health check for load balancers and proxies."""
    return {"healthy": True}
