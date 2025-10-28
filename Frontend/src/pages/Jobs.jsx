import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import { 
  Eye, 
  Trash2, 
  RefreshCw, 
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  Activity,
  FileSpreadsheet
} from 'lucide-react';
import toast from 'react-hot-toast';
import { migrationAPI } from '../services/api';

const Jobs = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data: jobs, isLoading, error, refetch } = useQuery(
    'jobs',
    migrationAPI.getJobs,
    {
      refetchInterval: 5000, // Refresh every 5 seconds
    }
  );

  const deleteMutation = useMutation(migrationAPI.deleteJob, {
    onSuccess: () => {
      toast.success('Job deleted successfully');
      queryClient.invalidateQueries('jobs');
      queryClient.invalidateQueries('dashboardStats');
    },
    onError: (error) => {
      toast.error('Failed to delete job');
    },
  });

  const handleDelete = (id, filename) => {
    if (window.confirm(`Are you sure you want to delete the job for "${filename}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-success-100 text-success-800 border-success-200';
      case 'failed':
        return 'bg-error-100 text-error-800 border-error-200';
      case 'processing':
        return 'bg-warning-100 text-warning-800 border-warning-200';
      case 'pending':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      case 'failed':
        return <XCircle className="h-4 w-4" />;
      case 'processing':
        return <Activity className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const filteredJobs = jobs?.data?.filter(job => 
    statusFilter === 'all' || job.status === statusFilter
  ) || [];

  const statusCounts = jobs?.data?.reduce((acc, job) => {
    acc[job.status] = (acc[job.status] || 0) + 1;
    return acc;
  }, {}) || {};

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
          <XCircle className="h-5 w-5 text-error-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-error-800">
              Error loading jobs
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
          <h1 className="text-2xl font-bold text-gray-900">Migration Jobs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage your data migration jobs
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

      {/* Status Filter */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">Filter:</span>
        </div>
        <div className="flex space-x-2">
          {[
            { key: 'all', label: `All (${jobs?.data?.length || 0})` },
            { key: 'pending', label: `Pending (${statusCounts.pending || 0})` },
            { key: 'processing', label: `Processing (${statusCounts.processing || 0})` },
            { key: 'completed', label: `Completed (${statusCounts.completed || 0})` },
            { key: 'failed', label: `Failed (${statusCounts.failed || 0})` },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                statusFilter === key
                  ? 'bg-primary-100 text-primary-800 border border-primary-200'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs List */}
      {filteredJobs.length === 0 ? (
        <div className="card p-8 text-center">
          <FileSpreadsheet className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {statusFilter === 'all' ? 'No jobs found' : `No ${statusFilter} jobs`}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {statusFilter === 'all' 
              ? 'Get started by uploading your first file.'
              : `No jobs with ${statusFilter} status.`
            }
          </p>
          {statusFilter === 'all' && (
            <div className="mt-6">
              <Link
                to="/upload"
                className="btn btn-primary px-4 py-2"
              >
                Upload File
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    File & Table
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {job.filename}
                        </div>
                        <div className="text-sm text-gray-500">
                          → {job.table_name}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(job.status)}`}>
                        {getStatusIcon(job.status)}
                        <span className="ml-1">{job.status}</span>
                      </span>
                      {job.error_message && (
                        <div className="text-xs text-error-600 mt-1 max-w-xs truncate">
                          {job.error_message}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {job.status === 'processing' && job.rows_total > 0 ? (
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>{job.progress}%</span>
                            <span>{job.rows_processed}/{job.rows_total}</span>
                          </div>
                          <div className="progress-bar">
                            <div 
                              className="progress-fill h-2" 
                              style={{ width: `${job.progress}%` }}
                            ></div>
                          </div>
                        </div>
                      ) : job.status === 'completed' ? (
                        <div className="text-sm text-gray-900">
                          {job.rows_processed.toLocaleString()} rows
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">-</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(job.created_at).toLocaleDateString()} <br />
                      {new Date(job.created_at).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(job.id, job.filename)}
                          className="text-error-600 hover:text-error-900"
                          disabled={deleteMutation.isLoading}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs;