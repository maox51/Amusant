from datetime import datetime, time, timedelta

from django.db.models import Count, F, OuterRef, Q, Subquery
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from rooms.access import CatalogAccess, accessible_rooms, is_administrator
from rooms.models import Tragamonedas
from .models import RegistroAuditoria


class DashboardFilters(serializers.Serializer):
    days = serializers.ChoiceField(choices=[7, 30, 90], default=30)
    room = serializers.IntegerField(min_value=1, max_value=2**63 - 1, required=False)
    machine = serializers.IntegerField(min_value=1, max_value=2**63 - 1, required=False)


class HistoryFilters(DashboardFilters):
    days = serializers.ChoiceField(choices=[7, 30, 90, 'all'], default=30)


class DashboardScope:
    def __init__(self, request, filter_class):
        filters = filter_class(data=request.query_params)
        filters.is_valid(raise_exception=True)
        selected = filters.validated_data

        self.administrator = is_administrator(request.user)
        self.available_rooms = accessible_rooms(request.user)
        self.rooms = self.available_rooms
        self.room_id = selected.get('room')
        if self.room_id is not None:
            get_object_or_404(self.rooms, pk=self.room_id)
            self.rooms = self.rooms.filter(pk=self.room_id)

        self.machines = Tragamonedas.objects.filter(sala__in=self.rooms)
        self.machine_id = selected.get('machine')
        if self.machine_id is not None:
            machine = get_object_or_404(self.machines, pk=self.machine_id)
            self.room_id = machine.sala_id
            self.rooms = self.rooms.filter(pk=self.room_id)
            self.machines = self.machines.filter(sala_id=self.room_id)

        self.days = selected['days']
        self.timezone = timezone.get_current_timezone()
        now = timezone.now()
        self.room_readings = RegistroAuditoria.objects.filter(
            maquina__in=self.machines, fecha_hora__lte=now,
        )
        if self.days != 'all':
            self.first_day = timezone.localdate(now, self.timezone) - timedelta(days=self.days - 1)
            start = timezone.make_aware(datetime.combine(self.first_day, time.min), self.timezone)
            self.room_readings = self.room_readings.filter(fecha_hora__gte=start)
        if not self.administrator:
            self.room_readings = self.room_readings.filter(usuario=request.user)

        self.readings = self.room_readings.order_by('-fecha_hora', '-pk')
        if self.machine_id is not None:
            self.readings = self.readings.filter(maquina_id=self.machine_id)


class DashboardView(APIView):
    permission_classes = [CatalogAccess]

    def get(self, request):
        scope = DashboardScope(request, DashboardFilters)
        readings = scope.readings
        tz = scope.timezone
        room_options = list(scope.available_rooms.values('id', 'nombre'))
        machines = []
        if scope.room_id is not None:
            latest_by_machine = scope.room_readings.filter(
                maquina_id=OuterRef('pk')
            ).order_by('-fecha_hora', '-pk')
            machines = list(scope.machines.annotate(
                type_name=F('tipo_maquina__nombre'),
                last_reading=Subquery(latest_by_machine.values('fecha_hora')[:1]),
            ).order_by('numero_maquina', 'pk').values(
                'id', 'numero_maquina', 'estado', 'type_name', 'last_reading',
            ))
        machine_filter = Q()
        if scope.machine_id is not None:
            machine_filter = Q(maquinas__pk=scope.machine_id)

        totals = readings.aggregate(
            readings=Count('pk'), verified=Count('pk', filter=Q(verificacion_humana=True)),
        )
        daily_counts = {
            row['day']: row['count'] for row in readings.order_by().annotate(
                day=TruncDate('fecha_hora', tzinfo=tz)
            ).values('day').annotate(count=Count('pk'))
        }
        room_inventory = scope.rooms.annotate(
            active=Count('maquinas', filter=machine_filter & Q(maquinas__estado='ACTIVO')),
            maintenance=Count('maquinas', filter=machine_filter & Q(maquinas__estado='MANTENIMIENTO')),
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
            'machines': machines,
            'scope': 'network' if scope.administrator else 'personal',
            'timezone': str(tz),
            'totals': totals,
            'daily': [
                {'date': day.isoformat(), 'readings': daily_counts.get(day, 0)}
                for day in (scope.first_day + timedelta(days=offset) for offset in range(scope.days))
            ],
            'coverage': coverage,
            'recent': list(recent),
        })
