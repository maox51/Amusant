from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LecturaMaquinaViewSet
from .dashboard import DashboardView
from .counter_history import CounterExportView, CounterHistoryView

router = DefaultRouter()
router.register(r'lecturas', LecturaMaquinaViewSet, basename='lectura-maquina')

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='operations-dashboard'),
    path('dashboard/contadores/', CounterHistoryView.as_view(), name='counter-history'),
    path('dashboard/contadores/excel/', CounterExportView.as_view(), name='counter-export'),
    path('', include(router.urls)),
]