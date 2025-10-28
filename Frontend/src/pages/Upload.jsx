import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { 
  Upload as UploadIcon, 
  File, 
  X, 
  AlertCircle, 
  FileSpreadsheet,
  CheckCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { migrationAPI } from '../services/api';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [tableName, setTableName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const uploadMutation = useMutation(migrationAPI.uploadFile, {
    onSuccess: (data) => {
      toast.success('File uploaded successfully! Migration started.');
      queryClient.invalidateQueries('jobs');
      queryClient.invalidateQueries('dashboardStats');
      navigate(`/jobs/${data.id}`);
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.error || 
                          'Upload failed';
      toast.error(errorMessage);
    },
  });

  const onDrop = (acceptedFiles) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Generate table name from filename
      const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, '');
      const cleanName = nameWithoutExt
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '');
      setTableName(cleanName);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    maxFiles: 1,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!file) {
      toast.error('Please select a file');
      return;
    }
    
    if (!tableName.trim()) {
      toast.error('Please enter a table name');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('table_name', tableName.trim());

    uploadMutation.mutate(formData);
  };

  const removeFile = () => {
    setFile(null);
    setTableName('');
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'csv') {
      return <File className="h-8 w-8 text-green-500" />;
    } else if (['xlsx', 'xls'].includes(ext)) {
      return <FileSpreadsheet className="h-8 w-8 text-blue-500" />;
    }
    return <File className="h-8 w-8 text-gray-500" />;
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <UploadIcon className="mx-auto h-12 w-12 text-primary-600" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Upload File</h1>
        <p className="mt-2 text-gray-600">
          Upload CSV or Excel files to migrate data to your database
        </p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload Area */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select File
          </label>
          
          {!file ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive || dragActive
                  ? 'border-primary-300 bg-primary-50'
                  : 'border-gray-300 hover:border-primary-300 hover:bg-gray-50'
              }`}
            >
              <input {...getInputProps()} />
              <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">
                <span className="font-medium text-primary-600">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-gray-500 mt-1">
                CSV, XLSX, XLS files only
              </p>
            </div>
          ) : (
            <div className="border border-gray-300 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getFileIcon(file.name)}
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeFile}
                  className="text-gray-400 hover:text-red-500"
                  disabled={uploadMutation.isLoading}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table Name Input */}
        {file && (
          <div>
            <label htmlFor="tableName" className="block text-sm font-medium text-gray-700 mb-2">
              Table Name
            </label>
            <input
              type="text"
              id="tableName"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              className="input px-3 py-2"
              placeholder="Enter table name"
              required
              disabled={uploadMutation.isLoading}
            />
            <p className="mt-1 text-xs text-gray-500">
              Table name will be used to store your data in the database
            </p>
          </div>
        )}

        {/* Submit Button */}
        {file && (
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setTableName('');
              }}
              className="btn btn-secondary px-4 py-2"
              disabled={uploadMutation.isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadMutation.isLoading || !file || !tableName.trim()}
              className="btn btn-primary px-6 py-2 flex items-center space-x-2"
            >
              {uploadMutation.isLoading ? (
                <>
                  <div className="loading-spinner h-4 w-4"></div>
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <UploadIcon className="h-4 w-4" />
                  <span>Start Migration</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-4">
        <div className="flex">
          <AlertCircle className="h-5 w-5 text-blue-400 flex-shrink-0" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              What happens when you upload?
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <ul className="list-disc list-inside space-y-1">
                <li>The system will analyze your file structure</li>
                <li>A new table will be created with appropriate data types</li>
                <li>Your data will be imported in batches</li>
                <li>You can monitor the progress in real-time</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Supported Formats */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="text-center p-4 border border-gray-200 rounded-lg">
          <File className="mx-auto h-8 w-8 text-green-500 mb-2" />
          <h4 className="text-sm font-medium text-gray-900">CSV Files</h4>
          <p className="text-xs text-gray-500">Comma-separated values</p>
        </div>
        <div className="text-center p-4 border border-gray-200 rounded-lg">
          <FileSpreadsheet className="mx-auto h-8 w-8 text-blue-500 mb-2" />
          <h4 className="text-sm font-medium text-gray-900">Excel (XLSX)</h4>
          <p className="text-xs text-gray-500">Modern Excel format</p>
        </div>
        <div className="text-center p-4 border border-gray-200 rounded-lg">
          <FileSpreadsheet className="mx-auto h-8 w-8 text-orange-500 mb-2" />
          <h4 className="text-sm font-medium text-gray-900">Excel (XLS)</h4>
          <p className="text-xs text-gray-500">Legacy Excel format</p>
        </div>
      </div>
    </div>
  );
};

export default Upload;