"""Customer authentication endpoints using secure cookies and CSRF protection."""

import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import (
    CsrfTokenSerializer,
    CustomerProfileSerializer,
    EmailSerializer,
    MessageSerializer,
    PasswordResetConfirmSerializer,
    RegistrationSerializer,
    VerifiedCustomerTokenSerializer,
)
from .services import (
    GENERIC_RESET_MESSAGE,
    cookie_options,
    customer_activity,
    delete_auth_cookies,
    send_password_reset_email,
)

logger = logging.getLogger(__name__)
User = get_user_model()


class NoStoreResponseMixin:
    """Prevent browsers and intermediaries from caching account responses."""

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs,
        )
        response["Cache-Control"] = "no-store, max-age=0"
        response["Pragma"] = "no-cache"
        return response


class CsrfTokenView(NoStoreResponseMixin, APIView):
    """Set Django's CSRF cookie and return its matching request token."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: CsrfTokenSerializer})
    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        from django.middleware.csrf import get_token

        return Response({"csrfToken": get_token(request)})


@method_decorator(csrf_protect, name="dispatch")
class RegisterView(NoStoreResponseMixin, generics.CreateAPIView):
    """Create an account that can sign in immediately."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = RegistrationSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    @extend_schema(responses={201: MessageSerializer})
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {
                "message": (
                    "Your account was created. "
                    "You can sign in now."
                )
            },
            status=status.HTTP_201_CREATED,
        )


@method_decorator(csrf_protect, name="dispatch")
class ResendVerificationView(
    NoStoreResponseMixin,
    generics.GenericAPIView,
):
    """Keep the endpoint available while verification is disabled."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = EmailSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "verification"

    @extend_schema(responses={200: MessageSerializer})
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return Response(
            {
                "message": (
                    "Email verification is disabled. "
                    "You can sign in directly."
                )
            }
        )


@method_decorator(csrf_protect, name="dispatch")
class VerifyEmailView(NoStoreResponseMixin, APIView):
    """Keep the endpoint available while verification is disabled."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "verification"

    @extend_schema(request=None, responses={200: MessageSerializer})
    def post(self, request):
        return Response(
            {
                "message": (
                    "Email verification is disabled. "
                    "You can sign in directly."
                )
            }
        )


@method_decorator(csrf_protect, name="dispatch")
class CookieLoginView(
    NoStoreResponseMixin,
    TokenObtainPairView,
):
    """Issue access and refresh JWTs as HttpOnly cookies."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = VerifiedCustomerTokenSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    @extend_schema(responses={200: MessageSerializer})
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)

        access = response.data.pop("access")
        refresh = response.data.pop("refresh")

        response.set_cookie(
            settings.JWT_ACCESS_COOKIE,
            access,
            **cookie_options(
                settings.SIMPLE_JWT[
                    "ACCESS_TOKEN_LIFETIME"
                ].total_seconds()
            ),
        )

        response.set_cookie(
            settings.JWT_REFRESH_COOKIE,
            refresh,
            **cookie_options(
                settings.SIMPLE_JWT[
                    "REFRESH_TOKEN_LIFETIME"
                ].total_seconds()
            ),
        )

        response.data = {
            "message": "Signed in successfully."
        }

        return response


@method_decorator(csrf_protect, name="dispatch")
class CookieRefreshView(
    NoStoreResponseMixin,
    generics.GenericAPIView,
):
    """Rotate the refresh token and replace the access cookie."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = TokenRefreshSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "refresh"

    @extend_schema(
        request=None,
        responses={200: MessageSerializer},
    )
    def post(self, request):
        refresh = request.COOKIES.get(
            settings.JWT_REFRESH_COOKIE
        )

        if not refresh:
            return Response(
                {
                    "detail": (
                        "Refresh token is missing."
                    )
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = self.get_serializer(
            data={"refresh": refresh}
        )
        serializer.is_valid(raise_exception=True)

        response = Response(
            {"message": "Session refreshed."}
        )

        response.set_cookie(
            settings.JWT_ACCESS_COOKIE,
            serializer.validated_data["access"],
            **cookie_options(
                settings.SIMPLE_JWT[
                    "ACCESS_TOKEN_LIFETIME"
                ].total_seconds()
            ),
        )

        rotated_refresh = (
            serializer.validated_data.get("refresh")
        )

        if rotated_refresh:
            response.set_cookie(
                settings.JWT_REFRESH_COOKIE,
                rotated_refresh,
                **cookie_options(
                    settings.SIMPLE_JWT[
                        "REFRESH_TOKEN_LIFETIME"
                    ].total_seconds()
                ),
            )

        return response


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(NoStoreResponseMixin, APIView):
    """End the browser session by removing authentication cookies."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    @extend_schema(
        request=None,
        responses={200: MessageSerializer},
    )
    def post(self, request):
        response = Response(
            {"message": "Signed out."}
        )

        delete_auth_cookies(response)

        return response


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetRequestView(
    NoStoreResponseMixin,
    generics.GenericAPIView,
):
    """Send reset instructions without revealing account existence."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = EmailSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    @extend_schema(responses={200: MessageSerializer})
    def post(self, request):
        serializer = self.get_serializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        user = User.objects.filter(
            email__iexact=(
                serializer.validated_data["email"]
            ),
            is_active=True,
        ).first()

        if user:
            try:
                send_password_reset_email(user)
            except Exception:
                logger.exception(
                    "Unable to deliver password reset email"
                )

        return Response(
            {"message": GENERIC_RESET_MESSAGE}
        )


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetConfirmView(
    NoStoreResponseMixin,
    generics.GenericAPIView,
):
    """Set a new password and invalidate older JWT sessions."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = PasswordResetConfirmSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    @extend_schema(responses={200: MessageSerializer})
    def post(self, request):
        serializer = self.get_serializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        user.set_password(
            serializer.validated_data["new_password"]
        )
        user.save(update_fields=["password"])

        response = Response(
            {
                "message": (
                    "Your password has been updated. "
                    "You can now sign in."
                )
            }
        )

        delete_auth_cookies(response)

        return response


class CustomerActivityView(
    NoStoreResponseMixin,
    APIView,
):
    """Return the signed-in customer's activity timeline."""

    permission_classes = [
        permissions.IsAuthenticated
    ]

    @extend_schema(
        responses={
            200: inline_serializer(
                name="CustomerActivityResponse",
                fields={
                    "items": inline_serializer(
                        name="CustomerActivityItem",
                        many=True,
                        fields={
                            "id": (
                                serializers.IntegerField()
                            ),
                            "type": (
                                serializers.CharField()
                            ),
                            "title": (
                                serializers.CharField()
                            ),
                            "status": (
                                serializers.CharField()
                            ),
                            "created_at": (
                                serializers.DateTimeField()
                            ),
                        },
                    )
                },
            )
        }
    )
    def get(self, request):
        return Response(
            {
                "items": customer_activity(
                    request.user
                )
            }
        )


class MeView(
    NoStoreResponseMixin,
    generics.RetrieveAPIView,
):
    """Return the current authenticated customer profile."""

    permission_classes = [
        permissions.IsAuthenticated
    ]
    serializer_class = CustomerProfileSerializer

    def get_object(self):
        return self.request.user