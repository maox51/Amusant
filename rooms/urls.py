from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SalaViewSet, TipoMaquinaViewSet, TragamonedasViewSet, SalaAdminViewSet

#We initialize the DRF router
router = DefaultRouter()
router.register(r'salas', SalaViewSet, basename='salas')
router.register(r'tipo_maquinas', TipoMaquinaViewSet, basename='tipo_maquinas')
router.register(r'maquinas', TragamonedasViewSet, basename='tragamonedas')

router.register(r'admin-rooms', SalaAdminViewSet, basename='admin-rooms')

urlpatterns = [
    path('', include(router.urls)),
]