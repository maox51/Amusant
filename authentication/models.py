from django.contrib.auth.models import AbstractUser
from django.db import models

# Create your models here.
class User(AbstractUser):
    ADMIN = 'admin'
    AUDITOR = 'auditor'

    ROLE_CHOICES = [
        (ADMIN, 'Administrator'),
        (AUDITOR, 'field  Auditor'),
    ]

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default=AUDITOR,
        help_text="Determina los permisos y el flujo de pantallas del usuario"
        )

    def __str__(self):
        return f"{self.username} - {self.get_role_display()}"
