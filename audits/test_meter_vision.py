import json
from io import BytesIO
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings
from PIL import Image
from rest_framework.test import APITestCase

from authentication.models import User
from rooms.models import AsignacionSalaUsuario, Sala, TipoMaquina, Tragamonedas
from .meter_vision import LABELS, extract_meters, parse_meter_amount, reconcile_meters
from .models import RegistroAuditoria


def observation(label=None, text=None, status='readable'):
    return {'label': label, 'text': text, 'status': status}


def photo(number, **fields):
    return {'photo': number, **dict.fromkeys(LABELS, observation(status='missing')), **fields}


def png_upload():
    buffer = BytesIO()
    Image.new('RGB', (20, 20)).save(buffer, format='PNG')
    return SimpleUploadedFile('evidence.png', buffer.getvalue(), content_type='image/png')


class MeterTranscriptionTests(SimpleTestCase):
    def test_reference_transcription_preserves_all_digits(self):
        data = reconcile_meters([photo(
            1, coin_in=observation('Coin In', 'US$336,375.00'),
            coin_out=observation('Coin Out *', 'US$271,553.25'),
            jackpot=observation('Attendant Paid Jackpots *', 'US$8,485.00'),
        )], 1)
        self.assertEqual(
            [data[field]['value'] for field in LABELS], ['336375.00', '271553.25', '8485.00'],
        )
        self.assertEqual(data['jackpot']['evidence'][0]['text'], 'US$8,485.00')

    def test_conflicts_missing_meters_and_wrong_labels_do_not_fill_values(self):
        data = reconcile_meters([
            photo(1, coin_in=observation('Coin In', '130.00'),
                  jackpot=observation('Attendant Paid Cancelled Credits', '0.03')),
            photo(2, coin_in=observation('Coin In', '138.00')),
        ], 2)
        self.assertEqual([data[field]['status'] for field in LABELS], ['conflict', 'missing', 'unclear'])
        self.assertTrue(all(result['value'] is None for result in data.values()))

    def test_physical_meters_and_cancelled_credits_are_not_aliases(self):
        data = reconcile_meters([photo(
            1,
            coin_in=observation('PHYSICAL COINS IN', '2'),
            coin_out=observation('PHYSICAL COINS OUT', '1882988'),
            jackpot=observation('CANCELLED CREDITS', '0'),
        )], 1)
        self.assertTrue(all(result['status'] == 'unclear' for result in data.values()))
        self.assertTrue(all(result['value'] is None for result in data.values()))

    def test_amount_validation(self):
        for literal, expected in {
            'C$ 1.234,50': '1234.50', 'US$0.00': '0.00', '0': '0.00',
            '1,234': None, '1,2,3': None, '12.3456': None, '100000000.00': None,
            '1e3': None, '-1.00': None,
        }.items():
            with self.subTest(literal=literal):
                self.assertEqual(parse_meter_amount(literal), expected)

    @override_settings(OPENAI_API_KEY='test-key')
    @patch('audits.meter_vision.OpenAI')
    def test_incomplete_provider_result_is_not_used(self, client):
        create = client.return_value.chat.completions.create
        create.return_value.choices = [SimpleNamespace(
            finish_reason='length', message=SimpleNamespace(content=json.dumps({'photos': [photo(1)]}))
        )]
        with self.assertRaises(ValueError):
            extract_meters([], 1)


class MeterExtractionAPITests(APITestCase):
    url = '/api/audits/lecturas/extract-meters/'

    def setUp(self):
        self.auditor = User.objects.create_user(username='auditor')
        sala = Sala.objects.create(nombre='Centro')
        self.machine = Tragamonedas.objects.create(
            sala=sala, tipo_maquina=TipoMaquina.objects.create(nombre='Máquina'), numero_maquina='01',
        )
        self.client.force_authenticate(self.auditor)
        self.cache_settings = override_settings(CACHES={
            'default': {'BACKEND': 'django.core.cache.backends.dummy.DummyCache'}
        })
        self.cache_settings.enable()
        self.addCleanup(self.cache_settings.disable)

    @override_settings(OPENAI_API_KEY='test-key')
    @patch('audits.meter_vision.OpenAI')
    def test_authorized_multipart_returns_suggestions_without_creating_reading(self, provider):
        create = provider.return_value.chat.completions.create
        create.return_value.choices = [SimpleNamespace(
            finish_reason='stop', message=SimpleNamespace(content=json.dumps({
                'photos': [photo(
                    1, coin_in=observation('COINS    IN', '11493741'),
                    coin_out=observation('COINS OUT', '10704597'),
                    jackpot=observation('JACKPOTS', '172000'),
                )],
            })),
        )]
        blocked = self.client.post(self.url, {'maquina': self.machine.id, 'uploaded_images': png_upload()})
        self.assertEqual(blocked.status_code, 400)
        provider.assert_not_called()
        AsignacionSalaUsuario.objects.create(sala=self.machine.sala, usuario=self.auditor)
        response = self.client.post(self.url, {'maquina': self.machine.id, 'uploaded_images': png_upload()})
        self.assertEqual(response.status_code, 200, response.data)
        counters = response.data['counters']
        self.assertEqual(
            [counters[field]['value'] for field in LABELS],
            ['11493741.00', '10704597.00', '172000.00'],
        )
        self.assertEqual(counters['coin_in']['evidence'][0]['label'], 'COINS    IN')
        sent = create.call_args.kwargs
        self.assertTrue(sent['response_format']['json_schema']['strict'])
        self.assertIn('COINS IN', sent['messages'][0]['content'])
        self.assertIn('COINS OUT', sent['messages'][0]['content'])
        self.assertEqual(sent['messages'][1]['content'][1]['image_url']['detail'], 'high')
        self.assertFalse(RegistroAuditoria.objects.exists())

    @override_settings(OPENAI_API_KEY='test-key')
    @patch('audits.views.extract_meters')
    def test_rejects_corrupt_images_before_provider_call(self, extract):
        AsignacionSalaUsuario.objects.create(sala=self.machine.sala, usuario=self.auditor)
        response = self.client.post(self.url, {
            'maquina': self.machine.id, 'uploaded_images': SimpleUploadedFile('broken.png', b'broken'),
        })
        self.assertEqual(response.status_code, 400)
        extract.assert_not_called()

    @override_settings(OPENAI_API_KEY='')
    def test_manual_capture_remains_available_without_provider(self):
        AsignacionSalaUsuario.objects.create(sala=self.machine.sala, usuario=self.auditor)
        body = {'maquina': self.machine.id, 'coin_in': '5', 'coin_out': '0', 'jackpot': '0'}
        self.assertEqual(self.client.post(self.url, {'maquina': self.machine.id}).status_code, 503)
        response = self.client.post('/api/audits/lecturas/', body)
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data['verificacion_humana'])

    def test_explicit_review_requires_evidence_and_is_reset_on_counter_edit(self):
        AsignacionSalaUsuario.objects.create(sala=self.machine.sala, usuario=self.auditor)
        body = {'maquina': self.machine.id, 'coin_in': '5', 'coin_out': '0', 'jackpot': '0',
                'contadores_revisados': 'true'}
        route = '/api/audits/lecturas/'
        self.assertEqual(self.client.post(route, body).status_code, 400)
        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            response = self.client.post(route, {**body, 'uploaded_images': png_upload()})
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(response.data['verificacion_humana'])
        edited = self.client.patch(f'{route}{response.data["id"]}/', {'coin_in': '6'})
        self.assertEqual(edited.status_code, 200)
        self.assertFalse(edited.data['verificacion_humana'])
