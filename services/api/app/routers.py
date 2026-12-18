"""API route modules."""


async def include_router():
    """Include routers - to be populated as features are added."""
    from fastapi import APIRouter
    
    router = APIRouter(prefix="/api/v1")
    
    # Health endpoint (defined in main.py)
    
    return router
