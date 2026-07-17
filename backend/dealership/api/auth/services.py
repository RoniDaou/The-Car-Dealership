"""Reusable authentication helpers for cookies, email links, and activity data."""

from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.response import Response

from ...models import (
    PurchaseRequest,
    Inquiry,
    RentalBooking,
    TestDriveRequest,
    Review,
    TradeInRequest,
)

GENERIC_RESET_MESSAGE = "If an active account matches that email, password reset instructions have been sent."
GENERIC_VERIFICATION_MESSAGE = "If an unverified account matches that email, a new verification link has been sent."
VERIFICATION_SALT = "dealership.customer-email-verification"


def cookie_options(max_age: int) -> dict:
    """Return consistent secure-cookie settings for access and refresh tokens."""

    return {
        "max_age": int(max_age),
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "domain": settings.COOKIE_DOMAIN,
        "path": "/",
    }


def delete_auth_cookies(response: Response) -> None:
    """Remove both authentication cookies with matching path/domain options."""

    for name in (settings.JWT_ACCESS_COOKIE, settings.JWT_REFRESH_COOKIE):
        response.delete_cookie(
            name,
            path="/",
            domain=settings.COOKIE_DOMAIN,
            samesite=settings.COOKIE_SAMESITE,
        )


def send_verification_email(user) -> None:
    """Send a signed, expiring email-verification link."""

    token = signing.dumps(
        {"user_id": user.pk, "email": user.email},
        key=settings.SECRET_KEY,
        salt=VERIFICATION_SALT,
        compress=True,
    )
    verification_url = f"{settings.FRONTEND_URL}/account/verify?{urlencode({'token': token})}"
    send_mail(
        subject="Verify your Daou Motors email",
        message=(
            "Confirm that this email belongs to your Daou Motors account.\n\n"
            f"Open this secure link to verify your email:\n{verification_url}\n\n"
            "If you did not create this account, you can ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def send_password_reset_email(user) -> None:
    """Send Django's expiring password-reset token through the configured email backend."""

    query = urlencode(
        {
            "uid": urlsafe_base64_encode(force_bytes(user.pk)),
            "token": default_token_generator.make_token(user),
        }
    )
    reset_url = f"{settings.FRONTEND_URL}/account/reset?{query}"
    send_mail(
        subject="Reset your Daou Motors password",
        message=(
            "A password reset was requested for your Daou Motors account.\n\n"
            f"Open this secure link to choose a new password:\n{reset_url}\n\n"
            "If you did not request this, you can ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def customer_activity(user) -> list[dict]:
    """Build a compact, newest-first timeline across customer request models."""

    sources = [
        (TestDriveRequest, "test-drive", lambda item: f"Test drive · {item.vehicle.display_name if item.vehicle else 'Legacy request'}"),
        (RentalBooking, "rental", lambda item: f"Rental · {item.vehicle.display_name}"),
        (PurchaseRequest, "buy", lambda item: f"Buy · {item.vehicle.display_name if item.vehicle else 'Legacy request'}"),
        (TradeInRequest, "trade-in", lambda item: f"Trade-in · {item.year} {item.make} {item.model}"),
        (Inquiry, "inquiry", lambda item: item.subject),
        (Review, "review", lambda item: item.title),
    ]
    items: list[dict] = []
    for model, item_type, title in sources:
        for record in model.objects.filter(customer=user).order_by("-created_at")[:20]:
            status = "published" if isinstance(record, Review) and record.approved else (
                "pending moderation" if isinstance(record, Review) else record.get_status_display()
            )
            items.append(
                {
                    "id": record.pk,
                    "type": item_type,
                    "title": title(record),
                    "status": status,
                    "created_at": record.created_at,
                }
            )

    items.sort(key=lambda item: item["created_at"], reverse=True)
    return items[:20]
