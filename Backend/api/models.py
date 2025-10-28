from django.db import models
from django.contrib.auth.models import User
import uuid

class MigrationJob(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed')
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    filename = models.CharField(max_length=255)
    file = models.FileField(upload_to='uploads/')
    table_name = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now_add=True)
    rows_processed = models.IntegerField(default=0)
    rows_total = models.IntegerField(default=0)
    error_message = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.filename} - {self.table_name}"

class TableSchema(models.Model):
    table_name = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    columns_info = models.JSONField()

    def __str__(self):
        return self.table_name

class MigrationHistory(models.Model):
    """
        DESC : Modèle pour l'historique de migration
    """
    job = models.ForeignKey(MigrationJob, on_delete=models.CASCADE, related_name='history')
    timestamp = models.DateTimeField(auto_now_add=True)
    message = models.TextField()
    is_error = models.BooleanField(default=False)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.job.filename} - {self.timestamp}"