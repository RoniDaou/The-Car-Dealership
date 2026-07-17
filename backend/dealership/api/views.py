"""REST API views for public inventory and protected dealership operations."""

from django.core.cache import cache
from django.db import connection
from django.db.models import Avg, Count, Prefetch, Q
from django.utils import timezone
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import filters, permissions, serializers, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from ..models import (
    Favorite,
    Inquiry,
    PurchaseRequest,
    RentalBooking,
    Review,
    TestDriveRequest,
    TradeInRequest,
    Transaction,
    Vehicle,
    Comparison,
)
from .permissions import (
    AuthenticatedCreateStaffManage,
    PublicCreateStaffManage,
    PublicReadCreateStaffManage,
    StaffWritePublicRead,
)
from .serializers import (
    ComparisonSerializer,
    FavoriteSerializer,
    InquirySerializer,
    PublicReviewSerializer,
    PurchaseRequestSerializer,
    RentalBookingSerializer,
    ReviewSerializer,
    TestDriveRequestSerializer,
    TradeInRequestSerializer,
    TransactionSerializer,
    VehicleDetailSerializer,
    VehicleFilterSerializer,
    VehicleListSerializer,
    VehicleWriteSerializer,
)


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    permission_classes = [StaffWritePublicRead]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["make", "model", "trim", "stock_number", "body_style", "engine", "description"]
    ordering_fields = ["featured", "price", "year", "mileage", "horsepower", "created_at"]
    ordering = ["-featured", "-year", "price"]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.action == "retrieve":
            return VehicleDetailSerializer
        if self.action in {"create", "update", "partial_update"}:
            return VehicleWriteSerializer
        return VehicleListSerializer

    def get_queryset(self):
        # Keep list queries lean; load detailed relations only for a single vehicle page.
        queryset = super().get_queryset().prefetch_related("images")
        if self.action == "retrieve":
            queryset = queryset.prefetch_related(
                "features",
                "components",
                Prefetch(
                    "reviews",
                    queryset=Review.objects.filter(approved=True).order_by("-created_at"),
                    to_attr="approved_public_reviews",
                ),
            )

        if len(self.request.query_params.get("search", "")) > 200:
            raise serializers.ValidationError({"search": "Search terms cannot exceed 200 characters."})

        filter_serializer = VehicleFilterSerializer(data=self.request.query_params.dict())
        filter_serializer.is_valid(raise_exception=True)
        values = filter_serializer.validated_data

        exact_filters = {
            "make": "make__iexact",
            "body_style": "body_style__iexact",
            "fuel_type": "fuel_type__iexact",
            "transmission": "transmission__iexact",
            "condition": "condition",
            "status": "status",
        }
        for parameter, lookup in exact_filters.items():
            if parameter in values:
                queryset = queryset.filter(**{lookup: values[parameter]})

        boolean_filters = {"featured": "featured", "for_sale": "is_for_sale", "rentable": "is_rentable"}
        for parameter, field in boolean_filters.items():
            if parameter in values:
                queryset = queryset.filter(**{field: values[parameter]})

        range_filters = {
            "min_price": "price__gte",
            "max_price": "price__lte",
            "min_year": "year__gte",
            "max_mileage": "mileage__lte",
        }
        for parameter, lookup in range_filters.items():
            if parameter in values:
                queryset = queryset.filter(**{lookup: values[parameter]})
        if "slugs" in values:
            queryset = queryset.filter(slug__in=values["slugs"])
        return queryset.distinct()

    @action(detail=False, methods=["get"])
    def options(self, request):
        queryset = Vehicle.objects.all()

        def distinct_values(field):
            return list(
                queryset.exclude(**{field: ""})
                .order_by(field)
                .values_list(field, flat=True)
                .distinct()
            )

        return Response(
            {
                "makes": distinct_values("make"),
                "body_styles": distinct_values("body_style"),
                "fuel_types": distinct_values("fuel_type"),
                "transmissions": distinct_values("transmission"),
            }
        )


class PublicCreateStaffViewSet(viewsets.ModelViewSet):
    """Public contact/review forms with staff-only queue access."""

    permission_classes = [PublicCreateStaffManage]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "public_forms"

    @extend_schema(
        responses={
            201: inline_serializer(
                name="PublicSubmissionResponse",
                fields={"id": serializers.IntegerField(), "message": serializers.CharField()},
            )
        }
    )
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        customer = request.user if request.user.is_authenticated else None
        instance = serializer.save(customer=customer)
        return Response(
            {"id": instance.pk, "message": "Your request was received."},
            status=status.HTTP_201_CREATED,
        )


class AuthenticatedVehicleActionViewSet(viewsets.ModelViewSet):
    """Create vehicle-specific actions only for signed-in customers."""

    permission_classes = [AuthenticatedCreateStaffManage]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "vehicle_actions"
    success_message = "Your vehicle request was received."

    @extend_schema(
        responses={
            201: inline_serializer(
                name="VehicleActionSubmissionResponse",
                fields={"id": serializers.IntegerField(), "message": serializers.CharField()},
            )
        }
    )
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        customer_name = request.user.get_full_name().strip() or request.user.username
        instance = serializer.save(
            customer=request.user,
            customer_name=customer_name,
            email=request.user.email,
        )
        return Response(
            {"id": instance.pk, "message": self.success_message},
            status=status.HTTP_201_CREATED,
        )


class InquiryViewSet(PublicCreateStaffViewSet):
    queryset = Inquiry.objects.select_related("vehicle").all().order_by("-created_at")
    serializer_class = InquirySerializer


class TestDriveRequestViewSet(AuthenticatedVehicleActionViewSet):
    queryset = TestDriveRequest.objects.select_related("vehicle", "customer").all().order_by("-created_at")
    serializer_class = TestDriveRequestSerializer
    success_message = "Your test-drive request was received."


class PurchaseRequestViewSet(AuthenticatedVehicleActionViewSet):
    queryset = PurchaseRequest.objects.select_related("vehicle", "customer").all().order_by("-created_at")
    serializer_class = PurchaseRequestSerializer
    success_message = "Your buy request was received."


class TradeInRequestViewSet(AuthenticatedVehicleActionViewSet):
    queryset = TradeInRequest.objects.select_related("desired_vehicle", "customer").all().order_by("-created_at")
    serializer_class = TradeInRequestSerializer
    success_message = "Your trade-in request was received."


class RentalBookingViewSet(AuthenticatedVehicleActionViewSet):
    queryset = RentalBooking.objects.select_related("vehicle", "customer").all().order_by("-created_at")
    serializer_class = RentalBookingSerializer
    success_message = "Your rental request was received."


class ReviewViewSet(PublicCreateStaffViewSet):
    permission_classes = [PublicReadCreateStaffManage]

    def get_serializer_class(self):
        if self.action in {"list", "retrieve"} and not self.request.user.is_staff:
            return PublicReviewSerializer
        return ReviewSerializer

    def get_queryset(self):
        queryset = Review.objects.select_related("vehicle").all().order_by("-created_at")
        if not self.request.user.is_staff:
            queryset = queryset.filter(approved=True)
        vehicle_slug = self.request.query_params.get("vehicle")
        if vehicle_slug:
            queryset = queryset.filter(vehicle__slug=vehicle_slug)
        return queryset


class FavoriteViewSet(viewsets.ModelViewSet):
    queryset = Favorite.objects.select_related("vehicle")
    serializer_class = FavoriteSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return self.queryset.none()
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class ComparisonViewSet(viewsets.ModelViewSet):
    queryset = Comparison.objects.select_related("vehicle")
    serializer_class = ComparisonSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return self.queryset.none()

        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
        
class TransactionViewSet(viewsets.ModelViewSet):
    queryset = Transaction.objects.select_related("vehicle", "customer").all().order_by("-created_at")
    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAdminUser]


@extend_schema(
    responses=inline_serializer(
        name="HealthResponse",
        fields={
            "status": serializers.CharField(),
            "service": serializers.CharField(),
            "database": serializers.CharField(),
            "cache": serializers.CharField(),
            "time": serializers.DateTimeField(),
        },
    )
)
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def health(request):
    database_status = "ok"
    cache_status = "ok"
    response_status = status.HTTP_200_OK
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:  # Database details are logged by Django; do not expose them publicly.
        database_status = "unavailable"
        response_status = status.HTTP_503_SERVICE_UNAVAILABLE

    try:
        cache.set("health-check", "ok", timeout=10)
        if cache.get("health-check") != "ok":
            raise RuntimeError("Cache write/read check failed")
    except Exception:  # Cache details remain internal; the endpoint exposes only availability.
        cache_status = "unavailable"
        response_status = status.HTTP_503_SERVICE_UNAVAILABLE

    return Response(
        {
            "status": "ok" if response_status == status.HTTP_200_OK else "degraded",
            "service": "Daou Motors API",
            "database": database_status,
            "cache": cache_status,
            "time": timezone.now(),
        },
        status=response_status,
    )


@extend_schema(
    responses=inline_serializer(
        name="PublicStatsResponse",
        fields={
            "total": serializers.IntegerField(),
            "available": serializers.IntegerField(),
            "average_price": serializers.DecimalField(max_digits=12, decimal_places=2, allow_null=True),
            "makes": serializers.IntegerField(),
            "approved_reviews": serializers.IntegerField(),
            "services": serializers.IntegerField(),
        },
    )
)
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_stats(request):
    vehicle_stats = Vehicle.objects.aggregate(
        total=Count("id"),
        available=Count("id", filter=Q(status=Vehicle.Status.AVAILABLE)),
        average_price=Avg("price"),
    )
    return Response(
        {
            **vehicle_stats,
            "makes": Vehicle.objects.values("make").distinct().count(),
            "approved_reviews": Review.objects.filter(approved=True).count(),
            "services": 4,
        }
    )
