from datetime import datetime, timedelta
from decimal import Decimal
from io import BytesIO

from django.utils import timezone
from openpyxl import load_workbook
from rest_framework.test import APITestCase

from authentication.models import User
from rooms.models import AsignacionSalaUsuario, Sala, TipoMaquina, Tragamonedas
from .models import RegistroAuditoria


class CounterHistoryTests(APITestCase):
    dashboard = '/api/audits/dashboard/'
    history = dashboard + 'contadores/'
    excel = history + 'excel/'

    def setUp(self):
        self.auditor = User.objects.create_user(username='auditor')
        self.other_user = User.objects.create_user(username='other')
        self.admin = User.objects.create_user(username='admin', role=User.ADMIN)
        self.room = Sala.objects.create(nombre='=2+2')
        self.other_room = Sala.objects.create(nombre='Norte')
        AsignacionSalaUsuario.objects.create(usuario=self.auditor, sala=self.room)
        machine_type = TipoMaquina.objects.create(nombre='Póker')
        self.machine = Tragamonedas.objects.create(
            sala=self.room, tipo_maquina=machine_type, numero_maquina='001',
        )
        self.idle = Tragamonedas.objects.create(
            sala=self.room, tipo_maquina=machine_type, numero_maquina='002', estado='INACTIVO',
        )
        self.restricted = Tragamonedas.objects.create(
            sala=self.other_room, tipo_maquina=machine_type, numero_maquina='001',
        )
        self.reading = RegistroAuditoria.objects.create(
            maquina=self.machine, usuario=self.auditor, coin_in='11493741.00',
            coin_out='10704597.25', jackpot='172000.00', verificacion_humana=True,
        )
        RegistroAuditoria.objects.create(maquina=self.machine, usuario=self.other_user)
        RegistroAuditoria.objects.create(maquina=self.restricted, usuario=self.auditor)
        self.old = RegistroAuditoria.objects.create(maquina=self.machine, usuario=self.auditor)
        RegistroAuditoria.objects.filter(pk=self.old.pk).update(fecha_hora=timezone.now() - timedelta(days=100))
        self.client.force_authenticate(self.auditor)

    def test_room_lists_idle_machines_and_machine_filters_dashboard(self):
        data = self.client.get(self.dashboard, {'machine': self.machine.pk}).data
        self.assertEqual(data['totals']['readings'], 1)
        self.assertEqual(data['coverage'][0]['active'], 1)
        self.assertEqual([row['id'] for row in data['machines']], [self.machine.pk, self.idle.pk])
        self.assertIsNotNone(data['machines'][0]['last_reading'])
        self.assertIsNone(data['machines'][1]['last_reading'])
        self.assertEqual(data['machines'][0]['type_name'], 'Póker')
        idle = self.client.get(self.dashboard, {'room': self.room.pk, 'machine': self.idle.pk}).data
        self.assertEqual(idle['totals']['readings'], 0)
        self.assertEqual(idle['coverage'][0]['active'], 0)

    def test_history_filters_permissions_and_old_readings(self):
        results = self.client.get(self.history, {'room': self.room.pk}).data
        self.assertEqual(results['count'], 1)
        self.assertEqual(results['results'][0]['coin_out'], '10704597.25')
        history = self.client.get(self.history, {'machine': self.machine.pk, 'days': 'all'}).data
        self.assertEqual([row['id'] for row in history['results']], [self.reading.pk, self.old.pk])
        for url in (self.dashboard, self.history, self.excel):
            self.assertEqual(self.client.get(url, {'machine': self.restricted.pk}).status_code, 404)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.history, {'days': 'all'}).data['count'], 4)
        self.assertEqual(self.client.get(self.excel, {'room': self.room.pk, 'machine': self.restricted.pk}).status_code, 404)
        self.assertEqual(self.client.get(self.history, {'machine': 'bad'}).status_code, 400)

    def test_excel_download_shares_filters_and_preserves_excel_cell_types(self):
        for _ in range(26):
            RegistroAuditoria.objects.create(maquina=self.machine, usuario=self.auditor)
        params = {'room': self.room.pk, 'machine': self.machine.pk, 'days': 'all'}
        page = self.client.get(self.history, params).data
        self.assertEqual(page['count'], 28)
        self.assertEqual(len(page['results']), 25)
        second_page = self.client.get(self.history, {**params, 'page': 2}).data
        self.assertEqual(len(second_page['results']), 3)
        response = self.client.get(self.excel, {**params, 'page': 2})
        self.assertEqual(response.status_code, 200)
        self.assertIn('.xlsx', response['Content-Disposition'])
        workbook = load_workbook(BytesIO(b''.join(response.streaming_content)))
        self.addCleanup(workbook.close)
        sheet = workbook['Contadores']
        self.assertEqual(sheet.max_row, page['count'] + 1)
        self.assertEqual(sheet.auto_filter.ref, 'A1:H29')
        exported = next(row for row in sheet.iter_rows(min_row=2) if row[7].value == 'Verificada')
        self.assertIsInstance(exported[0].value, datetime)
        self.assertEqual((exported[1].value, exported[1].data_type), ('=2+2', 's'))
        self.assertEqual((exported[2].value, exported[2].data_type), ('001', 's'))
        self.assertEqual(Decimal(str(exported[4].value)), Decimal('10704597.25'))
        self.assertEqual(exported[4].data_type, 'n')
        self.assertEqual(exported[6].value, self.auditor.username)

    def test_access_is_revoked_for_history_and_export(self):
        AsignacionSalaUsuario.objects.filter(usuario=self.auditor).delete()
        self.assertEqual(self.client.get(self.history).data['count'], 0)
        self.assertEqual(self.client.get(self.excel, {'room': self.room.pk}).status_code, 404)
