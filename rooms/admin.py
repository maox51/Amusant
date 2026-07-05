from django.contrib import admin
from .models import Sala, TipoMaquina, Tragamonedas, AsignacionSalaUsuario

# Register your models here.
@admin.register(Sala)
class SalaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'ubicacion', 'fecha_creacion')
    search_fields = ('nombre', 'ubicacion')

@admin.register(TipoMaquina)
class TipoMaquinaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'descripcion')
    search_fields = ('nombre',)

@admin.register(Tragamonedas)
class TragamonedasAdmin(admin.ModelAdmin):
    list_display = ('numero_maquina', 'tipo_maquina', 'sala', 'estado')
    list_filter = ('sala', 'tipo_maquina', 'estado')
    search_fields = ('numero_maquina',)

@admin.register(AsignacionSalaUsuario)
class AsignacionSalaUsuarioAdmin(admin.ModelAdmin):
    list_display = ('usuario', 'sala', 'fecha_asignacion')
    list_filter = ('sala',)
    search_fields = ('usuario__username', 'sala__nombre')

