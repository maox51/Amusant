from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count
from .models import Sala, TipoMaquina, Tragamonedas
from .serializers import SalaSerializer, TipoMaquinaSerializer, TragamonedasSerializer

# Create your views here.
class SalaViewSet(viewsets.ModelViewSet):
    #requires jwt token
    permission_classes = [IsAuthenticated]
    serializer_class = SalaSerializer

    def get_queryset(self):
        return Sala.objects.annotate(total_maquinas=Count('tragamonedas')).order_by('id')
    
class TipoMaquinaViewSet(viewsets.ModelViewSet):
    #requires jwt token
    permission_classes = [IsAuthenticated]
    serializer_class = TipoMaquinaSerializer
    queryset = TipoMaquina.objects.all

class TragamonedasViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TragamonedasSerializer

    def get_queryset(self):
        queryset = Tragamonedas.objects.select_related('tipo_maquina', 'sala').all()

        sala_id = self.request.query_params.get('sala_id')
        if sala_id is not None:
            queryset = queryset.filter(sala_id=sala_id)

        return queryset
