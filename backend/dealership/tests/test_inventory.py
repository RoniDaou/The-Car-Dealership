"""Regression tests for this API area."""

from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from ..models import Review, Vehicle

User = get_user_model()


class VehicleApiTests(APITestCase):
    def setUp(self):
        self.vehicle = Vehicle.objects.create(
            stock_number="TEST-001",
            make="Daou",
            model="Velocity",
            trim="S",
            year=date.today().year,
            price=120000,
            daily_rental_price=Decimal("500.00"),
            mileage=50,
            status=Vehicle.Status.AVAILABLE,
            condition=Vehicle.Condition.NEW,
            body_style="Coupe",
            fuel_type="Petrol",
            transmission="Automatic",
            vin="PRIVATE-VIN-001",
            featured=True,
            is_for_sale=True,
            is_rentable=True,
        )

    def test_inventory_search_does_not_apply_missing_boolean_filters(self):
        response = self.client.get("/api/vehicles/?search=Velocity")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    def test_inventory_supports_explicit_boolean_filters(self):
        Vehicle.objects.create(
            stock_number="TEST-002",
            make="Daou",
            model="Archive",
            year=date.today().year,
            price=90000,
            mileage=100,
            status=Vehicle.Status.SOLD,
            condition=Vehicle.Condition.USED,
            body_style="Sedan",
            fuel_type="Petrol",
            transmission="Automatic",
            is_for_sale=False,
        )

        response = self.client.get("/api/vehicles/?for_sale=false")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["model"], "Archive")

    def test_invalid_price_range_returns_a_clear_bad_request(self):
        response = self.client.get("/api/vehicles/?min_price=200000&max_price=100000")

        self.assertEqual(response.status_code, 400)
        self.assertIn("non_field_errors", response.data)

    def test_inventory_paginates_complete_server_side_results(self):
        for index in range(13):
            Vehicle.objects.create(
                stock_number=f"PAGE-{index:03d}",
                make="Daou",
                model=f"Model {index}",
                year=date.today().year,
                price=50000 + index,
                body_style="Sedan",
                fuel_type="Electric",
                transmission="Automatic",
            )

        response = self.client.get("/api/vehicles/?page=2&page_size=5&ordering=price")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 14)
        self.assertEqual(len(response.data["results"]), 5)
        self.assertIsNotNone(response.data["next"])
        self.assertIsNotNone(response.data["previous"])

    def test_inventory_can_fetch_only_a_saved_slug_shortlist(self):
        second = Vehicle.objects.create(
            stock_number="SHORTLIST-002",
            make="Daou",
            model="Shortlist",
            year=date.today().year,
            price=95000,
            body_style="SUV",
            fuel_type="Electric",
            transmission="Automatic",
        )
        Vehicle.objects.create(
            stock_number="SHORTLIST-003",
            make="Daou",
            model="Excluded",
            year=date.today().year,
            price=85000,
            body_style="Sedan",
            fuel_type="Electric",
            transmission="Automatic",
        )

        response = self.client.get(f"/api/vehicles/?slugs={self.vehicle.slug},{second.slug}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(
            {vehicle["slug"] for vehicle in response.data["results"]},
            {self.vehicle.slug, second.slug},
        )

    def test_vehicle_detail_includes_only_approved_reviews(self):
        Review.objects.create(
            vehicle=self.vehicle,
            customer_name="Approved",
            email="approved@example.com",
            rating=5,
            title="Approved review",
            body="Visible to customers.",
            approved=True,
        )
        Review.objects.create(
            vehicle=self.vehicle,
            customer_name="Pending",
            email="pending@example.com",
            rating=2,
            title="Pending review",
            body="Must remain private.",
            approved=False,
        )

        response = self.client.get(f"/api/vehicles/{self.vehicle.slug}/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["reviews"]), 1)
        self.assertEqual(response.data["reviews"][0]["title"], "Approved review")
        self.assertNotIn("email", response.data["reviews"][0])

    def test_public_vehicle_detail_does_not_expose_vin(self):
        response = self.client.get(f"/api/vehicles/{self.vehicle.slug}/")

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("vin", response.data)

    def test_anonymous_user_cannot_change_inventory(self):
        response = self.client.patch(
            f"/api/vehicles/{self.vehicle.slug}/",
            {"price": "1.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.price, Decimal("120000.00"))


    def test_blank_vins_are_normalized_to_null(self):
        first = Vehicle.objects.create(
            stock_number="blank-vin-1",
            make="Daou",
            model="One",
            year=date.today().year,
            price=50000,
            body_style="Sedan",
            fuel_type="Electric",
            transmission="Automatic",
            vin="",
        )
        second = Vehicle.objects.create(
            stock_number="blank-vin-2",
            make="Daou",
            model="Two",
            year=date.today().year,
            price=60000,
            body_style="SUV",
            fuel_type="Electric",
            transmission="Automatic",
            vin="",
        )

        self.assertIsNone(first.vin)
        self.assertIsNone(second.vin)
        self.assertEqual(first.stock_number, "BLANK-VIN-1")
