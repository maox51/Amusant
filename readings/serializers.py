# readings/serializers.py
from rest_framework import serializers
from .models import Lectura

class LecturaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lectura
        fields = '__all__'
        read_only_fields = ['auditado_por', 'fecha_lectura']