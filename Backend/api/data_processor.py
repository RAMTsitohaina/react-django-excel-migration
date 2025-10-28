import pandas as pd
import numpy as np
from django.db import connection, transaction
from django.core.exceptions import ValidationError
from sqlalchemy import create_engine, MetaData, Table, Column, Integer, String, Float, Boolean, DateTime, Text
from sqlalchemy.sql import text
from sqlalchemy.types import TypeDecorator, VARCHAR
import os
from decouple import config
import re
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class DataProcessor:
    def __init__(self):
        self.engine = self._create_engine()
        self.metadata = MetaData()

    def _create_engine(self):
        """
            DESC : Création d'engine SQLALCHEMY à partir de la configuration de la base de données Django
        """
        db_config = {
            'database': config('DB_NAME'),
            'user': config('DB_USER'),
            'password':config('DB_PWD'),
            'host':config('DB_HOST'),
            'port':config('DB_PORT'),
        }

        connection_string = f"postgresql://{db_config['user']}:{db_config['password']}@{db_config['host']}:{db_config['port']}/{db_config['database']}"
        return create_engine(connection_string)
    
    def read_file(self, file_path):
        """
            DESC : Lecture du fichier CSV ou Excel et retourne un DataFrame
        """
        try:
            if file_path.lower().endswith('.csv'):
                for encoding in ['utf-8', 'latin-1', 'cp1252']:
                    try:
                        df = pd.read_csv(file_path, encoding=encoding)
                        break
                    except UnicodeDecodeError:
                        continue
                else:
                    raise ValueError("Impossible de décoder le fichier CSV")
            elif file_path.lower().endswith(('.xlsx', '.xls')):
                df = pd.read_excel(file_path)
            else :
                raise ValueError("Format du fichier non supporté")
            
            df.columns = [self._clean_column_name(col) for col in df.columns]
            return df
        except Exception as e:
            logger.error(f"Erreur lors de la lecture du fichier {file_path}: {str(e)}")
            raise

    def _clean_column_name(self, name):
        """
            DESC : Nettoyage de la colonne pour être compatible avec la base de données
        """
        name = str(name)
        # Remplacer les espaces et charactère spéciaux en _
        name = re.sub(r'[^\w]', '_', name)
        # Remplacer les _ consécutive en _
        name = re.sub(r'_+', '_', name)
        # Enlever les _ qui sont au début ou à la fin
        name = name.strip('_')
        if name and name[0].isdigit():
            name = 'col_' + name
        if not name:
            name = 'unnamed_column'
        return name.lower()
    
    def infer_column_types(self, df):
        """
            DESC : Décuction du type de colonne
        """
        column_type = {}
        for col in df.columns:
            series = df[col].dropna()
            
            if series.empty:
                column_type[col] = 'TEXT'
                continue

            if pd.api.types.is_datetime64_any_dtype(series):
                column_type[col] = 'TIMESTAMP'
                continue

            if pd.api.types.is_bool_dtype(series):
                column_type[col] = 'BOOLEAN'
                continue

            if pd.api.types.is_numeric_dtype(series):
                if series.dtype in ['int64', 'int32', 'int16', 'int8']:
                    max_val = series.max()
                    min_val = series.min()

                    if min_val >= -2147483648 and max_val <= 2147483647:
                        column_type[col] = 'INTEGER'
                    else:
                        column_type[col] = 'BIGINT'
                else:
                    column_type[col] = 'DOUBLE PRECISION'
                continue

            if pd.api.types.is_string_dtype(series) or pd.api.types.is_object_dtype(series):
                max_length = series.astype(str).str.len().max()
                if max_length <= 255:
                    column_type[col] = f'VARCHAR({max_length + 50})'
                else:
                    column_type[col] = 'TEXT'
                continue    
            
            column_type[col] = 'TEXT'
        
        return column_type

    def create_table(self, table_name, column_types):
        """
            DESC : Création de la table
        """
        try:
            drop_sql = f'DROP TABLE IF EXISTS "{table_name}" CASCADE'

            columns_sql = []
            for col_name, col_type in column_types.items():
                columns_sql.append(f'"{col_name}" {col_type}')
            
            create_sql = f'''
                CREATE TABLE "{table_name}"(
                    id SERIAL PRIMARY KEY,
                    {", ".join(columns_sql)},
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            '''

            with self.engine.connect() as conn:
                with conn.begin():
                    conn.execute(text(drop_sql))
                    conn.execute(text(create_sql))
            
            logger.info(f"La table {table_name} a été créer avec succès")
            return True

        except Exception as e:
            logger.error(f"Erreur lors de la création de la table {table_name}: {str(e)}")
            raise

    def insert_data(self, df, table_name, job_instance = None):
        """
            DESC : Insertion des données dans la table
        """
        try:
            total_rows = len(df)
            batch_size = 1000

            if job_instance:
                job_instance.rows_total = total_rows
                job_instance.save()
            
            for i in range(0, total_rows, batch_size):
                batch_df = df.iloc[i:i + batch_size].copy()

                batch_df = self._clean_data(batch_df)

                batch_df.to_sql(
                    table_name,
                    con=self.engine,
                    if_exists='append',
                    index=False,
                    method='multi'
                )

                if job_instance:
                    job_instance.rows_processed = min(i + batch_size, total_rows)
                    job_instance.save()
                
                logger.info(f"Processed {min(i + batch_size, total_rows)}/{total_rows} rows")

            return True

        except Exception as e:
            logger.error(f"Erreur lors de l'insertion des données dans la table {table_name}: {str(e)}")
            raise

    def _clean_data(self, df):
        """
            DESC : Nettoyer les données dans le dataframe pour l'insertion dans la base
        """
        df_clean = df.copy()

        # Remplacer Nan par None pour gérer les Null
        df_clean = df_clean.where(pd.notnull(df_clean), None)

        # Gérer les valeurs infinis
        df_clean = df_clean.replace([np.inf, -np.inf], None)

        # Nettoie les colonnes String
        for col in df_clean.columns:
            if df_clean[col].dtype == 'object':
                # Convertir en String et Nettoie
                df_clean[col] = df_clean[col].astype('str')
                df_clean[col] = df_clean[col].replace('nan', None)
                df_clean[col] = df_clean[col].replace('None', None)

        return df_clean
    
    def get_table_info(self, table_name):
        """
            DESC : Récupérer les informations de la table
        """
        try:
            query = f"""
                SELECT 
                    column_name, 
                    data_type, 
                    is_nullable,
                    column_default
                FROM information_schema.columns 
                WHERE table_name = '{table_name}'
                ORDER BY ordinal_position
            """

            with self.engine.connect() as conn:
                result = conn.execute(text(query))
                columns = result.fetchall()

                return [
                    {
                        'name': col[0],
                        'type': col[1],
                        'nullable': col[2] == 'YES',
                        'default': col[3]
                    }
                    for col in columns
                ]
        
        except Exception as e:
            logger.error(f"Erreur lors de la récupération de la table {table_name}: {str(e)}")
            return []
        
    def list_tables(self):
        """
            DESC : Liste tous les tables créés par l'utilisateur
        """
        try:
            query = f"""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_type = 'BASE TABLE'
                AND table_name NOT LIKE 'django_%'
                AND table_name NOT LIKE 'auth_%'
                ORDER BY table_name
            """

            with self.engine.connect() as conn:
                result = conn.execute(text(query))
                tables = result.fetchall()
                return [table[0] for table in tables]
        
        except Exception as e:
            logger.error(f"Erreur pour lister les tables: {str(e)}")
            return []
        
    def process_file(self, file_path, table_name, job_instance=None):
        """
            DESC : Assemblage des éléments pour le processus de lecture et d'insertion dans la base
        """
        try:
            # Lectur du fichier
            df = self.read_file(file_path)
            
            # Déduction du type de colonne
            column_types = self.infer_column_types(df)
            
            # Création de la table
            self.create_table(table_name, column_types)
            
            # Insertion des données
            self.insert_data(df, table_name, job_instance)
            
            schema_info = {
                'columns': column_types,
                'row_count': len(df),
                'created_at': datetime.now().isoformat()
            }
            
            return {
                'success': True,
                'rows_processed': len(df),
                'schema': schema_info
            }
            
        except Exception as e:
            logger.error(f"Erreur lors du processus pour le fichier {file_path}: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }