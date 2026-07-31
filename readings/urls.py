# readings/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LecturaViewSet, ProcessMeterImageView

router = DefaultRouter()
router.register(r'registros', LecturaViewSet, basename='lecturas')

urlpatterns = [
    # CRUD de lecturas: /api/readings/registros/
    path('', include(router.urls)),
    
    # Endpoint de Inteligencia Artificial: /api/readings/process-ocr/
    path('process-ocr/', ProcessMeterImageView.as_view(), name='process-ocr'),
]