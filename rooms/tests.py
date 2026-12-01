from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from authentication.models import User
from .models import AsignacionSalaUsuario, Sala, TipoMaquina, Tragamonedas


class RoomWorkflowTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='admin', role=User.ADMIN)
        self.auditor = User.objects.create_user(username='auditor')
        self.other = User.objects.create_user(username='other')
        self.inactive = User.objects.create_user(username='inactive', is_active=False)
        self.client.force_authenticate(self.admin)

    def create_inventory(self):
        room = self.client.post('/api/rooms/admin-rooms/', {'nombre': 'Centro'})
        self.assertEqual(room.status_code, 201, room.data)
        self.assertEqual(room.data['total_maquinas'], 0)
        machine_type = self.client.post('/api/rooms/tipo_maquinas/', {'nombre': 'Póker'})
        self.assertEqual(machine_type.status_code, 201, machine_type.data)
        machine = self.client.post('/api/rooms/maquinas/', {
            'numero_maquina': 'A-01', 'sala': room.data['id'], 'tipo_maquina': machine_type.data['id'],
        })
        self.assertEqual(machine.status_code, 201, machine.data)
        return room.data['id'], machine_type.data['id'], machine.data['id']

    def test_admin_workflow_and_revocation(self):
        room, type_id, machine = self.create_inventory()
        assignments = f'/api/rooms/admin-rooms/{room}/assign-users/'
        self.assertEqual(self.client.post(assignments, {
            'user_ids': [self.auditor.id, self.auditor.id], 'previous_user_ids': [],
        }, format='json').status_code, 200)
        detail = self.client.get(f'/api/rooms/admin-rooms/{room}/').data
        self.assertEqual(detail['total_maquinas'], 1)
        self.assertEqual(detail['asignaciones_usuarios'], [self.auditor.id])

        self.assertEqual(self.client.delete(f'/api/rooms/tipo_maquinas/{type_id}/').status_code, 409)
        self.client.force_authenticate(self.auditor)
        self.assertEqual(self.client.get('/api/rooms/salas/').data[0]['id'], room)
        self.assertEqual(self.client.get('/api/rooms/maquinas/').data[0]['id'], machine)
        self.assertEqual(self.client.get('/api/rooms/admin-rooms/').status_code, 403)
        for route in ('salas', 'tipo_maquinas', 'maquinas'):
            self.assertEqual(self.client.post(f'/api/rooms/{route}/', {}).status_code, 403)
        self.assertEqual(self.client.patch(f'/api/rooms/maquinas/{machine}/', {
            'estado': 'INACTIVO'
        }).status_code, 403)
        self.assertEqual(self.client.post(assignments, {'user_ids': []}, format='json').status_code, 403)

        reading = {'maquina': machine, 'coin_in': 20, 'coin_out': 10, 'jackpot': 0}
        capture = self.client.post('/api/audits/lecturas/', reading, format='json')
        self.assertEqual(capture.status_code, 201, capture.data)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post(assignments, {
            'user_ids': [], 'previous_user_ids': [self.auditor.id],
        }, format='json').status_code, 200)
        self.client.force_authenticate(self.auditor)
        self.assertEqual(self.client.get('/api/rooms/salas/').data, [])
        self.assertEqual(self.client.get(f'/api/rooms/maquinas/{machine}/').status_code, 404)
        self.assertEqual(self.client.get(f'/api/audits/lecturas/{capture.data["id"]}/').status_code, 404)
        self.assertEqual(self.client.post('/api/audits/lecturas/', reading, format='json').status_code, 400)

    def test_invalid_and_stale_assignments_preserve_existing_access(self):
        room = Sala.objects.create(nombre='Centro')
        AsignacionSalaUsuario.objects.create(sala=room, usuario=self.auditor)
        url = f'/api/rooms/admin-rooms/{room.id}/assign-users/'
        for data in ({}, {'user_ids': [self.admin.id]}, {'user_ids': [self.inactive.id]},
                     {'user_ids': [9999]}, {'user_ids': ['invalid']}):
            self.assertEqual(self.client.post(url, data, format='json').status_code, 400)
        self.assertEqual(self.client.post(url, {
            'user_ids': [self.other.id], 'previous_user_ids': [],
        }, format='json').status_code, 409)
        self.assertEqual(list(room.asignaciones_usuarios.values_list('usuario_id', flat=True)), [self.auditor.id])

    def test_csv_updates_existing_rooms_and_rejects_invalid_batch(self):
        Sala.objects.create(nombre='Centro', ubicacion='Anterior')
        route = '/api/rooms/admin-rooms/import-csv/'
        valid = SimpleUploadedFile('salas.csv', b'nombre,ubicacion\nCentro,Nueva\nNorte,Otra\n')
        self.assertEqual(self.client.post(route, {'file': valid}).status_code, 201)
        self.assertEqual(Sala.objects.get(nombre='Centro').ubicacion, 'Nueva')
        invalid = SimpleUploadedFile('salas.csv', b'nombre,ubicacion\nSur,Otra\n,Sin nombre\n')
        self.assertEqual(self.client.post(route, {'file': invalid}).status_code, 400)
        self.assertFalse(Sala.objects.filter(nombre='Sur').exists())

    def test_reading_only_accepts_active_machines(self):
        room = Sala.objects.create(nombre='Centro')
        AsignacionSalaUsuario.objects.create(sala=room, usuario=self.auditor)
        machine_type = TipoMaquina.objects.create(nombre='Póker')
        self.client.force_authenticate(self.auditor)
        for state in ('INACTIVO', 'MANTENIMIENTO'):
            machine = Tragamonedas.objects.create(
                sala=room, tipo_maquina=machine_type, numero_maquina=state[:3], estado=state
            )
            self.assertEqual(self.client.post('/api/audits/lecturas/', {
                'maquina': machine.id,
            }, format='json').status_code, 400)
