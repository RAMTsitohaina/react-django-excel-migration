from django.contrib import admin
from .models import MigrationJob, TableSchema, MigrationHistory

@admin.register(MigrationJob)
class MigrationJobAdmin(admin.ModelAdmin):
    list_display = ['filename', 'table_name', 'status', 'rows_processed', 'rows_total', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['filename', 'table_name']
    readonly_fields = ['id', 'created_at', 'updated_at']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related()

@admin.register(TableSchema)
class TableSchemaAdmin(admin.ModelAdmin):
    list_display = ['table_name', 'created_at']
    search_fields = ['table_name']
    readonly_fields = ['created_at']

@admin.register(MigrationHistory)
class MigrationHistoryAdmin(admin.ModelAdmin):
    list_display = ['job', 'timestamp', 'is_error', 'message_preview']
    list_filter = ['is_error', 'timestamp']
    search_fields = ['job__filename', 'message']
    readonly_fields = ['timestamp']
    
    def message_preview(self, obj):
        return obj.message[:100] + '...' if len(obj.message) > 100 else obj.message
    message_preview.short_description = 'Message Preview'
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('job')