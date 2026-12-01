from django.db import transaction
from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import RegistroAuditoria, FotoAuditoria
from rest_framework.permissions import IsAuthenticated
from rooms.access import accessible_rooms, is_administrator
from .serializers import RegistroAuditoriaSerializer

# Create your views here.
class LecturaMaquinaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    serializer_class = RegistroAuditoriaSerializer

    def get_queryset(self):
        user = self.request.user

        #A reading room attendant can only see their own uploaded reading history.
        queryset = RegistroAuditoria.objects.prefetch_related('fotos').select_related('maquina', 'usuario')

        if is_administrator(user):
            return queryset
        return queryset.filter(usuario=user, maquina__sala__in=accessible_rooms(user))
    
    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_survey = True
        serializer.is_valid(raise_exception=True)

        fotos_subidas = request.FILES.getlist('uploaded_images')

        lectura = serializer.save(usuario=request.user)

        fotos_a_crear = [
            FotoAuditoria(auditoria=lectura, imgen=foto) for foto in fotos_subidas
        ]
        if fotos_a_crear:
            FotoAuditoria.objects.bulk_create(fotos_a_crear)

        #Blank space where the function that will connect to the OpenAI API will go
        #
        #
        #

        headers = self.get_success_headers(serializer.data)
        return Response(
            RegistroAuditoriaSerializer(lectura).data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )