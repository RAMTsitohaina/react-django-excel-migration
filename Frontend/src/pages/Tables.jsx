import React from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import { 
  Database, 
  Eye, 
  Trash2, 
  RefreshCw, 
  Table as TableIcon,
  AlertCircle,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';
import { tablesAPI } from '../services/api';

const Tables = () => {
  const queryClient = useQueryClient();

  const { data: tables, isLoading, error, refetch } = useQuery(
    'tables',
    tablesAPI.getTables
  );

  const deleteMutation = useMutation(tablesAPI.deleteTable, {
    onSuccess: (_, tableName) => {
      toast.success(`Table "${tableName}" deleted successfully`);
      queryClient.invalidateQueries('tables');
      queryClient.invalidateQueries('dashboardStats');
    },
    onError: (error) => {
      toast.error('Failed to delete table');
    },
  });

  const handleDelete = (tableName) => {
    if (window.confirm(`Are you sure you want to delete the table "${tableName}"? This action cannot be undone.`)) {
      deleteMutation.mutate(tableName);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-8 w-8"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-error-50 border border-error-200 rounded-md p-4">
        <div className="flex">
          <AlertCircle className="h-5 w-5 text-error-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-error-800">
              Error loading tables
            </h3>
            <p className="mt-2 text-sm text-error-700">
              {error.message}
            </p>
            <button
              onClick={() => refetch()}
              className="mt-2 text-sm text-error-600 hover:text-error-500"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Database Tables</h1>
          <p className="mt-1 text-sm text-gray-500">
            Browse and manage your migrated data tables
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="btn btn-secondary px-4 py-2 flex items-center space-x-2"
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tables List */}
      {!tables?.data || tables.data.length === 0 ? (
        <div className="card p-8 text-center">
          <Database className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No tables found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Upload some files to create database tables.
          </p>
          <div className="mt-6">
            <Link
              to="/upload"
              className="btn btn-primary px-4 py-2"
            >
              Upload File
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tables.data.map((table) => (
            <div key={table.name} className="card p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <TableIcon className="h-8 w-8 text-primary-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-medium text-gray-900 truncate">
                      {table.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {table?.columns?.columns ? Object.keys(table?.columns?.columns).length : table.columns?.length || 0} columns
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Link
                    to={`/tables/${table.name}`}
                    className="text-primary-600 hover:text-primary-700 p-1"
                    title="View table"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(table.name)}
                    className="text-error-600 hover:text-error-700 p-1"
                    title="Delete table"
                    disabled={deleteMutation.isLoading}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Column Information */}
              {table.columns && table.columns.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Columns:</h4>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {table.columns.slice(0, 5).map((column, index) => (
                      <div key={index} className="flex justify-between text-xs">
                        <span className="text-gray-600 truncate">
                          {column.name || column}
                        </span>
                        <span className="text-gray-400 ml-2">
                          {column.type || 'unknown'}
                        </span>
                      </div>
                    ))}
                    {table.columns.length > 5 && (
                      <div className="text-xs text-gray-400 italic">
                        +{table.columns.length - 5} more columns
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <Link
                  to={`/tables/${table.name}`}
                  className="btn btn-primary w-full px-4 py-2 text-sm"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Data
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table Summary */}
      {tables?.data && tables.data.length > 0 && (
        <div className="card p-6 bg-gray-50">
          <div className="flex items-center space-x-2 mb-4">
            <Database className="h-5 w-5 text-gray-600" />
            <h3 className="text-lg font-medium text-gray-900">Summary</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">
                {tables.data.length}
              </div>
              <div className="text-sm text-gray-500">Total Tables</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-success-600">
                {tables.data.reduce((acc, table) => acc + (table.columns?.length || 0), 0)}
              </div>
              <div className="text-sm text-gray-500">Total Columns</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-warning-600">
                {tables.data.filter(table => table.columns?.length > 10).length}
              </div>
              <div className="text-sm text-gray-500">Large Tables (10+ cols)</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tables;