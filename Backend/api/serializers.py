from rest_framework import serializers
from .models import MigrationJob, MigrationHistory, TableSchema

class MigrationJobSerializer(serializers.Serializer):
    """
        DESC : Serializer pour le modèle MigrationJob
    """
    file = serializers.FileField(write_only=True)
    progress = serializers.SerializerMethodField()

    class Meta:
        model = MigrationJob
        fields = ['id', 'filename', 'file', 'table_name', 'status', 'created_at',
                  'updated_at', 'rows_processed', 'rows_total', 'error_message', 'progress']
        read_only_fields = ['id', 'created_at', 'updated_at', 'rows_processed',
                            'rows_total', 'error_message']
        
    def get_progress (self, obj):
        if obj.rows_total > 0:
            return round((obj.rows_processed / obj.rows_total) * 100, 2)
        return 0
    
class TableSchemaSerializer(serializers.Serializer):
    """
        DESC : serializer pour le modèle TableSchema
    """
    class Meta:
        model = TableSchema
        fields = '__all__'

class MigrationHistorySerializer(serializers.Serializer):
    """
        DESC : Serializer pour le modèle MigrationHistory
    """
    class Meta:
        model = TableSchema
        fields = '__all__'

class FileUploadSerializer (serializers.Serializer):
    """
        DESC : Serializer pour gérer l'upload des fichiers. 
    """
    file = serializers.Field()
    table_name = serializers.CharField(max_length=255)

    def validate_file(self, value):
        if not str(value['file']).lower().endswith(('.csv', '.xlsx', '.xls')):
            raise serializers.ValidationError("Veuillez uploader un fichier Excel ou CSV")
        return value
    
    def validate_table_name(self,value):
        if not value['table_name'].replace('_', '').isalnum():
            raise serializers.ValidationError("Le nom d'une table ne peut contenir que des lettres, chiffres ou tirée bas")
        return value
    
    def to_internal_value(self, data):
        if self.validate_file(data) and self.validate_table_name(data):
            return data
        else :
            return False