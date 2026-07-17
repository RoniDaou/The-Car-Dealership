"""Business data model for the Daou Motors dealership platform.

The application keeps public inventory separate from authenticated, vehicle-
specific customer actions: test drives, rentals, purchases, and trade-ins.
"""

from decimal import Decimal

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone
from django.utils.text import slugify


def validate_not_past(value):
    """Reject customer booking dates that have already passed."""
    if value < timezone.localdate():
        raise ValidationError("Date cannot be in the past.")


def validate_vehicle_year(value):
    """Keep vehicle years inside a realistic range."""
    if value < 1886 or value > timezone.localdate().year + 1:
        raise ValidationError("Enter a valid vehicle year.")


class CustomerUser(AbstractUser):
    """Application user with a required, database-unique normalized email."""

    email = models.EmailField(unique=True)
    email_verified_at = models.DateTimeField(null=True, blank=True, editable=False)
    REQUIRED_FIELDS = ["email"]

    @property
    def email_verified(self) -> bool:
        return self.email_verified_at is not None

    def save(self, *args, **kwargs):
        self.email = (self.email or "").strip().lower()
        super().save(*args, **kwargs)

    class Meta(AbstractUser.Meta):
        constraints = [
            models.CheckConstraint(condition=~models.Q(email=""), name="customer_email_not_blank"),
            models.UniqueConstraint(Lower("email"), name="unique_customer_email_case_insensitive"),
        ]


class LeadStatus(models.TextChoices):
    NEW = "new", "New"
    CONTACTED = "contacted", "Contacted"
    QUALIFIED = "qualified", "Qualified"
    CLOSED = "closed", "Closed"
    CANCELLED = "cancelled", "Cancelled"


class BookingStatus(models.TextChoices):
    REQUESTED = "requested", "Requested"
    CONFIRMED = "confirmed", "Confirmed"
    COMPLETED = "completed", "Completed"
    CANCELLED = "cancelled", "Cancelled"


class TimeStampedModel(models.Model):
    """Adds creation and update timestamps to operational records."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Vehicle(TimeStampedModel):
    """Represents a vehicle that can be sold, rented, or showcased."""

    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        RESERVED = "reserved", "Reserved"
        SOLD = "sold", "Sold"
        RENTED = "rented", "Rented"
        UNAVAILABLE = "unavailable", "Unavailable"

    class Condition(models.TextChoices):
        NEW = "new", "New"
        CERTIFIED = "certified", "Certified pre-owned"
        USED = "used", "Used"

    stock_number = models.CharField(max_length=30, unique=True)
    slug = models.SlugField(max_length=180, unique=True, blank=True)
    make = models.CharField(max_length=80, db_index=True)
    model = models.CharField(max_length=80, db_index=True)
    trim = models.CharField(max_length=100, blank=True)
    year = models.PositiveIntegerField(db_index=True, validators=[validate_vehicle_year])
    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        db_index=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    daily_rental_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    mileage = models.PositiveIntegerField(default=0, db_index=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.AVAILABLE, db_index=True)
    condition = models.CharField(max_length=20, choices=Condition.choices, default=Condition.NEW, db_index=True)
    body_style = models.CharField(max_length=50, db_index=True)
    fuel_type = models.CharField(max_length=50, db_index=True)
    transmission = models.CharField(max_length=50, db_index=True)
    drivetrain = models.CharField(max_length=50, blank=True)
    exterior_color = models.CharField(max_length=60, blank=True)
    interior_color = models.CharField(max_length=60, blank=True)
    engine = models.CharField(max_length=120, blank=True)
    horsepower = models.PositiveIntegerField(null=True, blank=True)
    torque_nm = models.PositiveIntegerField(null=True, blank=True)
    acceleration_0_100 = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    top_speed_kmh = models.PositiveIntegerField(null=True, blank=True)
    seats = models.PositiveSmallIntegerField(default=5)
    doors = models.PositiveSmallIntegerField(default=4)
    vin = models.CharField(max_length=40, unique=True, null=True, blank=True)
    description = models.TextField(blank=True)
    hero_image_url = models.URLField(max_length=800, blank=True)
    badge = models.CharField(max_length=40, blank=True)
    featured = models.BooleanField(default=False, db_index=True)
    is_for_sale = models.BooleanField(default=True)
    is_rentable = models.BooleanField(default=False)

    class Meta:
        ordering = ["-featured", "-year", "price"]
        indexes = [
            models.Index(fields=["make", "model"]),
            models.Index(fields=["status", "is_for_sale", "is_rentable"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(is_rentable=False) | models.Q(daily_rental_price__isnull=False),
                name="rentable_vehicle_requires_daily_price",
            )
        ]

    def save(self, *args, **kwargs):
        self.stock_number = self.stock_number.strip().upper()
        self.vin = self.vin.strip().upper() if self.vin else None
        if not self.slug:
            base = slugify(f"{self.year}-{self.make}-{self.model}-{self.trim}-{self.stock_number}")
            self.slug = base[:175]
        super().save(*args, **kwargs)

    @property
    def display_name(self):
        return " ".join(part for part in [str(self.year), self.make, self.model, self.trim] if part)

    def __str__(self):
        return f"{self.display_name} ({self.stock_number})"


class VehicleImage(models.Model):
    """Stores ordered image URLs and accessible descriptions for a vehicle."""

    vehicle = models.ForeignKey(Vehicle, related_name="images", on_delete=models.CASCADE)
    url = models.URLField(max_length=800)
    alt_text = models.CharField(max_length=220)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.vehicle.display_name} image {self.sort_order}"


class VehicleFeature(models.Model):
    """Groups noteworthy equipment into readable categories."""

    vehicle = models.ForeignKey(Vehicle, related_name="features", on_delete=models.CASCADE)
    category = models.CharField(max_length=80)
    name = models.CharField(max_length=140)
    description = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.vehicle.display_name}: {self.name}"


class VehicleComponent(models.Model):
    """Defines interactive hotspot content used by the frontend showcase."""

    vehicle = models.ForeignKey(Vehicle, related_name="components", on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    summary = models.CharField(max_length=350)
    icon = models.CharField(max_length=30, default="sparkles")
    x_position = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    y_position = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )

    class Meta:
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(x_position__gte=0, x_position__lte=100),
                name="component_x_position_between_0_and_100",
            ),
            models.CheckConstraint(
                condition=models.Q(y_position__gte=0, y_position__lte=100),
                name="component_y_position_between_0_and_100",
            ),
        ]

    def __str__(self):
        return f"{self.vehicle.display_name}: {self.name}"


class Favorite(TimeStampedModel):
    """Connects an authenticated customer with a saved vehicle."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="vehicle_favorites", on_delete=models.CASCADE)
    vehicle = models.ForeignKey(Vehicle, related_name="favorited_by", on_delete=models.CASCADE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "vehicle"], name="unique_user_vehicle_favorite")
        ]

    def __str__(self):
        return f"{self.user} saved {self.vehicle}"


class Comparison(TimeStampedModel):
    """Connects an authenticated customer with a vehicle comparison."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="vehicle_comparisons",
        on_delete=models.CASCADE,
    )
    vehicle = models.ForeignKey(
        Vehicle,
        related_name="compared_by",
        on_delete=models.CASCADE,
    )

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "vehicle"],
                name="unique_user_vehicle_comparison",
            )
        ]

    def __str__(self):
        return f"{self.user} compares {self.vehicle}"


class ContactRecord(TimeStampedModel):
    """Shared contact details used by customer-submitted operational forms."""

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="%(app_label)s_%(class)s_requests",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    customer_name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    country = models.CharField(max_length=80, blank=True)

    class Meta:
        abstract = True


class Inquiry(ContactRecord):
    """General customer question tied to an optional vehicle."""

    vehicle = models.ForeignKey(Vehicle, related_name="inquiries", on_delete=models.SET_NULL, null=True, blank=True)
    subject = models.CharField(max_length=160)
    message = models.TextField()
    status = models.CharField(max_length=30, choices=LeadStatus.choices, default=LeadStatus.NEW)

    def __str__(self):
        return f"{self.subject} from {self.customer_name}"


class TestDriveRequest(ContactRecord):
    """Requests a test drive for one selected inventory vehicle."""

    vehicle = models.ForeignKey(
        Vehicle,
        related_name="test_drive_requests",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    preferred_date = models.DateField(validators=[validate_not_past])
    preferred_time = models.TimeField()
    location = models.CharField(max_length=180, default="Daou Motors showroom")
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=30, choices=BookingStatus.choices, default=BookingStatus.REQUESTED)

    def __str__(self):
        vehicle_name = self.vehicle.display_name if self.vehicle else "legacy vehicle"
        return f"Test drive for {vehicle_name} · {self.customer_name}"


class PurchaseRequest(ContactRecord):
    """Captures a buy request for one selected inventory vehicle."""

    class PaymentMethod(models.TextChoices):
        CASH = "cash", "Cash / bank transfer"
        FINANCE = "finance", "Monthly payment plan"

    vehicle = models.ForeignKey(
        Vehicle,
        related_name="purchase_requests",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.CASH)
    down_payment = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0"))],
    )
    term_months = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(12), MaxValueValidator(96)],
    )
    annual_interest_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0")), MaxValueValidator(Decimal("100"))],
    )
    estimated_monthly_payment = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    employment_status = models.CharField(max_length=80, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=30, choices=LeadStatus.choices, default=LeadStatus.NEW)

    def __str__(self):
        vehicle_name = self.vehicle.display_name if self.vehicle else "legacy vehicle"
        return f"Buy request for {vehicle_name} · {self.customer_name}"


class TradeInRequest(ContactRecord):
    """Values a customer's current car against one selected inventory vehicle."""

    desired_vehicle = models.ForeignKey(
        Vehicle,
        related_name="trade_in_requests",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    make = models.CharField(max_length=80)
    model = models.CharField(max_length=80)
    year = models.PositiveIntegerField(validators=[validate_vehicle_year])
    mileage = models.PositiveIntegerField()
    condition_notes = models.TextField(blank=True)
    expected_value = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=30, choices=LeadStatus.choices, default=LeadStatus.NEW)

    def __str__(self):
        return f"Trade-in: {self.year} {self.make} {self.model}"


class RentalBooking(ContactRecord):
    """Handles rental availability requests for one selected inventory vehicle."""

    vehicle = models.ForeignKey(Vehicle, related_name="rental_bookings", on_delete=models.PROTECT)
    pickup_date = models.DateField(validators=[validate_not_past])
    return_date = models.DateField(validators=[validate_not_past])
    pickup_location = models.CharField(max_length=180)
    dropoff_location = models.CharField(max_length=180)
    estimated_total = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=30, choices=BookingStatus.choices, default=BookingStatus.REQUESTED)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(return_date__gt=models.F("pickup_date")),
                name="rental_return_after_pickup",
            )
        ]

    def __str__(self):
        return f"Rental request for {self.vehicle.display_name}"


class Review(ContactRecord):
    """Stores moderated vehicle or dealership feedback."""

    vehicle = models.ForeignKey(Vehicle, related_name="reviews", on_delete=models.SET_NULL, null=True, blank=True)
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=140)
    body = models.TextField()
    approved = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1, rating__lte=5),
                name="review_rating_between_1_and_5",
            )
        ]

    def __str__(self):
        return f"{self.rating}/5 by {self.customer_name}"


class Transaction(TimeStampedModel):
    """Tracks financial and operational activity across the dealership."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"

    class Type(models.TextChoices):
        SALE = "sale", "Sale"
        RENTAL = "rental", "Rental"
        TRADE_IN = "trade_in", "Trade-in"
        OPERATIONS = "operations", "Operations"

    vehicle = models.ForeignKey(Vehicle, related_name="transactions", on_delete=models.PROTECT)
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="dealership_transactions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    transaction_type = models.CharField(max_length=30, choices=Type.choices)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
    )
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.PENDING)
    reference = models.CharField(max_length=50, unique=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.reference}: {self.get_transaction_type_display()}"