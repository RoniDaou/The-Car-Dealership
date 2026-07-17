"""URL routes for account registration, authentication, and recovery."""

from django.urls import path

from .views import (
    CookieLoginView,
    CookieRefreshView,
    CsrfTokenView,
    CustomerActivityView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    ResendVerificationView,
    VerifyEmailView,
)

urlpatterns = [
    path("auth/csrf/", CsrfTokenView.as_view(), name="auth-csrf"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/verify-email/", VerifyEmailView.as_view(), name="auth-verify-email"),
    path("auth/verify-email/resend/", ResendVerificationView.as_view(), name="auth-verify-email-resend"),
    path("auth/login/", CookieLoginView.as_view(), name="auth-login"),
    path("auth/refresh/", CookieRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/password-reset/", PasswordResetRequestView.as_view(), name="auth-password-reset"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("account/activity/", CustomerActivityView.as_view(), name="account-activity"),
]
