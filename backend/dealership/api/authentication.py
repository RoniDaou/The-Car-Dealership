"""JWT authentication backed by HttpOnly cookies with CSRF protection."""

from django.conf import settings
from rest_framework import exceptions
from rest_framework.authentication import CSRFCheck
from rest_framework_simplejwt.authentication import JWTAuthentication


def _dummy_get_response(request):
    return None


class CookieJWTAuthentication(JWTAuthentication):
    """Accept Bearer tokens or the access-token cookie.

    Bearer-token clients do not need CSRF protection. Browser requests using
    cookies must provide Django's CSRF token for unsafe HTTP methods.
    """

    def authenticate(self, request):
        header = self.get_header(request)
        raw_token = self.get_raw_token(header) if header else None
        token_came_from_cookie = raw_token is None

        if token_came_from_cookie:
            raw_token = request.COOKIES.get(settings.JWT_ACCESS_COOKIE)
        if raw_token is None:
            return None

        validated_token = self.get_validated_token(raw_token)
        if token_came_from_cookie:
            self.enforce_csrf(request)
        return self.get_user(validated_token), validated_token

    def enforce_csrf(self, request):
        check = CSRFCheck(_dummy_get_response)
        check.process_request(request)
        reason = check.process_view(request, None, (), {})
        if reason:
            raise exceptions.PermissionDenied(f"CSRF verification failed: {reason}")
