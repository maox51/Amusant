from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SalaViewSet, TipoMaquinaViewSet, TragamonedasViewSet

#We initialize the DRF router
router = DefaultRouter()
router.register(r'salas', SalaViewSet, basename='salas')
router.register(r'tipo_maquinas', TipoMaquinaViewSet, basename='tipo_maquinas')
router.register(r'tragamonedas', TragamonedasViewSet, basename='tragamonedas')

urlpatterns = [
    path('', include(router.urls)),
]