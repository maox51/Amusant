from datetime import datetime, time, timedelta

from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from rooms.access import CatalogAccess, accessible_rooms, is_administrator
from .models import RegistroAuditoria


class DashboardFilters(serializers.Serializer):
    days = serializers.ChoiceField(choices=[7, 30, 90], default=30)
    room = serializers.IntegerField(min_value=1, max_value=2**31 - 1, required=False)


class DashboardView(APIView):
    permission_classes = [CatalogAccess]

    def get(self, request):
        filters = DashboardFilters(data=request.query_params)
        filters.is_valid(raise_exception=True)
        days = filters.validated_data['days']
        rooms = accessible_rooms(request.user)
        room_options = list(rooms.values('id', 'nombre'))
        if 'room' in filters.validated_data:
            room = get_object_or_404(rooms, pk=filters.validated_data['room'])
            rooms = rooms.filter(pk=room.pk)

        now = timezone.now()
        tz = timezone.get_current_timezone()
        first_day = timezone.localdate(now, tz) - timedelta(days=days - 1)
        start = timezone.make_aware(datetime.combine(first_day, time.min), tz)
        readings = RegistroAuditoria.objects.filter(
            maquina__sala__in=rooms, fecha_hora__range=(start, now),
        )
        administrator = is_administrator(request.user)
        if not administrator:
            readings = readings.filter(usuario=request.user)

        totals = readings.aggregate(
            readings=Count('pk'), verified=Count('pk', filter=Q(verificacion_humana=True)),
        )
        daily_counts = {
            row['day']: row['count'] for row in readings.order_by().annotate(
                day=TruncDate('fecha_hora', tzinfo=tz)
            ).values('day').annotate(count=Count('pk'))
        }
        room_inventory = rooms.annotate(
            active=Count('maquinas', filter=Q(maquinas__estado='ACTIVO')),
            maintenance=Count('maquinas', filter=Q(maquinas__estado='MANTENIMIENTO')),
        )
        covered_by_room = dict(
            readings.filter(maquina__estado='ACTIVO').order_by()
            .values('maquina__sala_id').annotate(covered=Count('maquina_id', distinct=True))
            .values_list('maquina__sala_id', 'covered')
        )
        coverage = [
            {'id': room.id, 'name': room.nombre, 'active': room.active,
             'maintenance': room.maintenance, 'covered': covered_by_room.get(room.id, 0)}
            for room in room_inventory
        ]
        coverage.sort(key=lambda room: room['covered'] - room['active'])
        recent = readings.order_by('-fecha_hora', '-pk').values(
            'id', 'fecha_hora', 'maquina__numero_maquina', 'maquina__sala__nombre',
            'verificacion_humana',
        )[:8]
        return Response({
            'rooms': room_options,
            'scope': 'network' if administrator else 'personal',
            'timezone': str(tz),
            'totals': totals,
            'daily': [
                {'date': day.isoformat(), 'readings': daily_counts.get(day, 0)}
                for day in (first_day + timedelta(days=offset) for offset in range(days))
            ],
            'coverage': coverage,
            'recent': list(recent),
        })
