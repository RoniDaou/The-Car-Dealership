"""Top-level URL map for the API, customer accounts, and staff administration."""

from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework import permissions

schema_permissions = [permissions.AllowAny] if settings.DEBUG else [permissions.IsAdminUser]

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path("api/", include("dealership.api.auth.urls")),
    path("api/schema/", SpectacularAPIView.as_view(permission_classes=schema_permissions), name="api-schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="api-schema", permission_classes=schema_permissions),
        name="api-docs",
    ),
    path("api/", include("dealership.api.urls")),
]
