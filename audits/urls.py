from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LecturaMaquinaViewSet

router = DefaultRouter()
router.register(r'lecturas', LecturaMaquinaViewSet, basename='lectura-maquina')

urlpatterns = [
    path('', include(router.urls)),
]