# readings/models.py
from django.db import models
from django.conf import settings
from rooms.models import Tragamonedas

class Lectura(models.Model):
    tragamonedas = models.ForeignKey(
        Tragamonedas, 
        on_delete=models.CASCADE, 
        related_name='lecturas'
    )
    auditado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True
    )
    coin_in = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    coin_out = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    jackpot = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    fecha_lectura = models.DateTimeField(auto_now_add=True)
    observaciones = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Lectura"
        verbose_name_plural = "Lecturas"
        ordering = ['-fecha_lectura']

    def __str__(self):
        return f"Lectura {self.tragamonedas.numero_maquina} - {self.fecha_lectura.strftime('%d/%m/%Y %H:%M')}"