from rest_framework.permissions import SAFE_METHODS, BasePermission

from authentication.models import User
from .models import Sala


def is_administrator(user):
    return user.is_authenticated and user.role.lower() == User.ADMIN


class CatalogAccess(BasePermission):
    def has_permission(self, request, view):
        return is_administrator(request.user) or (
            request.method in SAFE_METHODS
            and request.user.is_authenticated
            and request.user.role.lower() == User.AUDITOR
        )


def accessible_rooms(user):
    if is_administrator(user):
        return Sala.objects.all()
    if user.is_authenticated and user.role.lower() == User.AUDITOR:
        return Sala.objects.filter(asignaciones_usuarios__usuario=user)
    return Sala.objects.none()
