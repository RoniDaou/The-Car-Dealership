"""Route registration for public inventory and protected dealership actions."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    FavoriteViewSet,
    InquiryViewSet,
    PurchaseRequestViewSet,
    RentalBookingViewSet,
    ReviewViewSet,
    TestDriveRequestViewSet,
    TradeInRequestViewSet,
    TransactionViewSet,
    VehicleViewSet,
    health,
    public_stats,
    ComparisonViewSet,
)

router = DefaultRouter()
router.register("vehicles", VehicleViewSet, basename="vehicle")
router.register("favorites", FavoriteViewSet, basename="favorite")
router.register("comparisons", ComparisonViewSet, basename="comparison")
router.register("inquiries", InquiryViewSet, basename="inquiry")
router.register("test-drives", TestDriveRequestViewSet, basename="test-drive")
router.register("rentals", RentalBookingViewSet, basename="rental")
router.register("buy", PurchaseRequestViewSet, basename="buy")
router.register("trade-ins", TradeInRequestViewSet, basename="trade-in")
router.register("reviews", ReviewViewSet, basename="review")
router.register("transactions", TransactionViewSet, basename="transaction")

urlpatterns = [
    path("health/", health, name="health"),
    path("stats/", public_stats, name="public-stats"),
    path("", include(router.urls)),
]
