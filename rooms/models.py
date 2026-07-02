from django.db import models

# Create your models here.
class Sala(models.Model):
    nombre = models.CharField(max_length=100, unique=True, help_text="Nombre de la sala")
    ubicacion = models.CharField(max_length=200, blank=True, null=True, help_text="Ubicación de la sala")
    descripcion = models.TextField(blank=True, null=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Sala"
        verbose_name_plural = "Salas"
        ordering = ['nombre']

    def __str__(self):
        return self.nombre
    
class TipoMaquina(models.Model):
    nombre = models.CharField(max_length=100, unique=True, help_text="Multijuego, poker")
    descripcion = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Tipo de Máquina"
        verbose_name_plural = "Tipos de Máquinas"
        ordering = ['nombre']

    def __str__(self):
        return self.nombre
    
class Tragamonedas(models.Model):
    ESTADO_CHOICES = [
        ('ACTIVO', 'Activo'),
        ('INACTIVO', 'Inactivo'),
        ('MANTENIMIENTO', 'Mantenimiento'),
    ]

    numero_maquina = models.CharField(
        max_length=50,
        unique=True,
        help_text="Identificador de la máquina tragamonedas"
    )

    tipo_maquina = models.ForeignKey(
        TipoMaquina,
        on_delete=models.PROTECT,
        related_name='maquinas',
        help_text="Tipo de juego de la máquina tragamonedas"
    )

    sala = models.ForeignKey(
        Sala,
        on_delete=models.CASCADE,
        related_name='maquinas',
        help_text="Sala donde se encuentra la máquina tragamoneda"
    )
    estado = models.CharField(
        max_length=20,
        choices=ESTADO_CHOICES,
        default='ACTIVO',
    )
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Tragamonedas"
        verbose_name_plural = "Tragamonedas"
        ordering = ['numero_maquina']

    def __str__(self):
        return f"{self.numero_maquina} - {self.tipo_maquina.nombre} - {self.sala.nombre}"