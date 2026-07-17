"""Regression tests for public browsing and authenticated vehicle actions."""

from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from ..models import PurchaseRequest, RentalBooking, Review, TestDriveRequest, TradeInRequest, Vehicle

User = get_user_model()


class VehicleActionTests(APITestCase):
    def setUp(self):
        self.vehicle = Vehicle.objects.create(
            stock_number="ACTION-001",
            make="Daou",
            model="Voyager",
            year=date.today().year,
            price=Decimal("150000.00"),
            daily_rental_price=Decimal("750.00"),
            mileage=10,
            status=Vehicle.Status.AVAILABLE,
            condition=Vehicle.Condition.NEW,
            body_style="SUV",
            fuel_type="Petrol",
            transmission="Automatic",
            is_for_sale=True,
            is_rentable=True,
        )
        self.customer = User.objects.create_user(
            username="vehiclecustomer",
            email="vehiclecustomer@example.com",
            first_name="Alex",
            last_name="Morgan",
            password="SecurePass123!",
        )
        self.pickup = date.today() + timedelta(days=7)
        self.return_date = self.pickup + timedelta(days=3)

    def authenticate(self):
        self.client.force_authenticate(self.customer)

    def test_inventory_and_vehicle_details_are_public(self):
        listing = self.client.get("/api/vehicles/")
        detail = self.client.get(f"/api/vehicles/{self.vehicle.slug}/")

        self.assertEqual(listing.status_code, 200)
        self.assertEqual(detail.status_code, 200)

    def test_all_vehicle_actions_require_authentication(self):
        payloads = {
            "/api/test-drives/": {
                "vehicle": self.vehicle.id,
                "preferred_date": str(date.today() + timedelta(days=3)),
                "preferred_time": "11:00:00",
                "location": "Daou Motors showroom",
            },
            "/api/rentals/": {
                "vehicle": self.vehicle.id,
                "pickup_date": str(self.pickup),
                "return_date": str(self.return_date),
                "pickup_location": "Beirut",
                "dropoff_location": "Beirut",
            },
            "/api/buy/": {
                "vehicle": self.vehicle.id,
                "payment_method": "cash",
            },
            "/api/trade-ins/": {
                "desired_vehicle": self.vehicle.id,
                "make": "BMW",
                "model": "330i",
                "year": date.today().year - 4,
                "mileage": 50000,
            },
        }

        for endpoint, payload in payloads.items():
            with self.subTest(endpoint=endpoint):
                response = self.client.post(endpoint, payload, format="json")
                self.assertEqual(response.status_code, 401)

    def test_test_drive_is_tied_to_selected_vehicle_and_signed_in_user(self):
        self.authenticate()
        response = self.client.post(
            "/api/test-drives/",
            {
                "vehicle": self.vehicle.id,
                "customer_name": "Spoofed Name",
                "email": "spoofed@example.com",
                "preferred_date": str(date.today() + timedelta(days=3)),
                "preferred_time": "11:00:00",
                "location": "Daou Motors showroom",
                "notes": "Morning preferred",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.data), {"id", "message"})
        request = TestDriveRequest.objects.get(pk=response.data["id"])
        self.assertEqual(request.customer, self.customer)
        self.assertEqual(request.customer_name, "Alex Morgan")
        self.assertEqual(request.email, self.customer.email)
        self.assertEqual(request.vehicle, self.vehicle)

    def test_invalid_rental_date_range_is_rejected(self):
        self.authenticate()
        response = self.client.post(
            "/api/rentals/",
            {
                "vehicle": self.vehicle.id,
                "pickup_date": str(self.return_date),
                "return_date": str(self.pickup),
                "pickup_location": "Dubai",
                "dropoff_location": "Dubai",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_rental_total_is_calculated_server_side(self):
        self.authenticate()
        response = self.client.post(
            "/api/rentals/",
            {
                "vehicle": self.vehicle.id,
                "pickup_date": str(self.pickup),
                "return_date": str(self.return_date),
                "pickup_location": "Dubai",
                "dropoff_location": "Dubai",
                "estimated_total": "1.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        booking = RentalBooking.objects.get(pk=response.data["id"])
        self.assertEqual(booking.estimated_total, Decimal("2250.00"))

    def test_unavailable_vehicle_cannot_be_rented(self):
        self.authenticate()
        self.vehicle.status = Vehicle.Status.RESERVED
        self.vehicle.save(update_fields=["status"])

        response = self.client.post(
            "/api/rentals/",
            {
                "vehicle": self.vehicle.id,
                "pickup_date": str(self.pickup),
                "return_date": str(self.return_date),
                "pickup_location": "Dubai",
                "dropoff_location": "Dubai",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("vehicle", response.data)

    def test_buy_payment_is_calculated_from_selected_vehicle_price(self):
        self.authenticate()
        response = self.client.post(
            "/api/buy/",
            {
                "vehicle": self.vehicle.id,
                "payment_method": "finance",
                "down_payment": "30000.00",
                "term_months": 60,
                "annual_interest_rate": "0.00",
                "employment_status": "Employed",
                "estimated_monthly_payment": "1.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        request = PurchaseRequest.objects.get(pk=response.data["id"])
        self.assertEqual(request.estimated_monthly_payment, Decimal("2000.00"))
        self.assertEqual(request.vehicle, self.vehicle)

    def test_trade_in_requires_the_desired_vehicle(self):
        self.authenticate()
        response = self.client.post(
            "/api/trade-ins/",
            {
                "make": "BMW",
                "model": "330i",
                "year": date.today().year - 4,
                "mileage": 50000,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("desired_vehicle", response.data)
        self.assertFalse(TradeInRequest.objects.exists())

    def test_removed_generic_routes_are_not_available(self):
        for endpoint in ("/api/appointments/", "/api/financing/", "/api/maintenance/"):
            with self.subTest(endpoint=endpoint):
                self.assertEqual(self.client.get(endpoint).status_code, 404)

    def test_operational_records_are_not_publicly_listable(self):
        response = self.client.get("/api/test-drives/")
        self.assertEqual(response.status_code, 401)

    def test_public_reviews_hide_contact_details_and_unapproved_content(self):
        Review.objects.create(
            vehicle=self.vehicle,
            customer_name="Approved Customer",
            email="private@example.com",
            phone="+961 1 000 000",
            country="Lebanon",
            rating=5,
            title="Excellent",
            body="A strong ownership experience.",
            approved=True,
        )
        Review.objects.create(
            vehicle=self.vehicle,
            customer_name="Pending Customer",
            email="pending@example.com",
            rating=3,
            title="Pending",
            body="Not moderated yet.",
            approved=False,
        )

        response = self.client.get("/api/reviews/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        review = response.data["results"][0]
        self.assertNotIn("email", review)
        self.assertNotIn("phone", review)
        self.assertEqual(review["customer_name"], "Approved Customer")
