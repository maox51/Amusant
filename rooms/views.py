from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count
from .models import Sala, TipoMaquina, Tragamonedas, AsignacionSalaUsuario
from .serializers import SalaSerializer, TipoMaquinaSerializer, TragamonedasSerializer

# Create your views here.
class SalaViewSet(viewsets.ModelViewSet):
    #requires jwt token
    permission_classes = [IsAuthenticated]
    serializer_class = SalaSerializer

    def get_queryset(self):
        
        user = self.request.user    #We captured the logged-in user

        user_role = user.role.upper() if user.role else ""

        #mis_asignaciones = AsignacionSalaUsuario.objects.filter(usuario=user)
        #print(f"--- DIAGNÓSTICO: Usuario '{user.username}' tiene {mis_asignaciones.count()} asignaciones en BD ---")

        queryset = Sala.objects.annotate(total_maquinas=Count('maquinas')).order_by('nombre')

        if user_role == 'ADMIN':
            return queryset
        
        elif user_role == 'AUDITOR':
            return queryset.filter(asignaciones_usuarios__usuario=user)
        
        return Sala.objects.none()  # Return an empty queryset for other roles
    

    
class TipoMaquinaViewSet(viewsets.ModelViewSet):
    #requires jwt token
    permission_classes = [IsAuthenticated]
    serializer_class = TipoMaquinaSerializer
    queryset = TipoMaquina.objects.all

class TragamonedasViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TragamonedasSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = Tragamonedas.objects.select_related('tipo_maquina', 'sala')

        sala_id = self.request.query_params.get('sala')
        if sala_id:
            queryset = queryset.filter(sala_id=sala_id)

        if user.role.upper() == 'ADMIN':
            return queryset

        salas_asignadas_ids = AsignacionSalaUsuario.objects.filter(
        ).values_list('sala_id', flat=True)

        # Retornamos únicamente las máquinas de esas salas
        return queryset.filter(sala_id__in=salas_asignadas_ids)
