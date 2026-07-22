# rooms/views.py
import csv
import io
from django.shortcuts import render
from django.db import transaction
from django.db.models import Count
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Sala, TipoMaquina, Tragamonedas, AsignacionSalaUsuario
from .serializers import SalaSerializer, TipoMaquinaSerializer, TragamonedasSerializer
from authentication.views import IsAdminUserRole  # Permiso estricto para ADMIN


class SalaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = SalaSerializer

    def get_queryset(self):
        user = self.request.user
        user_role = user.role.upper() if user.role else ""

        queryset = Sala.objects.annotate(total_maquinas=Count('maquinas')).order_by('nombre')

        if user_role == 'ADMIN':
            return queryset
        elif user_role == 'AUDITOR':
            return queryset.filter(asignaciones_usuarios__usuario=user)
        
        return Sala.objects.none()


class TipoMaquinaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TipoMaquinaSerializer
    queryset = TipoMaquina.objects.all()


class TragamonedasViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TragamonedasSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = Tragamonedas.objects.select_related('tipo_maquina', 'sala')

        sala_id = self.request.query_params.get('sala')
        if sala_id:
            queryset = queryset.filter(sala_id=sala_id)

        if user.role and user.role.upper() == 'ADMIN':
            return queryset

        salas_asignadas_ids = AsignacionSalaUsuario.objects.filter(
            usuario=user
        ).values_list('sala_id', flat=True)

        return queryset.filter(sala_id__in=salas_asignadas_ids)


class SalaAdminViewSet(viewsets.ModelViewSet):
    queryset = Sala.objects.all().order_by('nombre')
    serializer_class = SalaSerializer
    permission_classes = [IsAdminUserRole]

    # ACCIÓN: Importación Masiva por CSV
    @action(detail=False, methods=['post'], url_path='import-csv')
    def import_csv(self, request):
        file = request.FILES.get('file')
        if not file or not file.name.endswith('.csv'):
            return Response(
                {"detail": "Por favor, adjunte un archivo válido con formato .csv"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            decoded_file = file.read().decode('utf-8-sig') # Maneja codificación UTF-8 de Excel
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string)

            created_rooms = []
            errors = []

            with transaction.atomic():
                for index, row in enumerate(reader, start=2):
                    nombre = row.get('nombre', '').strip()
                    ubicacion = row.get('ubicacion', '').strip()
                    descripcion = row.get('descripcion', '').strip()

                    if not nombre:
                        errors.append(f"Línea {index}: El campo 'nombre' es obligatorio.")
                        continue

                    sala, created = Sala.objects.update_or_create(
                        nombre=nombre,
                        defaults={
                            'ubicacion': ubicacion,
                            'descripcion': descripcion
                        }
                    )
                    if created:
                        created_rooms.append(sala.nombre)

                if errors:
                    transaction.set_rollback(True)
                    return Response(
                        {"detail": "Errores al procesar filas del CSV", "errors": errors},
                        status=status.HTTP_400_BAD_REQUEST
                    )

            return Response(
                {
                    "detail": f"Importación masiva completada. Se crearon {len(created_rooms)} salas.",
                    "created": created_rooms
                },
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            return Response(
                {"detail": f"Error interno al procesar el CSV: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    # ACCIÓN: Asignación Dinámica de Usuarios usando la Tabla Intermedia
    @action(detail=True, methods=['post'], url_path='assign-users')
    def assign_users(self, request, pk=None):
        sala = self.get_object()
        user_ids = request.data.get('user_ids', [])

        if not isinstance(user_ids, list):
            return Response(
                {"detail": "Se esperaba una lista de IDs de usuarios en 'user_ids'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            # Eliminar asignaciones que ya no están en la lista
            AsignacionSalaUsuario.objects.filter(sala=sala).exclude(usuario_id__in=user_ids).delete()

            # Crear las nuevas asignaciones
            existing_user_ids = AsignacionSalaUsuario.objects.filter(sala=sala).values_list('usuario_id', flat=True)
            new_user_ids = [uid for uid in user_ids if uid not in existing_user_ids]

            nuevas_asignaciones = [
                AsignacionSalaUsuario(sala=sala, usuario_id=uid) for uid in new_user_ids
            ]
            AsignacionSalaUsuario.objects.bulk_create(nuevas_asignaciones)

        return Response(
            {"detail": f"Asignaciones de la sala '{sala.nombre}' actualizadas con éxito."},
            status=status.HTTP_200_OK
        )
