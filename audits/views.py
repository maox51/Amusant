import logging

from django.conf import settings
from django.db import transaction
from django.db.models import Prefetch
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from openai import OpenAIError
from PIL import Image
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.throttling import UserRateThrottle
from rest_framework import serializers, status, viewsets
from rest_framework.response import Response
from .models import RegistroAuditoria, FotoAuditoria
from rest_framework.permissions import IsAuthenticated
from rooms.access import accessible_rooms, is_administrator
from .serializers import MeterPhotoSerializer, RegistroAuditoriaSerializer
from .meter_vision import extract_meters, meter_image_inputs

logger = logging.getLogger(__name__)


class MeterExtractionThrottle(UserRateThrottle):
    scope = 'meter_extraction'
    rate = '10/minute'


# Create your views here.
class LecturaMaquinaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    serializer_class = RegistroAuditoriaSerializer

    def get_queryset(self):
        user = self.request.user

        #A reading room attendant can only see their own uploaded reading history.
        queryset = RegistroAuditoria.objects.prefetch_related(
            Prefetch('fotos', queryset=FotoAuditoria.objects.order_by('pk'))
        ).select_related('maquina__sala', 'usuario')

        if is_administrator(user):
            return queryset
        return queryset.filter(usuario=user, maquina__sala__in=accessible_rooms(user))
    
    @action(detail=True, methods=['get'], url_path=r'fotos/(?P<photo_id>[0-9]+)')
    def photo(self, request, pk=None, photo_id=None):
        reading = self.get_object()
        photo = get_object_or_404(reading.fotos, pk=photo_id)
        if not photo.imgen:
            raise Http404
        storage, name = photo.imgen.storage, photo.imgen.name
        content_types = {
            'JPEG': 'image/jpeg', 'PNG': 'image/png', 'WEBP': 'image/webp',
            'GIF': 'image/gif', 'BMP': 'image/bmp',
        }
        try:
            with storage.open(name, 'rb') as probe, Image.open(probe) as image:
                content_type = content_types.get(image.format)
            if not content_type:
                raise Http404
            response = FileResponse(storage.open(name, 'rb'), content_type=content_type)
        except (OSError, Image.DecompressionBombError) as error:
            raise Http404 from error
        response['Cache-Control'] = 'private, no-store'
        response['X-Content-Type-Options'] = 'nosniff'
        return response

    @action(detail=False, methods=['post'], url_path='extract-meters',
            throttle_classes=[MeterExtractionThrottle])
    def extract(self, request):
        serializer = MeterPhotoSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        files = request.FILES.getlist('uploaded_images')
        if not settings.OPENAI_API_KEY:
            return Response(
                {"detail": "La lectura con IA aún no está configurada. Puedes ingresar los valores manualmente."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        images = meter_image_inputs(files)
        try:
            return Response({'counters': extract_meters(images, len(files))})
        except (OpenAIError, ValueError, KeyError, IndexError, TypeError, AttributeError) as error:
            logger.warning("Meter extraction failed: %s", type(error).__name__)
            return Response(
                {"detail": "No se pudo completar el análisis. Reintenta o ingresa los valores manualmente."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        fotos_subidas = request.FILES.getlist('uploaded_images')

        confirmed = serializer.validated_data.pop('contadores_revisados', False)
        if confirmed and (
            not fotos_subidas or not all(field in serializer.validated_data for field in ('coin_in', 'coin_out', 'jackpot'))
        ):
            raise ValidationError({"detail": "Para confirmar la revisión se requieren fotos y los tres contadores."})
        if confirmed:
            for photo in fotos_subidas:
                serializers.ImageField().run_validation(photo)
        lectura = serializer.save(usuario=request.user, verificacion_humana=confirmed)

        fotos_a_crear = [
            FotoAuditoria(auditoria=lectura, imgen=foto) for foto in fotos_subidas
        ]
        if fotos_a_crear:
            FotoAuditoria.objects.bulk_create(fotos_a_crear)

        headers = self.get_success_headers(serializer.data)
        return Response(
            RegistroAuditoriaSerializer(lectura).data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )

    def perform_update(self, serializer):
        serializer.validated_data.pop('contadores_revisados', None)
        fields = ('maquina', 'coin_in', 'coin_out', 'jackpot')
        if any(field in serializer.validated_data and serializer.validated_data[field] != getattr(serializer.instance, field)
               for field in fields):
            serializer.save(verificacion_humana=False)
        else:
            serializer.save()
