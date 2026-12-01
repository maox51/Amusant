from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from authentication.models import User
from .models import Sala, TipoMaquina, Tragamonedas

class TipoMaquinaSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoMaquina
        fields = ['id', 'nombre', 'descripcion']

class SalaSerializer(serializers.ModelSerializer):

    #field calculated at runtime
    total_maquinas = serializers.IntegerField(read_only=True, default=0)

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


class SalaImportSerializer(SalaSerializer):
    def get_fields(self):
        fields = super().get_fields()
        name = fields['nombre']
        name.validators = [validator for validator in name.validators if not isinstance(validator, UniqueValidator)]
        return fields


class SalaAdminSerializer(SalaSerializer):
    asignaciones_usuarios = serializers.SlugRelatedField(
        many=True, read_only=True, slug_field='usuario_id'
    )

    class Meta(SalaSerializer.Meta):
        fields = [*SalaSerializer.Meta.fields, 'asignaciones_usuarios']


class RoomAssignmentsSerializer(serializers.Serializer):
    user_ids = serializers.ListField(child=serializers.IntegerField(min_value=1, max_value=2**63 - 1))
    previous_user_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1, max_value=2**63 - 1), required=False
    )

    def validate_user_ids(self, value):
        requested = set(value)
        existing = self.context['existing']
        eligible = set(User.objects.filter(
            id__in=requested - existing, role__iexact=User.AUDITOR, is_active=True
        ).values_list('id', flat=True))
        if requested - existing - eligible:
            raise serializers.ValidationError("Solo se pueden agregar auditores activos.")
        return requested
