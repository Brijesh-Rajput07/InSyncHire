# LOCATION: services/reporting_service/reporting_service/routes/__init__.py

"""Routes for Reporting Service."""

from .admin_routes import router as admin_router

__all__ = ["admin_router"]
