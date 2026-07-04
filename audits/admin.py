from django.contrib import admin
from .models import RegistroAuditoria

# Register your models here.
@admin.register(RegistroAuditoria)
class RegistroAuditoriaAdmin(admin.ModelAdmin):
    list_display = ('id', 'maquina', 'usuario', 'coin_in', 'coin_out', 'jackpot', 'verificacion_humana', 'fecha_hora')
    list_filter = ('verificacion_humana', 'fecha_hora', 'maquina__sala')
    search_fields = ('maquina__numero_maquina', 'usuario__username')
    readonly_fields = ('fecha_hora', 'raw_ai_response')
