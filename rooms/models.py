from django.db import models
from django.conf import settings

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
        max_length=10,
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
        constraints = [
            models.UniqueConstraint(
                fields=['sala', 'numero_maquina'], 
                name='unique_maquina_por_sala'
            )
        ]

        verbose_name = "Tragamonedas"
        verbose_name_plural = "Tragamonedas"
        ordering = ['numero_maquina']

    def __str__(self):
        return f"{self.numero_maquina} - {self.tipo_maquina.nombre} - {self.sala.nombre}"
    
class AsignacionSalaUsuario(models.Model):
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='asignaciones_sala',
        help_text="Usuario asignado a la sala"
    )
    sala = models.ForeignKey(
        Sala,
        on_delete=models.CASCADE,
        related_name='asignaciones_usuarios',
        help_text="Sala a la que tiene acceso el usuario",
    )
    fecha_asignacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Asignación de Sala a Usuario"
        verbose_name_plural = "Asignaciones de Salas a Usuarios"
        unique_together = ('usuario', 'sala')
        ordering = ['-fecha_asignacion']

    def __str__(self):
        return f"{self.usuario.username} asignado a {self.sala.nombre}"