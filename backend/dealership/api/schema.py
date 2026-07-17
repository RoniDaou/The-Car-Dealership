"""OpenAPI extensions that describe Daou cookie-based JWT authentication."""

from drf_spectacular.extensions import OpenApiAuthenticationExtension


class CookieJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "dealership.api.authentication.CookieJWTAuthentication"
    name = "cookieJwtAuth"

    def get_security_definition(self, auto_schema):
        return {
            "type": "apiKey",
            "in": "cookie",
            "name": "daou_access",
            "description": "Short-lived JWT access token stored in an HttpOnly cookie.",
        }
