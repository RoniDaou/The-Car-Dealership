"""Permission helpers for public browsing and protected vehicle actions."""

from rest_framework.permissions import SAFE_METHODS, BasePermission


class PublicCreateStaffManage(BasePermission):
    """Allow public contact/review submissions and reserve management for staff."""

    def has_permission(self, request, view):
        if request.method in {"POST", "OPTIONS"}:
            return True
        return bool(request.user and request.user.is_staff)


class AuthenticatedCreateStaffManage(BasePermission):
    """Require a customer account for vehicle actions; staff manage the queue."""

    def has_permission(self, request, view):
        if request.method == "OPTIONS":
            return True
        if request.method == "POST":
            return bool(request.user and request.user.is_authenticated)
        return bool(request.user and request.user.is_staff)


class StaffWritePublicRead(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


class PublicReadCreateStaffManage(BasePermission):
    """Allow public reading/submission while reserving moderation for staff."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS or request.method == "POST":
            return True
        return bool(request.user and request.user.is_staff)
