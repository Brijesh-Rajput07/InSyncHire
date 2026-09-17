# LOCATION: services/interview_service/interview_service/routes/__init__.py

"""FastAPI routers for the Interview Service."""

from .interview_routes import router as interview_router
from .scorecard_routes import router as scorecard_router

__all__ = ["interview_router", "scorecard_router"]