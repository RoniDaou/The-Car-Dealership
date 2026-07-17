"""Small production middleware used across the dealership API."""

import re
from uuid import uuid4

REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._:-]{1,128}$")


class RequestIdMiddleware:
    """Attach a safe request identifier to every response for support tracing."""

    header_name = "HTTP_X_REQUEST_ID"

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        supplied = request.META.get(self.header_name, "").strip()
        request.request_id = supplied if REQUEST_ID_PATTERN.fullmatch(supplied) else uuid4().hex
        response = self.get_response(request)
        response["X-Request-ID"] = request.request_id
        return response
