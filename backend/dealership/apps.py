"""Django application metadata for the dealership domain."""

from django.apps import AppConfig


class DealershipConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "dealership"

    def ready(self):
        # Importing the schema module registers custom OpenAPI extensions.
        from .api import schema  # noqa: F401
