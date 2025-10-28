import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { 
  Upload, 
  Database, 
  FileSpreadsheet, 
  Activity,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle
} from 'lucide-react';
import { dashboardAPI } from '../services/api';

const Dashboard = () => {
  const { data: stats, isLoading, error } = useQuery('dashboardStats', dashboardAPI.getStats);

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
              Error loading dashboard
            </h3>
            <p className="mt-2 text-sm text-error-700">
              {error.message}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const jobStatsMap = stats?.job_stats?.reduce((acc, stat) => {
    acc[stat.status] = stat.count;
    return acc;
  }, {}) || {};

  const statCards = [
    {
      title: 'Total Tables',
      value: stats?.table_count || 0,
      icon: Database,
      color: 'primary',
      description: 'Tables created'
    },
    {
      title: 'Rows Processed',
      value: (stats?.total_rows_processed || 0).toLocaleString(),
      icon: TrendingUp,
      color: 'success',
      description: 'Total data rows'
    },
    {
      title: 'Completed Jobs',
      value: jobStatsMap.completed || 0,
      icon: CheckCircle,
      color: 'success',
      description: 'Successfully migrated'
    },
    {
      title: 'Failed Jobs',
      value: jobStatsMap.failed || 0,
      icon: XCircle,
      color: 'error',
      description: 'Migration failures'
    }
  ];

  const quickActions = [
    {
      title: 'Upload New File',
      description: 'Start a new migration job',
      icon: Upload,
      href: '/upload',
      color: 'primary'
    },
    {
      title: 'View Jobs',
      description: 'Monitor migration progress',
      icon: Activity,
      href: '/jobs',
      color: 'secondary'
    },
    {
      title: 'Browse Tables',
      description: 'Explore migrated data',
      icon: Database,
      href: '/tables',
      color: 'secondary'
    }
  ];

  const getStatusColor = (status) => {
    switch (status) {
        case 'completed':
            return 'bg-success-100 text-success-800';
        case 'failed':
            return 'bg-error-100 text-error-800';
        case 'processing':
            return 'bg-warning-100 text-warning-800';
        case 'pending':
            return 'bg-gray-100 text-gray-800';
        default:
            return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of your data migration activities
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="card p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Icon className={`h-6 w-6 text-${card.color}-600`} />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {card.title}
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {card.value}
                    </dd>
                    <dd className="text-xs text-gray-400">
                      {card.description}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                to={action.href}
                className="card p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center">
                  <Icon className={`h-8 w-8 text-${action.color === 'primary' ? 'primary' : 'gray'}-600`} />
                  <div className="ml-4">
                    <h3 className="text-sm font-medium text-gray-900">
                      {action.title}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {action.description}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Jobs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Recent Jobs</h2>
          <Link
            to="/jobs"
            className="text-sm text-primary-600 hover:text-primary-500"
          >
            View all jobs →
          </Link>
        </div>
        
        {stats?.recent_jobs?.length > 0 ? (
          <div className="card overflow-hidden">
            <ul className="divide-y divide-gray-200">
              {stats.recent_jobs.map((job) => (
                <li key={job.id} className="p-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <FileSpreadsheet className="h-8 w-8 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {job.filename}
                      </p>
                      <p className="text-sm text-gray-500">
                        Table: {job.table_name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(job.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                        {getStatusIcon(job.status)}
                        <span className="ml-1">{job.status}</span>
                      </span>
                    </div>
                    {job.status === 'completed' && (
                      <div className="flex-shrink-0 text-sm text-gray-500">
                        {job.rows_processed.toLocaleString()} rows
                      </div>
                    )}
                  </div>
                  {job.status === 'processing' && job.progress > 0 && (
                    <div className="mt-2">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${job.progress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {job.progress}% complete ({job.rows_processed}/{job.rows_total} rows)
                      </p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="card p-6 text-center">
            <FileSpreadsheet className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No recent jobs</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by uploading your first file.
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
        )}
      </div>
    </div>
  );
};

export default Dashboard;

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
  }