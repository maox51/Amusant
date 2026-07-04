from django.db import models
from django.conf import settings
from rooms.models import Tragamonedas

# Create your models here.
#Main table where counter records and photographic evidence will be stored
class RegistroAuditoria(models.Model):
    maquina = models.ForeignKey(
        Tragamonedas,
        on_delete=models.PROTECT,
        related_name='auditorias',
        help_text="Máquina tragamonedas asociada a la que se le toma contadores"
    )
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='auditorias_realizadas',
        help_text="Usuario que capturó la información"
    )
    fecha_hora = models.DateTimeField(
        auto_now_add=True,
        help_text= "Fecha y hora en que se tomaron los contadores"
    )

    #photographic evidence
    fotografia = models.ImageField(
        upload_to='auditorias/fotos/%Y/%m/%d/',
        help_text="Ruta de la fotografía almacenada en el servidor"
    )

    coin_in = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
        
    coin_out = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
        
    jackpot = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    #AI quality control and transparency
    raw_ai_response = models.JSONField(
        blank=True,
        null=True,
        help_text="Respuesta cruda de la IA para control de calidad y transparencia"
    )
    verificacion_humana = models.BooleanField(
        default=False,
        help_text="Indica si la verificación humana fue realizada"
    )

    class Meta:
        verbose_name = "Registro de Auditoría"
        verbose_name_plural = "Registros de Auditoría"
        ordering = ['-fecha_hora']

    def __str__(self):
        return f"Auditoría de #{self.id} - Máquina: {self.maquina.numero_maquina}  {self.fecha_hora.strftime('%Y-%m-%d %H:%M:%S')}"
