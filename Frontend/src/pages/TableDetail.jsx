import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  ArrowLeft, 
  Database, 
  Download, 
  RefreshCw,
  AlertCircle,
  Table as TableIcon,
  Info
} from 'lucide-react';
import { tablesAPI } from '../services/api';

const TableDetail = () => {
  const { name } = useParams();

  const { data: tableData, isLoading, error, refetch } = useQuery(
    ['tableData', name],
    () => tablesAPI.getTableData(name),
    {
      enabled: !!name
    }
  );

  const getColumnTypeColor = (type) => {
    if (type.includes('varchar') || type.includes('text') || type.includes('character')) {
      return 'bg-blue-100 text-blue-800';
    }
    if (type.includes('integer') || type.includes('bigint') || type.includes('smallint')) {
      return 'bg-green-100 text-green-800';
    }
    if (type.includes('numeric') || type.includes('decimal') || type.includes('double') || type.includes('real')) {
      return 'bg-purple-100 text-purple-800';
    }
    if (type.includes('boolean')) {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (type.includes('timestamp') || type.includes('date') || type.includes('time')) {
      return 'bg-pink-100 text-pink-800';
    }
    return 'bg-gray-100 text-gray-800';
  };

  const formatCellValue = (value, columnType) => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400 italic">null</span>;
    }
    
    if (typeof value === 'boolean') {
      return (
        <span className={`px-2 py-1 rounded text-xs ${value ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {value.toString()}
        </span>
      );
    }
    
    if (typeof value === 'string' && value.length > 50) {
      return (
        <span title={value} className="cursor-help">
          {value.substring(0, 50)}...
        </span>
      );
    }
    
    return value.toString();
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
              Error loading table data
            </h3>
            <p className="mt-2 text-sm text-error-700">
              {error.response?.data?.error || error.message}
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

  const table = tableData?.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link
          to="/tables"
          className="text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Database className="h-6 w-6 mr-2 text-primary-600" />
            {table?.table_name}
          </h1>
          <p className="text-gray-500">
            {table?.columns?.length} columns • {table?.sample_size} rows (sample)
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => refetch()}
            className="btn btn-secondary px-4 py-2 flex items-center space-x-2"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Table Schema */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <TableIcon className="h-5 w-5 mr-2" />
            Table Schema
          </h2>
        </div>
        
        {table?.columns && table.columns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Column Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nullable
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Default
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {table.columns.map((column, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {column.name}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getColumnTypeColor(column.type)}`}>
                        {column.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {column.nullable ? (
                        <span className="text-green-600">Yes</span>
                      ) : (
                        <span className="text-red-600">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {column.default ? (
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {column.default}
                        </code>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">No schema information available</p>
        )}
      </div>

      {/* Data Preview */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Info className="h-5 w-5 mr-2" />
            Data Preview
          </h2>
          {table?.sample_size > 0 && (
            <span className="text-sm text-gray-500">
              Showing first {table.sample_size} rows
            </span>
          )}
        </div>
        
        {table?.data && table.data.length > 0 ? (
          <div className="overflow-x-auto">
            <div className="max-h-96 overflow-y-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    {table.columns.map((column, index) => (
                      <th
                        key={index}
                        className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
                      >
                        {column.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {table.data.map((row, rowIndex) => (
                    <tr key={rowIndex} className="hover:bg-gray-50">
                      {table.columns.map((column, colIndex) => (
                        <td
                          key={colIndex}
                          className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap max-w-xs overflow-hidden"
                        >
                          {formatCellValue(row[column.name], column.type)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <Database className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No data available</h3>
            <p className="mt-1 text-sm text-gray-500">
              This table appears to be empty or data could not be loaded.
            </p>
          </div>
        )}
      </div>

      {/* Table Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 text-center">
          <div className="text-2xl font-bold text-primary-600">
            {table?.columns?.length || 0}
          </div>
          <div className="text-sm text-gray-500">Total Columns</div>
        </div>
        
        <div className="card p-6 text-center">
          <div className="text-2xl font-bold text-success-600">
            {table?.columns?.filter(col => !col.nullable).length || 0}
          </div>
          <div className="text-sm text-gray-500">Required Fields</div>
        </div>
        
        <div className="card p-6 text-center">
          <div className="text-2xl font-bold text-warning-600">
            {table?.sample_size || 0}
          </div>
          <div className="text-sm text-gray-500">Sample Rows</div>
        </div>
      </div>

      {/* Column Types Distribution */}
      <div className="card p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          Column Types Distribution
        </h2>
        
        {table?.columns && table.columns.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(
              table.columns.reduce((acc, col) => {
                const baseType = col.type.split('(')[0].toLowerCase();
                acc[baseType] = (acc[baseType] || 0) + 1;
                return acc;
              }, {})
            ).map(([type, count]) => (
              <div key={type} className="text-center p-3 border border-gray-200 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">
                  {count}
                </div>
                <div className="text-sm text-gray-500 capitalize">
                  {type.replace('_', ' ')}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center">No column information available</p>
        )}
      </div>

      {/* Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          Table Actions
        </h2>
        
        <div className="flex flex-wrap gap-3">
          <button
            className="btn btn-secondary px-4 py-2 flex items-center space-x-2"
            onClick={() => {
              // This would typically export data - placeholder for now
              alert('Export functionality would be implemented here');
            }}
          >
            <Download className="h-4 w-4" />
            <span>Export Data</span>
          </button>
          
          <Link
            to="/upload"
            className="btn btn-primary px-4 py-2"
          >
            Upload More Data
          </Link>
        </div>
        
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex">
            <Info className="h-5 w-5 text-blue-400 flex-shrink-0" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                About this table
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  This table was created from your uploaded file. The data types were automatically 
                  inferred from the content. You can use this data for analysis, reporting, or 
                  further processing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableDetail;