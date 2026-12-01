from datetime import datetime, timezone as datetime_timezone
from io import BytesIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.core.files.base import ContentFile
from django.test import override_settings
from openpyxl import load_workbook
from PIL import Image
from rest_framework.test import APITestCase

from authentication.models import User
from rooms.models import AsignacionSalaUsuario, Sala, TipoMaquina, Tragamonedas
from .models import FotoAuditoria, RegistroAuditoria


class ReadingDetailTests(APITestCase):
    def setUp(self):
        self.auditor = User.objects.create_user(username='auditor')
        self.other_auditor = User.objects.create_user(username='other')
        self.admin = User.objects.create_user(username='admin', role=User.ADMIN)
        self.room = Sala.objects.create(nombre='Sandino')
        for user in (self.auditor, self.other_auditor):
            AsignacionSalaUsuario.objects.create(sala=self.room, usuario=user)
        machine = Tragamonedas.objects.create(
            sala=self.room, tipo_maquina=TipoMaquina.objects.create(nombre='Póker'), numero_maquina='TR0002',
        )
        self.reading = RegistroAuditoria.objects.create(maquina=machine, usuario=self.auditor, coin_in='55.25')
        self.other_reading = RegistroAuditoria.objects.create(maquina=machine, usuario=self.other_auditor)
        self.url = f'/api/audits/lecturas/{self.reading.pk}/'
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        media = override_settings(MEDIA_ROOT=folder.name)
        media.enable()
        self.addCleanup(media.disable)

    def add_photo(self, reading, color):
        buffer = BytesIO()
        Image.new('RGB', (3, 3), color).save(buffer, format='PNG')
        data = buffer.getvalue()
        photo = FotoAuditoria.objects.create(auditoria=reading, imgen=ContentFile(data, name='meter.png'))
        return photo, data

    def test_detail_and_images_are_scoped_to_the_record_and_role(self):
        photos = [self.add_photo(self.reading, color) for color in ('navy', 'red')]
        other_photo, _ = self.add_photo(self.other_reading, 'green')
        first_photo, source = photos[0]
        photo_url = f'{self.url}fotos/{first_photo.pk}/'
        self.assertEqual(self.client.get(photo_url).status_code, 401)

        self.client.force_authenticate(self.auditor)
        detail = self.client.get(self.url)
        self.assertEqual(detail.data['sala_nombre'], self.room.nombre)
        self.assertEqual([item['id'] for item in detail.data['fotos']], [item.pk for item, _ in photos])
        self.assertEqual(self.client.get(f'{self.url}fotos/{other_photo.pk}/').status_code, 404)
        image = self.client.get(photo_url)
        self.assertEqual(image['Content-Type'], 'image/png')
        self.assertEqual(b''.join(image.streaming_content), source)

        self.client.force_authenticate(self.other_auditor)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.get(photo_url).status_code, 404)
        AsignacionSalaUsuario.objects.filter(usuario=self.auditor).delete()
        self.client.force_authenticate(self.auditor)
        self.assertEqual(self.client.get(photo_url).status_code, 404)

        self.client.force_authenticate(self.admin)
        image = self.client.get(photo_url)
        self.assertEqual(image.status_code, 200)
        image.close()
        first_photo.imgen.storage.delete(first_photo.imgen.name)
        self.assertEqual(self.client.get(photo_url).status_code, 404)

    def test_nicaragua_local_midnight_in_detail_dashboard_and_excel(self):
        utc = datetime_timezone.utc
        before_midnight = datetime(2026, 12, 1, 5, 59, tzinfo=utc)
        after_midnight = datetime(2026, 12, 1, 6, 1, tzinfo=utc)
        RegistroAuditoria.objects.filter(pk=self.reading.pk).update(fecha_hora=before_midnight)
        RegistroAuditoria.objects.filter(pk=self.other_reading.pk).update(fecha_hora=after_midnight)
        self.client.force_authenticate(self.admin)

        self.assertEqual(self.client.get(self.url).data['fecha_hora'], '2026-11-30T23:59:00-06:00')
        with patch('audits.dashboard.timezone.now', return_value=datetime(2026, 12, 1, 6, 15, tzinfo=utc)):
            dashboard = self.client.get('/api/audits/dashboard/').data
            self.assertEqual(dashboard['timezone'], 'America/Managua')
            self.assertEqual(dashboard['daily'][-2:], [
                {'date': '2026-11-30', 'readings': 1}, {'date': '2026-12-01', 'readings': 1},
            ])
            history = self.client.get('/api/audits/dashboard/contadores/').data
            self.assertEqual(history['timezone'], 'America/Managua')
            response = self.client.get('/api/audits/dashboard/contadores/excel/')
            excel = load_workbook(BytesIO(b''.join(response.streaming_content)))
        self.addCleanup(excel.close)
        self.assertEqual(excel.active['A1'].value, 'Fecha (America/Managua)')
        self.assertEqual(excel.active['A2'].value, datetime(2026, 12, 1, 0, 1))
        self.assertEqual(excel.active['A3'].value, datetime(2026, 11, 30, 23, 59))
