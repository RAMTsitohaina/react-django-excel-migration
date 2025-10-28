from rest_framework import status, viewsets
from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.db import transaction
from django.shortcuts import get_object_or_404
import os
import threading
import logging

from .models import MigrationJob, TableSchema, MigrationHistory
from .serializers import (
    MigrationJobSerializer, 
    TableSchemaSerializer, 
    MigrationHistorySerializer,
    FileUploadSerializer
)
from .data_processor import DataProcessor

logger = logging.getLogger(__name__)

class MigrationJobViewSet(viewsets.ModelViewSet):
    queryset = MigrationJob.objects.all().order_by('-created_at')
    serializer_class = MigrationJobSerializer
    parser_classes = (MultiPartParser, FormParser)
    
    def create(self, request, *args, **kwargs):
        """
            DESC : Uploader le fichier et commencer le processus de migration
        """
        serializer = FileUploadSerializer(data=request.data)
        
        if serializer.is_valid():
            file = serializer.validated_data['file']
            table_name = serializer.validated_data['table_name']
            
            # Création de migration job
            job = MigrationJob.objects.create(
                filename=file.name,
                file=file,
                table_name=table_name,
                status='pending'
            )
            
            # Commencer le processus sur un Thread en Background
            thread = threading.Thread(
                target=self._process_migration,
                args=(job.id,)
            )
            thread.daemon = True
            thread.start()
            
            return Response(
                MigrationJobSerializer(job).data,
                status=status.HTTP_201_CREATED
            )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def _process_migration(self, job_id):
        """
            DESC : Processus de migration en arrière plan
        """
        try:
            job = MigrationJob.objects.get(id=job_id)
            job.status = 'processing'
            job.save()
            
            # Start
            MigrationHistory.objects.create(
                job=job,
                message=f"Commencer la migration de {job.filename} dans la table {job.table_name}"
            )
            
            # Process file
            processor = DataProcessor()
            file_path = job.file.path
            
            result = processor.process_file(
                file_path=file_path,
                table_name=job.table_name,
                job_instance=job
            )
            
            if result['success']:
                job.status = 'completed'
                job.rows_total = result['rows_processed']
                job.rows_processed = result['rows_processed']
                
                # Sauvegarder table schema
                TableSchema.objects.update_or_create(
                    table_name=job.table_name,
                    defaults={'columns_info': result['schema']}
                )
                
                MigrationHistory.objects.create(
                    job=job,
                    message=f"Migration terminer avec succès. {result['rows_processed']} ligne procéder."
                )
            else:
                job.status = 'failed'
                job.error_message = result['error']
                
                MigrationHistory.objects.create(
                    job=job,
                    message=f"Migration échoué: {result['error']}",
                    is_error=True
                )
            
            job.save()
            
        except Exception as e:
            logger.error(f"Erreur lors du processus de migration {job_id}: {str(e)}")
            try:
                job = MigrationJob.objects.get(id=job_id)
                job.status = 'failed'
                job.error_message = str(e)
                job.save()
                
                MigrationHistory.objects.create(
                    job=job,
                    message=f"Migration failed with exception: {str(e)}",
                    is_error=True
                )
            except:
                pass
    
    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        """
            DESC : Récupérer une historique de migration pour un job spécifique
        """
        job = self.get_object()
        history = job.history.all()
        serializer = MigrationHistorySerializer(history, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def status_summary(self, request):
        """
            DESC : Récupérer le résumé des status de migrations
        """
        from django.db.models import Count
        
        summary = MigrationJob.objects.values('status').annotate(
            count=Count('status')
        ).order_by('status')
        
        return Response(list(summary))

@api_view(['GET'])
def list_tables(request):
    """
        DESC : Liste toutes les tables dans la base de données
    """
    try:
        processor = DataProcessor()
        tables = processor.list_tables()
        
        # Récupérer les informations supplémentaire pour chaque table
        table_info = []
        for table_name in tables:
            try:
                schema = TableSchema.objects.get(table_name=table_name)
                columns_info = schema.columns_info
            except TableSchema.DoesNotExist:
                columns_info = processor.get_table_info(table_name)
            
            table_info.append({
                'name': table_name,
                'columns': columns_info
            })
        
        return Response(table_info)
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
def table_data(request, table_name):
    """
        DESC : Récupérer des échantillons de données dans la table
    """
    try:
        processor = DataProcessor()
        
        # Récupérer les infromations basique de la table
        columns = processor.get_table_info(table_name)
        
        if not columns:
            return Response(
                {'error': 'Table not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Récupérer les échantillons de déonnes (premier 100 lignes)
        from django.db import connection
        
        with connection.cursor() as cursor:
            cursor.execute(f'SELECT * FROM "{table_name}" LIMIT 100')
            rows = cursor.fetchall()
            
            # Récupérer les noms des colonnes
            column_names = [desc[0] for desc in cursor.description]
            
            # Convertir en une liste de dictionnaire
            data = []
            for row in rows:
                row_dict = {}
                for i, value in enumerate(row):
                    row_dict[column_names[i]] = value
                data.append(row_dict)
        
        return Response({
            'table_name': table_name,
            'columns': columns,
            'data': data,
            'sample_size': len(data)
        })
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['DELETE'])
def delete_table(request, table_name):
    """
        DESC : Supprimer la table
    """
    try:
        processor = DataProcessor()
        
        # Supprimer de la base
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute(f'DROP TABLE IF EXISTS "{table_name}" CASCADE')
        
        try:
            schema = TableSchema.objects.get(table_name=table_name)
            schema.delete()
        except TableSchema.DoesNotExist:
            pass
        
        return Response({'message': f'Table {table_name} deleted successfully'})
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
def dashboard_stats(request):
    """
        DESC : Récupérer les statistiques
    """
    try:
        from django.db.models import Count
        
        # Job statistics
        job_stats = MigrationJob.objects.values('status').annotate(
            count=Count('status')
        )
        
        # Total rows processed
        total_rows = sum(
            job.rows_processed for job in MigrationJob.objects.filter(status='completed')
        )
        
        # Table count
        processor = DataProcessor()
        table_count = len(processor.list_tables())
        
        # Recent jobs
        recent_jobs = MigrationJob.objects.order_by('-created_at')[:5]
        recent_jobs_data = MigrationJobSerializer(recent_jobs, many=True).data
        
        return Response({
            'job_stats': list(job_stats),
            'total_rows_processed': total_rows,
            'table_count': table_count,
            'recent_jobs': recent_jobs_data
        })
    
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )