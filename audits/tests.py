from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from authentication.models import User
from rooms.models import AsignacionSalaUsuario, Sala, TipoMaquina, Tragamonedas
from .models import RegistroAuditoria


class DashboardTests(APITestCase):
    url = '/api/audits/dashboard/'

    def setUp(self):
        self.admin = User.objects.create_user(username='admin', role=User.ADMIN)
        self.auditor = User.objects.create_user(username='auditor')
        self.other = User.objects.create_user(username='other')
        self.room = Sala.objects.create(nombre='Centro')
        self.restricted = Sala.objects.create(nombre='Norte')
        AsignacionSalaUsuario.objects.create(usuario=self.auditor, sala=self.room)
        machine_type = TipoMaquina.objects.create(nombre='Multijuego')
        active = Tragamonedas.objects.create(
            sala=self.room, tipo_maquina=machine_type, numero_maquina='01',
        )
        Tragamonedas.objects.create(sala=self.room, tipo_maquina=machine_type, numero_maquina='02')
        Tragamonedas.objects.create(
            sala=self.room, tipo_maquina=machine_type, numero_maquina='03', estado='MANTENIMIENTO',
        )
        restricted_machine = Tragamonedas.objects.create(
            sala=self.restricted, tipo_maquina=machine_type, numero_maquina='01',
        )
        self.reading = RegistroAuditoria.objects.create(
            maquina=active, usuario=self.auditor, verificacion_humana=True,
        )
        RegistroAuditoria.objects.create(maquina=active, usuario=self.auditor)
        RegistroAuditoria.objects.create(maquina=active, usuario=self.other)
        RegistroAuditoria.objects.create(maquina=restricted_machine, usuario=self.auditor)
        older = RegistroAuditoria.objects.create(maquina=active, usuario=self.auditor)
        RegistroAuditoria.objects.filter(pk=older.pk).update(fecha_hora=timezone.now() - timedelta(days=10))

    def test_auditor_dashboard_counts_only_personal_readings_in_assigned_rooms(self):
        self.client.force_authenticate(self.auditor)
        data = self.client.get(self.url, {'days': 7}).data
        self.assertEqual(data['totals'], {'readings': 2, 'verified': 1})
        self.assertEqual(data['rooms'], [{'id': self.room.id, 'nombre': 'Centro'}])
        self.assertEqual(data['coverage'], [{
            'id': self.room.id, 'name': 'Centro', 'active': 2, 'covered': 1, 'maintenance': 1,
        }])
        self.assertEqual(len(data['daily']), 7)
        self.assertEqual(sum(day['readings'] for day in data['daily']), 2)
        self.assertEqual(len(data['recent']), 2)
        self.assertEqual(self.client.get(self.url, {'room': self.restricted.id}).status_code, 404)
        AsignacionSalaUsuario.objects.filter(usuario=self.auditor).delete()
        self.assertEqual(self.client.get(self.url).data['coverage'], [])

    def test_admin_has_network_view_and_can_filter_by_room(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.url, {'days': 7})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['scope'], 'network')
        self.assertEqual(response.data['totals']['readings'], 4)
        filtered = self.client.get(self.url, {'room': self.room.id}).data
        self.assertEqual(filtered['totals']['readings'], 4)
        self.assertEqual(len(filtered['coverage']), 1)
        self.assertEqual(len(filtered['rooms']), 2)

    def test_dashboard_requires_authentication_and_valid_filters(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.url, {'days': 365}).status_code, 400)
        self.assertEqual(self.client.get(self.url, {'room': 'invalid'}).status_code, 400)
