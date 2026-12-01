from decimal import Decimal

from rest_framework import serializers
from .models import RegistroAuditoria, FotoAuditoria
from rooms.models import Tragamonedas
from rooms.access import accessible_rooms

class FotoAuditoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = FotoAuditoria
        fields = [ 'id', 'imgen', 'fecha_subida']

class MachineScopeMixin:
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        if request is not None:
            fields['maquina'].queryset = Tragamonedas.objects.filter(
                sala__in=accessible_rooms(request.user)
            )
        return fields

    def validate_maquina(self, value):
        if value.estado != 'ACTIVO':
            raise serializers.ValidationError("Solo se pueden registrar lecturas en máquinas activas.")
        return value


class MeterPhotoSerializer(MachineScopeMixin, serializers.Serializer):
    maquina = serializers.PrimaryKeyRelatedField(queryset=Tragamonedas.objects.none())


class RegistroAuditoriaSerializer(MachineScopeMixin, serializers.ModelSerializer):
    contadores_revisados = serializers.BooleanField(write_only=True, required=False)

    fotos = FotoAuditoriaSerializer(many=True, read_only=True)
    
    sala_nombre = serializers.CharField(source='maquina.sala.nombre', read_only=True)
    maquina_codigo = serializers.CharField(source='maquina.numero_maquina', read_only=True)
    encargado_username = serializers.CharField(source='usuario.username', read_only=True)

    class Meta:
        model = RegistroAuditoria
        fields = [
            'id',
            'maquina',
            'maquina_codigo',
            'sala_nombre',
            'usuario',
            'encargado_username',
            'fecha_hora',
            'coin_in',
            'coin_out',
            'jackpot',
            'fotos',
            'verificacion_humana',
            'contadores_revisados',
        ]

        read_only_fields = ['usuario', 'verificacion_humana']
        extra_kwargs = {
            field: {'min_value': Decimal('0')} for field in ('coin_in', 'coin_out', 'jackpot')
        }
