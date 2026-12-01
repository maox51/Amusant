from rest_framework import serializers
from .models import RegistroAuditoria, FotoAuditoria
from rooms.models import Tragamonedas
from rooms.access import accessible_rooms

class FotoAuditoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = FotoAuditoria
        fields = [ 'id', 'imgen', 'fecha_subida']

class RegistroAuditoriaSerializer(serializers.ModelSerializer):
    fotos = FotoAuditoriaSerializer(many=True, read_only=True)
    
    maquina_codigo = serializers.CharField(source='maquina.numero_maquina', read_only=True)
    encargado_username = serializers.CharField(source='usuario.username', read_only=True)

    class Meta:
        model = RegistroAuditoria
        fields = [
            'id',
            'maquina',
            'maquina_codigo',
            'usuario',
            'encargado_username',
            'fecha_hora',
            'coin_in',
            'coin_out',
            'jackpot',
            'fotos',
            'verificacion_humana',
        ]

        read_only_fields = ['usuario', 'verificacion_humana']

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
