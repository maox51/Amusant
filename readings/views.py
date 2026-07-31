# readings/views.py
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Lectura
from .serializers import LecturaSerializer
from .services import OpenAIVisionService

class LecturaViewSet(viewsets.ModelViewSet):
    queryset = Lectura.objects.all()
    serializer_class = LecturaSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        # Asigna automáticamente el usuario logueado como el auditor
        serializer.save(auditado_por=self.request.user)


class ProcessMeterImageView(APIView):
    """
    Endpoint que recibe una imagen en Base64 desde React,
    la envía a GPT-4o y devuelve los valores extraídos.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        base64_image = request.data.get('base64_image')
        
        if not base64_image:
            return Response(
                {"detail": "Se requiere la imagen en base64 en el cuerpo de la petición."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            vision_service = OpenAIVisionService()
            resultado = vision_service.analyze_meter_image(base64_image)
            
            # OpenAI retornará el JSON exacto validado por el schema
            return Response(resultado, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {"detail": f"Error en el servicio de IA: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )