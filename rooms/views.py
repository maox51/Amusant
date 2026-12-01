import csv
import io
from django.db.models.deletion import ProtectedError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.db.models import Count
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import Sala, TipoMaquina, Tragamonedas, AsignacionSalaUsuario
from .access import CatalogAccess, accessible_rooms
from .serializers import (
    RoomAssignmentsSerializer, SalaAdminSerializer, SalaImportSerializer, SalaSerializer,
    TipoMaquinaSerializer, TragamonedasSerializer,
)
from authentication.views import IsAdminUserRole  # Permiso estricto para ADMIN


class CatalogViewSet(viewsets.ModelViewSet):
    permission_classes = [CatalogAccess]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "El registro está vinculado a máquinas o lecturas existentes."},
                status=status.HTTP_409_CONFLICT,
            )


class SalaViewSet(CatalogViewSet):
    serializer_class = SalaSerializer

    def get_queryset(self):
        room_ids = accessible_rooms(self.request.user).values('pk')
        return Sala.objects.filter(pk__in=room_ids).annotate(total_maquinas=Count('maquinas'))


class TipoMaquinaViewSet(CatalogViewSet):
    serializer_class = TipoMaquinaSerializer
    queryset = TipoMaquina.objects.all()


class TragamonedasViewSet(CatalogViewSet):
    serializer_class = TragamonedasSerializer

    def get_queryset(self):
        queryset = Tragamonedas.objects.select_related('tipo_maquina', 'sala').filter(
            sala__in=accessible_rooms(self.request.user)
        )
        sala_id = self.request.query_params.get('sala')
        if sala_id:
            if not sala_id.isascii() or not sala_id.isdecimal() or len(sala_id) > 18:
                raise ValidationError({"sala": "ID de sala inválido."})
            queryset = queryset.filter(sala_id=int(sala_id))
        return queryset


class SalaAdminViewSet(CatalogViewSet):
    queryset = Sala.objects.annotate(total_maquinas=Count('maquinas')).prefetch_related(
        'asignaciones_usuarios'
    )
    serializer_class = SalaAdminSerializer
    permission_classes = [IsAdminUserRole]

    @action(detail=False, methods=['post'], url_path='import-csv')
    def import_csv(self, request):
        file = request.FILES.get('file')
        if not file or not file.name.lower().endswith('.csv'):
            raise ValidationError({"detail": "Adjunta un archivo con formato CSV."})

        try:
            reader = csv.DictReader(io.StringIO(file.read().decode('utf-8-sig')), strict=True)
            if not reader.fieldnames or 'nombre' not in reader.fieldnames:
                raise ValidationError({"detail": "El CSV debe incluir la columna nombre."})
            rows = []
            errors = []
            for index, row in enumerate(reader, start=2):
                fields = {key: row.get(key) or '' for key in ('nombre', 'ubicacion', 'descripcion')}
                serializer = SalaImportSerializer(data=fields)
                if serializer.is_valid() and None not in row:
                    rows.append(serializer.validated_data)
                else:
                    invalid_fields = ', '.join(serializer.errors) or 'columnas adicionales'
                    errors.append(f"Fila {index}: revisa {invalid_fields}.")
        except (UnicodeDecodeError, csv.Error):
            raise ValidationError({"detail": "El CSV debe ser válido y estar codificado en UTF-8."})

        if errors:
            raise ValidationError({"detail": "Errores en el CSV.", "errors": errors})
        if not rows:
            raise ValidationError({"detail": "El CSV no contiene salas."})

        created_rooms = []
        with transaction.atomic():
            for row in rows:
                name = row.pop('nombre')
                _, created = Sala.objects.update_or_create(nombre=name, defaults=row)
                if created:
                    created_rooms.append(name)

        return Response(
            {"detail": f"Importación completada. Salas creadas: {len(created_rooms)}.", "created": created_rooms},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'], url_path='assign-users')
    def assign_users(self, request, pk=None):
        with transaction.atomic():
            room = get_object_or_404(Sala.objects.select_for_update(), pk=pk)
            assignments = AsignacionSalaUsuario.objects.filter(sala=room)
            existing = set(assignments.values_list('usuario_id', flat=True))
            serializer = RoomAssignmentsSerializer(
                data=request.data, context={'existing': existing}
            )
            serializer.is_valid(raise_exception=True)
            requested = serializer.validated_data['user_ids']
            previous = serializer.validated_data.get('previous_user_ids')
            if previous is not None and set(previous) != existing and requested != existing:
                return Response(
                    {"detail": "Otro administrador cambió las asignaciones. Vuelve a abrir la sala."},
                    status=status.HTTP_409_CONFLICT,
                )
            assignments.filter(usuario_id__in=existing - requested).delete()
            AsignacionSalaUsuario.objects.bulk_create([
                AsignacionSalaUsuario(sala=room, usuario_id=user_id)
                for user_id in requested - existing
            ])

        return Response({"detail": "Asignaciones actualizadas.", "user_ids": sorted(requested)})
