"""Validation and response schemas for customer authentication endpoints."""

from django.contrib.auth import get_user_model, password_validation
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class MessageSerializer(serializers.Serializer):
    """Describe endpoints that return a single user-facing message."""

    message = serializers.CharField()


class CsrfTokenSerializer(serializers.Serializer):
    """Describe the CSRF bootstrap response used by the frontend."""

    csrfToken = serializers.CharField()


class EmailSerializer(serializers.Serializer):
    """Validate an email-only request."""

    email = serializers.EmailField()


class EmailVerificationSerializer(serializers.Serializer):
    """Validate a signed email-verification token."""

    token = serializers.CharField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Validate a password-reset token and the replacement password."""

    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(
    pk=user_id,
    is_active=True,
)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist) as exc:
            raise serializers.ValidationError({"token": "This password reset link is invalid or expired."}) from exc

        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError({"token": "This password reset link is invalid or expired."})

        try:
            validate_password(attrs["new_password"], user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"new_password": exc.messages}) from exc

        attrs["user"] = user
        return attrs


class CustomerProfileSerializer(serializers.ModelSerializer):
    """Expose only profile fields needed by the signed-in account page."""

    email_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "email_verified", "first_name", "last_name", "is_staff"]
        read_only_fields = fields


class RegistrationSerializer(serializers.ModelSerializer):
    """Create a normalized customer account after Django password validation."""

    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ["username", "email", "first_name", "last_name", "password"]

    def validate_username(self, value):
        value = value.strip()
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("An account with this username already exists.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, attrs):
        # Similarity validators need the future profile values, not a blank user.
        candidate = User(
            username=attrs.get("username", ""),
            email=attrs.get("email", ""),
            first_name=attrs.get("first_name", ""),
            last_name=attrs.get("last_name", ""),
        )
        try:
            password_validation.validate_password(attrs["password"], candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": exc.messages}) from exc
        return attrs

    def create(self, validated_data):
        try:
            return User.objects.create_user(**validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError("An account with these details already exists.") from exc


class VerifiedCustomerTokenSerializer(
    TokenObtainPairSerializer
):
    """Allow all active customers to sign in."""

    pass