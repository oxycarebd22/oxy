from fastapi import FastAPI

app = FastAPI(
    title="AdSense Publishing Network API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

@app.get("/api/v1/health", tags=["health"])
def health():
    return {"status": "ok", "service": "publishing-api"}
