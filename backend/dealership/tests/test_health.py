"""Regression tests for this API area."""


from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

User = get_user_model()


class HealthCheckTests(APITestCase):
    def test_health_endpoint_checks_database(self):
        response = self.client.get("/api/health/", HTTP_X_REQUEST_ID="support-case-123")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "ok")
        self.assertEqual(response.data["database"], "ok")
        self.assertEqual(response.data["cache"], "ok")
        self.assertEqual(response["X-Request-ID"], "support-case-123")

        generated = self.client.get("/api/health/", HTTP_X_REQUEST_ID="bad\nvalue")
        self.assertRegex(generated["X-Request-ID"], r"^[0-9a-f]{32}$")
