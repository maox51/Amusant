from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LecturaMaquinaViewSet
from .dashboard import DashboardView

router = DefaultRouter()
router.register(r'lecturas', LecturaMaquinaViewSet, basename='lectura-maquina')

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='operations-dashboard'),
    path('', include(router.urls)),
]