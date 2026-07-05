from rest_framework import serializers
from .models import Sala, TipoMaquina, Tragamonedas

class TipoMaquinaSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoMaquina
        fields = ['id', 'nombre', 'descripcion']

class SalaSerializer(serializers.ModelSerializer):

    #field calculated at runtime
    total_maquinas = serializers.IntegerField(read_only=True)

    class Meta:
        model = Sala
        fields = ['id', 'nombre', 'ubicacion', 'descripcion', 'total_maquinas', 'fecha_creacion']

class TragamonedasSerializer(serializers.ModelSerializer):
    tipo_maquina_detalle = TipoMaquinaSerializer(source='tipo_maquina', read_only=True)
    sala_nombre = serializers.CharField(source='sala.nombre', read_only=True)

    class Meta:
        model = Tragamonedas
        fields = [
            'id',
            'numero_maquina',
            'tipo_maquina',
            'tipo_maquina_detalle',
            'sala',
            'sala_nombre',
            'estado',
        ]
