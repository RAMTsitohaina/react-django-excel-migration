import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { 
  ArrowLeft, 
  FileSpreadsheet, 
  Database, 
  Calendar, 
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { migrationAPI } from '../services/api';

const JobDetail = () => {
  const { id } = useParams();

  const { data: job, isLoading: jobLoading, error: jobError, refetch: refetchJob } = useQuery(
    ['job', id],
    () => migrationAPI.getJob(id),
    {
      refetchInterval: (data) => {
        // Refetch every 2 seconds if job is processing
        return data?.data?.status === 'processing' ? 2000 : false;
      }
    }
  );

  const { data: history, isLoading: historyLoading, error: historyError } = useQuery(
    ['jobHistory', id],
    () => migrationAPI.getJobHistory(id),
    {
      enabled: !!id,
      refetchInterval: (data) => {
        // Refetch history if job is processing
        return job?.data?.status === 'processing' ? 3000 : false;
      }
    }
  );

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
        return <CheckCircle className="h-5 w-5" />;
      case 'failed':
        return <XCircle className="h-5 w-5" />;
      case 'processing':
        return <Activity className="h-5 w-5" />;
      case 'pending':
        return <Clock className="h-5 w-5" />;
      default:
        return <Clock className="h-5 w-5" />;
    }
  };

  if (jobLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-8 w-8"></div>
      </div>
    );
  }

  if (jobError) {
    return (
      <div className="bg-error-50 border border-error-200 rounded-md p-4">
        <div className="flex">
          <AlertCircle className="h-5 w-5 text-error-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-error-800">
              Error loading job details
            </h3>
            <p className="mt-2 text-sm text-error-700">
              {jobError.message}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const jobData = job?.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link
          to="/jobs"
          className="text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">
            Job Details
          </h1>
          <p className="text-gray-500">
            {jobData?.filename}
          </p>
        </div>
        <button
          onClick={() => refetchJob()}
          className="btn btn-secondary px-4 py-2 flex items-center space-x-2"
          disabled={jobLoading}
        >
          <RefreshCw className={`h-4 w-4 ${jobLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Job Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <div className="card p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Basic Information
            </h2>
            
            <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  <FileSpreadsheet className="h-4 w-4 inline mr-1" />
                  Filename
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {jobData?.filename}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  <Database className="h-4 w-4 inline mr-1" />
                  Table Name
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {jobData?.table_name}
                  {jobData?.status === 'completed' && (
                    <Link
                      to={`/tables/${jobData.table_name}`}
                      className="ml-2 text-primary-600 hover:text-primary-500 text-xs"
                    >
                      View Table →
                    </Link>
                  )}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Created
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(jobData?.created_at).toLocaleString()}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Updated
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(jobData?.updated_at).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>

          {/* Progress */}
          <div className="card p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Progress
            </h2>
            
            {jobData?.status === 'processing' && jobData.rows_total > 0 ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Processing rows...
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {jobData.progress}%
                  </span>
                </div>
                
                <div className="progress-bar">
                  <div 
                    className="progress-fill h-3" 
                    style={{ width: `${jobData.progress}%` }}
                  ></div>
                </div>
                
                <div className="flex justify-between text-sm text-gray-500">
                  <span>{jobData.rows_processed.toLocaleString()} processed</span>
                  <span>{jobData.rows_total.toLocaleString()} total</span>
                </div>
              </div>
            ) : jobData?.status === 'completed' ? (
              <div className="text-center py-4">
                <CheckCircle className="mx-auto h-12 w-12 text-success-500" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">
                  Migration Completed
                </h3>
                <p className="text-sm text-gray-500">
                  {jobData.rows_processed.toLocaleString()} rows processed successfully
                </p>
              </div>
            ) : jobData?.status === 'failed' ? (
              <div className="text-center py-4">
                <XCircle className="mx-auto h-12 w-12 text-error-500" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">
                  Migration Failed
                </h3>
                {jobData.error_message && (
                  <div className="mt-4 p-3 bg-error-50 border border-error-200 rounded-md">
                    <p className="text-sm text-error-700">
                      {jobData.error_message}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <Clock className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">
                  Job Pending
                </h3>
                <p className="text-sm text-gray-500">
                  Waiting to be processed
                </p>
              </div>
            )}
          </div>

          {/* Job History */}
          <div className="card p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Job History
            </h2>
            
            {historyLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="loading-spinner h-6 w-6"></div>
              </div>
            ) : historyError ? (
              <div className="text-center py-8 text-error-600">
                Error loading history
              </div>
            ) : history?.data?.length > 0 ? (
              <div className="space-y-4">
                {history.data.map((entry) => (
                  <div key={entry.id} className="flex space-x-3">
                    <div className="flex-shrink-0">
                      {entry.is_error ? (
                        <XCircle className="h-5 w-5 text-error-500" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-success-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${entry.is_error ? 'text-error-700' : 'text-gray-700'}`}>
                        {entry.message}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">
                No history available
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Card */}
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Current Status
            </h3>
            
            <div className="text-center">
              <span className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium border ${getStatusColor(jobData?.status)}`}>
                {getStatusIcon(jobData?.status)}
                <span className="ml-2 capitalize">{jobData?.status}</span>
              </span>
            </div>
            
            {jobData?.status === 'processing' && (
              <div className="mt-4 text-center">
                <div className="loading-spinner h-6 w-6 mx-auto"></div>
                <p className="text-xs text-gray-500 mt-2">
                  Processing in progress...
                </p>
              </div>
            )}
          </div>

          {/* Statistics */}
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Statistics
            </h3>
            
            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-gray-500">Rows Processed</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {(jobData?.rows_processed || 0).toLocaleString()}
                </dd>
              </div>
              
              <div>
                <dt className="text-sm text-gray-500">Total Rows</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {(jobData?.rows_total || 0).toLocaleString()}
                </dd>
              </div>
              
              {jobData?.rows_total > 0 && (
                <div>
                  <dt className="text-sm text-gray-500">Completion</dt>
                  <dd className="text-lg font-semibold text-gray-900">
                    {jobData.progress}%
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetail;