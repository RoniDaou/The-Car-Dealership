"""Regression tests for this API area."""

from datetime import date, timedelta
from urllib.parse import parse_qs, urlparse

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from ..models import Vehicle

User = get_user_model()


class CustomerAuthenticationTests(APITestCase):
    def test_csrf_is_required_for_cookie_authentication_endpoints(self):
        csrf_client = APIClient(enforce_csrf_checks=True)
        payload = {
            "username": "protecteduser",
            "email": "protected@example.com",
            "first_name": "Protected",
            "last_name": "User",
            "password": "SecurePass123!",
        }

        rejected = csrf_client.post("/api/auth/register/", payload, format="json")
        self.assertEqual(rejected.status_code, 403)

        token_response = csrf_client.get("/api/auth/csrf/")
        accepted = csrf_client.post(
            "/api/auth/register/",
            payload,
            format="json",
            HTTP_X_CSRFTOKEN=token_response.data["csrfToken"],
        )
        self.assertEqual(accepted.status_code, 201)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_registration_login_refresh_profile_and_logout(self):
        registration = self.client.post(
            "/api/auth/register/",
            {
                "username": "globalclient",
                "email": "GlobalClient@Example.com",
                "first_name": "Global",
                "last_name": "Client",
                "password": "SecurePass123!",
            },
            format="json",
        )
        self.assertEqual(registration.status_code, 201)
        self.assertIn("sign in", registration.data["message"].lower())
        user = User.objects.get(username="globalclient")
        self.assertEqual(user.email, "globalclient@example.com")
        self.assertFalse(user.email_verified)
        self.assertEqual(len(mail.outbox), 0)

        login = self.client.post(
            "/api/auth/login/",
            {"username": "globalclient", "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("daou_access", login.cookies)
        self.assertIn("daou_refresh", login.cookies)
        self.assertNotIn("access", login.data)

        profile = self.client.get("/api/auth/me/")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["email"], "globalclient@example.com")
        self.assertFalse(profile.data["email_verified"])
        self.assertEqual(profile["Cache-Control"], "no-store, max-age=0")

        refreshed = self.client.post("/api/auth/refresh/", {}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("daou_access", refreshed.cookies)

        logged_out = self.client.post("/api/auth/logout/", {}, format="json")
        self.assertEqual(logged_out.status_code, 200)
        self.assertEqual(logged_out.cookies["daou_access"]["max-age"], 0)


    def test_authenticated_submissions_appear_only_in_the_customer_activity(self):
        customer = User.objects.create_user(
            username="activityuser",
            email="activity@example.com",
            password="SecurePass123!",
        )
        other_customer = User.objects.create_user(
            username="otheruser",
            email="other@example.com",
            password="SecurePass123!",
        )
        vehicle = Vehicle.objects.create(
            stock_number="ACTIVITY-001",
            make="Daou",
            model="Account",
            year=date.today().year,
            price=100000,
            mileage=0,
            status=Vehicle.Status.AVAILABLE,
            condition=Vehicle.Condition.NEW,
            body_style="Sedan",
            fuel_type="Electric",
            transmission="Automatic",
        )
        self.client.force_authenticate(customer)
        response = self.client.post(
            "/api/test-drives/",
            {
                "vehicle": vehicle.id,
                "customer": other_customer.id,
                "customer_name": "Spoofed Customer",
                "email": "spoofed@example.com",
                "preferred_date": str(date.today() + timedelta(days=4)),
                "preferred_time": "14:00:00",
                "location": "Daou Global Studio",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)

        test_drive = vehicle.test_drive_requests.get(pk=response.data["id"])
        self.assertEqual(test_drive.customer, customer)
        self.assertEqual(test_drive.email, customer.email)

        activity = self.client.get("/api/account/activity/")
        self.assertEqual(activity.status_code, 200)
        self.assertEqual(len(activity.data["items"]), 1)
        self.assertEqual(activity.data["items"][0]["type"], "test-drive")
        self.assertNotIn("email", activity.data["items"][0])

        self.client.force_authenticate(other_customer)
        other_activity = self.client.get("/api/account/activity/")
        self.assertEqual(other_activity.data["items"], [])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_password_reset_is_private_and_invalidates_existing_tokens(self):
        customer = User.objects.create_user(
            username="resetuser",
            email="reset@example.com",
            password="SecurePass123!",
        )
        login = self.client.post(
            "/api/auth/login/",
            {"username": "resetuser", "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

        requested = self.client.post(
            "/api/auth/password-reset/",
            {"email": "RESET@example.com"},
            format="json",
        )
        self.assertEqual(requested.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        reset_url = next(line for line in mail.outbox[0].body.splitlines() if line.startswith("http"))
        values = {key: value[0] for key, value in parse_qs(urlparse(reset_url).query).items()}

        confirmed = self.client.post(
            "/api/auth/password-reset/confirm/",
            {
                "uid": values["uid"],
                "token": values["token"],
                "new_password": "NewSecurePass456!",
            },
            format="json",
        )
        self.assertEqual(confirmed.status_code, 200)

        # CHECK_REVOKE_TOKEN rejects the JWT issued before the password change.
        stale_session = self.client.get("/api/auth/me/")
        self.assertEqual(stale_session.status_code, 401)

        customer.refresh_from_db()
        self.assertTrue(customer.check_password("NewSecurePass456!"))
        self.assertFalse(customer.check_password("SecurePass123!"))

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_password_reset_does_not_reveal_unknown_emails(self):
        response = self.client.post(
            "/api/auth/password-reset/",
            {"email": "missing@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("If an active account", response.data["message"])
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_verification_resend_does_not_reveal_unknown_emails(self):
        response = self.client.post(
            "/api/auth/verify-email/resend/",
            {"email": "missing@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("If an unverified account", response.data["message"])
        self.assertEqual(len(mail.outbox), 0)

    def test_duplicate_email_is_case_insensitive(self):
        User.objects.create_user(username="first", email="customer@example.com", password="SecurePass123!")

        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "second",
                "email": "CUSTOMER@example.com",
                "password": "DifferentPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_weak_password_is_rejected(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "weakuser",
                "email": "weak@example.com",
                "password": "password",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)


    def test_public_registration_cannot_create_staff_or_admin_accounts(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "regularonly",
                "email": "regularonly@example.com",
                "password": "SecurePass123!",
                "is_staff": True,
                "is_superuser": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="regularonly")
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_django_admin_cannot_create_or_promote_users(self):
        user_admin = admin.site._registry[User]

        self.assertFalse(user_admin.has_add_permission(None))
        self.assertIn("is_staff", user_admin.readonly_fields)
        self.assertIn("is_superuser", user_admin.readonly_fields)
