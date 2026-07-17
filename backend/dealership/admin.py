"""Django admin configuration for dealership staff operations."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (
    CustomerUser,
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
    Comparison,
)


class AuditFieldsMixin:
    """Keep system timestamps visible but protected from accidental edits."""

    readonly_fields = ("created_at", "updated_at")


@admin.register(CustomerUser)
class CustomerUserAdmin(UserAdmin):
    """Customer accounts are viewable here, but staff accounts are CLI-only."""

    list_display = (
        "username",
        "email",
        "email_verified",
        "first_name",
        "last_name",
        "is_staff",
        "is_active",
        "date_joined",
    )
    list_filter = ("is_staff", "is_active", "is_superuser", "date_joined")
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)
    readonly_fields = UserAdmin.readonly_fields + (
        "email_verified_at",
        "is_staff",
        "is_superuser",
        "groups",
        "user_permissions",
    )
    fieldsets = (
        (None, {"fields": ("username", "password")}),
        ("Customer details", {"fields": ("first_name", "last_name", "email", "email_verified_at")}),
        (
            "Access",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )

    def has_add_permission(self, request):
        # Admin/staff accounts must be created with `npm run admin:create` or
        # the backend `createsuperuser` command, never through a web form.
        return False


class VehicleImageInline(admin.TabularInline):
    model = VehicleImage
    extra = 0


class VehicleFeatureInline(admin.TabularInline):
    model = VehicleFeature
    extra = 0


class VehicleComponentInline(admin.TabularInline):
    model = VehicleComponent
    extra = 0


@admin.register(Vehicle)
class VehicleAdmin(AuditFieldsMixin, admin.ModelAdmin):
    list_display = (
        "stock_number",
        "display_name",
        "price",
        "status",
        "featured",
        "is_for_sale",
        "is_rentable",
        "updated_at",
    )
    list_filter = ("status", "condition", "make", "body_style", "featured", "is_for_sale", "is_rentable")
    search_fields = ("stock_number", "make", "model", "trim", "vin")
    prepopulated_fields = {"slug": ("year", "make", "model", "stock_number")}
    date_hierarchy = "created_at"
    list_select_related = True
    inlines = [VehicleImageInline, VehicleFeatureInline, VehicleComponentInline]


class ContactRequestAdmin(AuditFieldsMixin, admin.ModelAdmin):
    """Shared search and performance settings for customer request queues."""

    search_fields = ("customer_name", "email", "phone")
    list_select_related = ("customer",)
    date_hierarchy = "created_at"


@admin.register(TestDriveRequest)
class TestDriveRequestAdmin(ContactRequestAdmin):
    list_display = (
        "customer_name",
        "vehicle",
        "preferred_date",
        "preferred_time",
        "status",
    )
    list_filter = ("status", "preferred_date")
    list_select_related = ("customer", "vehicle")


@admin.register(Inquiry)
class InquiryAdmin(ContactRequestAdmin):
    list_display = ("subject", "customer_name", "vehicle", "status", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ContactRequestAdmin.search_fields + ("subject", "message")
    list_select_related = ("customer", "vehicle")


@admin.register(PurchaseRequest)
class PurchaseRequestAdmin(ContactRequestAdmin):
    list_display = (
        "customer_name",
        "vehicle",
        "payment_method",
        "down_payment",
        "estimated_monthly_payment",
        "term_months",
        "status",
    )
    list_filter = ("payment_method", "status", "term_months")
    readonly_fields = ContactRequestAdmin.readonly_fields + ("estimated_monthly_payment",)
    list_select_related = ("customer", "vehicle")


@admin.register(TradeInRequest)
class TradeInRequestAdmin(ContactRequestAdmin):
    list_display = (
        "customer_name",
        "desired_vehicle",
        "year",
        "make",
        "model",
        "mileage",
        "expected_value",
        "status",
    )
    list_filter = ("status", "year", "make")
    search_fields = ContactRequestAdmin.search_fields + ("make", "model")
    list_select_related = ("customer", "desired_vehicle")


@admin.register(RentalBooking)
class RentalBookingAdmin(ContactRequestAdmin):
    list_display = (
        "customer_name",
        "vehicle",
        "pickup_date",
        "return_date",
        "estimated_total",
        "status",
    )
    list_filter = ("status", "pickup_date", "return_date")
    readonly_fields = ContactRequestAdmin.readonly_fields + ("estimated_total",)
    list_select_related = ("customer", "vehicle")


@admin.register(Review)
class ReviewAdmin(ContactRequestAdmin):
    list_display = ("customer_name", "vehicle", "rating", "approved", "created_at")
    list_filter = ("approved", "rating", "created_at")
    search_fields = ContactRequestAdmin.search_fields + ("title", "body")
    list_select_related = ("customer", "vehicle")
    actions = ["approve_reviews"]

    @admin.action(description="Approve selected reviews")
    def approve_reviews(self, request, queryset):
        updated = queryset.update(approved=True)
        self.message_user(request, f"Approved {updated} review(s).")


@admin.register(Transaction)
class TransactionAdmin(AuditFieldsMixin, admin.ModelAdmin):
    list_display = ("reference", "transaction_type", "vehicle", "customer", "amount", "status", "created_at")
    list_filter = ("transaction_type", "status", "created_at")
    search_fields = (
        "reference",
        "vehicle__stock_number",
        "vehicle__make",
        "vehicle__model",
        "customer__email",
    )
    list_select_related = ("vehicle", "customer")
    date_hierarchy = "created_at"


@admin.register(Favorite)
class FavoriteAdmin(AuditFieldsMixin, admin.ModelAdmin):
    list_display = ("user", "vehicle", "created_at")
    search_fields = (
        "user__username",
        "user__email",
        "vehicle__stock_number",
        "vehicle__make",
        "vehicle__model",
    )
    list_select_related = ("user", "vehicle")
    date_hierarchy = "created_at"

@admin.register(Comparison)
class ComparisonAdmin(AuditFieldsMixin, admin.ModelAdmin):
    list_display = ("user", "vehicle", "created_at")
    search_fields = (
        "user__username",
        "user__email",
        "vehicle__make",
        "vehicle__model",
        "vehicle__stock_number",
    )
    list_select_related = ("user", "vehicle")
    date_hierarchy = "created_at"
    
admin.site.site_header = "Daou Motors Operations"
admin.site.site_title = "Daou Motors"
admin.site.index_title = "Dealership management"
