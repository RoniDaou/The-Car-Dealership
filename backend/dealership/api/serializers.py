"""API serializers for public inventory and protected dealership operations."""

from decimal import Decimal

from rest_framework import serializers

from ..models import (
    Comparison,
    Favorite,
    Inquiry,
    PurchaseRequest,
    RentalBooking,
    Review,
    TestDriveRequest,
    TradeInRequest,
    Transaction,
    Vehicle,
    VehicleComponent,
    VehicleFeature,
    VehicleImage,
)


class VehicleFilterSerializer(serializers.Serializer):
    make = serializers.CharField(required=False, max_length=80)
    body_style = serializers.CharField(required=False, max_length=50)
    fuel_type = serializers.CharField(required=False, max_length=50)
    transmission = serializers.CharField(required=False, max_length=50)
    condition = serializers.ChoiceField(choices=Vehicle.Condition.choices, required=False)
    status = serializers.ChoiceField(choices=Vehicle.Status.choices, required=False)
    featured = serializers.BooleanField(required=False)
    for_sale = serializers.BooleanField(required=False)
    rentable = serializers.BooleanField(required=False)
    min_price = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0, required=False)
    max_price = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0, required=False)
    min_year = serializers.IntegerField(min_value=1886, required=False)
    max_mileage = serializers.IntegerField(min_value=0, required=False)
    slugs = serializers.CharField(required=False, max_length=4096, write_only=True)

    def validate_slugs(self, value):
        """Parse a bounded comma-separated shortlist without arbitrary lookup syntax."""
        values = [item.strip() for item in value.split(",") if item.strip()]
        if not values:
            raise serializers.ValidationError("Provide at least one vehicle slug.")
        if len(values) > 100:
            raise serializers.ValidationError("No more than 100 vehicle slugs may be requested at once.")

        slug_field = serializers.SlugField(max_length=255)
        return [slug_field.run_validation(item) for item in values]

    def validate(self, attrs):
        if (
            attrs.get("min_price") is not None
            and attrs.get("max_price") is not None
            and attrs["min_price"] > attrs["max_price"]
        ):
            raise serializers.ValidationError("Minimum price cannot be greater than maximum price.")
        return attrs


class VehicleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleImage
        fields = ["id", "url", "alt_text", "sort_order"]


class VehicleFeatureSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleFeature
        fields = ["id", "category", "name", "description"]


class VehicleComponentSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleComponent
        fields = ["id", "name", "summary", "icon", "x_position", "y_position"]


class PublicReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "customer_name", "country", "rating", "title", "body", "created_at"]


class VehicleListSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(read_only=True)
    primary_image = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = [
            "id",
            "slug",
            "stock_number",
            "display_name",
            "make",
            "model",
            "trim",
            "year",
            "price",
            "daily_rental_price",
            "mileage",
            "status",
            "condition",
            "body_style",
            "fuel_type",
            "transmission",
            "horsepower",
            "hero_image_url",
            "primary_image",
            "badge",
            "featured",
            "is_for_sale",
            "is_rentable",
        ]

    def get_primary_image(self, obj) -> str:
        prefetched = list(obj.images.all())
        return prefetched[0].url if prefetched else obj.hero_image_url


class VehicleDetailSerializer(VehicleListSerializer):
    images = VehicleImageSerializer(many=True, read_only=True)
    features = VehicleFeatureSerializer(many=True, read_only=True)
    components = VehicleComponentSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()

    class Meta(VehicleListSerializer.Meta):
        fields = VehicleListSerializer.Meta.fields + [
            "drivetrain",
            "exterior_color",
            "interior_color",
            "engine",
            "torque_nm",
            "acceleration_0_100",
            "top_speed_kmh",
            "seats",
            "doors",
            "description",
            "images",
            "features",
            "components",
            "reviews",
            "created_at",
            "updated_at",
        ]

    def get_reviews(self, obj) -> list[dict]:
        approved = getattr(obj, "approved_public_reviews", [])[:8]
        return PublicReviewSerializer(approved, many=True).data


class VehicleWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = "__all__"
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        is_rentable = attrs.get("is_rentable", getattr(self.instance, "is_rentable", False))
        rental_price = attrs.get("daily_rental_price", getattr(self.instance, "daily_rental_price", None))
        if is_rentable and rental_price is None:
            raise serializers.ValidationError(
                {"daily_rental_price": "A rental price is required for rentable vehicles."}
            )
        return attrs


class FavoriteSerializer(serializers.ModelSerializer):
    vehicle = VehicleListSerializer(read_only=True)
    vehicle_id = serializers.PrimaryKeyRelatedField(
        queryset=Vehicle.objects.all(),
        source="vehicle",
        write_only=True,
    )

    class Meta:
        model = Favorite
        fields = ["id", "vehicle", "vehicle_id", "created_at"]

    def validate(self, attrs):
        request = self.context["request"]
        vehicle = attrs["vehicle"]

        if Favorite.objects.filter(
            user=request.user,
            vehicle=vehicle,
        ).exists():
            raise serializers.ValidationError(
                {"vehicle_id": "This vehicle is already in your favorites."}
            )

        return attrs


class ComparisonSerializer(serializers.ModelSerializer):
    vehicle = VehicleListSerializer(read_only=True)
    vehicle_id = serializers.PrimaryKeyRelatedField(
        queryset=Vehicle.objects.all(),
        source="vehicle",
        write_only=True,
    )

    class Meta:
        model = Comparison
        fields = ["id", "vehicle", "vehicle_id", "created_at"]

    def validate(self, attrs):
        request = self.context["request"]
        vehicle = attrs["vehicle"]

        if Comparison.objects.filter(
            user=request.user,
            vehicle=vehicle,
        ).exists():
            raise serializers.ValidationError(
                {"vehicle_id": "This vehicle is already in your comparison."}
            )

        if Comparison.objects.filter(user=request.user).count() >= 3:
            raise serializers.ValidationError(
                {"vehicle_id": "You can compare up to three vehicles."}
            )

        return attrs


class InquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Inquiry
        exclude = ["updated_at"]
        read_only_fields = ["customer", "status", "created_at"]


class AuthenticatedContactSerializer(serializers.ModelSerializer):
    """Contact fields are populated from the signed-in customer by the view."""

    customer_name = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False)

    class Meta:
        abstract = True


class TestDriveRequestSerializer(AuthenticatedContactSerializer):
    class Meta:
        model = TestDriveRequest
        exclude = ["updated_at"]
        read_only_fields = ["customer", "status", "created_at"]

    def validate(self, attrs):
        vehicle = attrs.get("vehicle", getattr(self.instance, "vehicle", None))
        if vehicle is None:
            raise serializers.ValidationError({"vehicle": "Select a vehicle before requesting a test drive."})
        if vehicle.status != Vehicle.Status.AVAILABLE:
            raise serializers.ValidationError(
                {"vehicle": "This vehicle is not currently available for a test drive."}
            )
        return attrs


class PurchaseRequestSerializer(AuthenticatedContactSerializer):
    estimated_monthly_payment = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = PurchaseRequest
        exclude = ["updated_at"]
        read_only_fields = ["customer", "status", "created_at", "estimated_monthly_payment"]

    def validate(self, attrs):
        vehicle = attrs.get("vehicle", getattr(self.instance, "vehicle", None))
        if vehicle is None:
            raise serializers.ValidationError({"vehicle": "Select a vehicle before submitting a buy request."})
        if not vehicle.is_for_sale or vehicle.status != Vehicle.Status.AVAILABLE:
            raise serializers.ValidationError({"vehicle": "This vehicle is not currently available to buy."})

        payment_method = attrs.get(
            "payment_method",
            getattr(self.instance, "payment_method", PurchaseRequest.PaymentMethod.CASH),
        )
        if payment_method == PurchaseRequest.PaymentMethod.FINANCE:
            required = {
                "down_payment": "Enter the planned down payment.",
                "term_months": "Choose a payment-plan term.",
                "employment_status": "Enter your employment status.",
            }
            errors = {
                field: message
                for field, message in required.items()
                if attrs.get(field, getattr(self.instance, field, None)) in (None, "")
            }
            if errors:
                raise serializers.ValidationError(errors)

            down_payment = attrs.get("down_payment", getattr(self.instance, "down_payment", Decimal("0")))
            if down_payment > vehicle.price:
                raise serializers.ValidationError(
                    {"down_payment": "Down payment cannot exceed the selected vehicle price."}
                )
            attrs.setdefault("annual_interest_rate", Decimal("6.50"))
        else:
            attrs["down_payment"] = None
            attrs["term_months"] = None
            attrs["annual_interest_rate"] = None
            attrs["employment_status"] = ""
            attrs["estimated_monthly_payment"] = None
        return attrs

    @staticmethod
    def _estimated_payment(validated_data):
        if validated_data["payment_method"] != PurchaseRequest.PaymentMethod.FINANCE:
            return None
        vehicle = validated_data["vehicle"]
        principal = vehicle.price - validated_data["down_payment"]
        term = validated_data["term_months"]
        monthly_rate = validated_data.get("annual_interest_rate", Decimal("6.50")) / Decimal("1200")
        if monthly_rate == 0:
            payment = principal / term
        else:
            factor = (Decimal("1") + monthly_rate) ** term
            payment = principal * (monthly_rate * factor) / (factor - Decimal("1"))
        return payment.quantize(Decimal("0.01"))

    def create(self, validated_data):
        validated_data["estimated_monthly_payment"] = self._estimated_payment(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        combined = {
            field: validated_data.get(field, getattr(instance, field))
            for field in [
                "vehicle",
                "payment_method",
                "down_payment",
                "term_months",
                "annual_interest_rate",
            ]
        }
        validated_data["estimated_monthly_payment"] = self._estimated_payment(combined)
        return super().update(instance, validated_data)


class TradeInRequestSerializer(AuthenticatedContactSerializer):
    class Meta:
        model = TradeInRequest
        exclude = ["updated_at"]
        read_only_fields = ["customer", "status", "created_at", "expected_value"]

    def validate(self, attrs):
        desired_vehicle = attrs.get("desired_vehicle", getattr(self.instance, "desired_vehicle", None))
        if desired_vehicle is None:
            raise serializers.ValidationError(
                {"desired_vehicle": "Select the vehicle you want before submitting a trade-in."}
            )
        if not desired_vehicle.is_for_sale or desired_vehicle.status != Vehicle.Status.AVAILABLE:
            raise serializers.ValidationError(
                {"desired_vehicle": "The selected vehicle is not currently available to buy."}
            )
        return attrs


class RentalBookingSerializer(AuthenticatedContactSerializer):
    class Meta:
        model = RentalBooking
        exclude = ["updated_at"]
        read_only_fields = ["customer", "status", "created_at", "estimated_total"]

    def validate(self, attrs):
        pickup_date = attrs.get("pickup_date", getattr(self.instance, "pickup_date", None))
        return_date = attrs.get("return_date", getattr(self.instance, "return_date", None))
        if pickup_date and return_date and return_date <= pickup_date:
            raise serializers.ValidationError({"return_date": "Return date must be after pickup date."})
        vehicle = attrs.get("vehicle", getattr(self.instance, "vehicle", None))
        if vehicle is None:
            raise serializers.ValidationError({"vehicle": "Select a vehicle before requesting a rental."})
        if not vehicle.is_rentable or vehicle.status != Vehicle.Status.AVAILABLE:
            raise serializers.ValidationError(
                {"vehicle": "This vehicle is not currently available for rental."}
            )
        return attrs

    def create(self, validated_data):
        vehicle = validated_data["vehicle"]
        if vehicle.daily_rental_price:
            days = (validated_data["return_date"] - validated_data["pickup_date"]).days
            validated_data["estimated_total"] = vehicle.daily_rental_price * Decimal(days)
        return super().create(validated_data)


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        exclude = ["updated_at"]
        read_only_fields = ["customer", "approved", "created_at"]


class TransactionSerializer(serializers.ModelSerializer):
    vehicle_name = serializers.CharField(source="vehicle.display_name", read_only=True)

    class Meta:
        model = Transaction
        fields = "__all__"