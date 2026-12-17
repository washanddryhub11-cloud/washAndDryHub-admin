import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface FileLockModalProps {
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
}

export default function FileLockModal({ error, onClose, onRetry }: FileLockModalProps) {
  if (!error) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-60 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 border-t-8 border-red-600">
        <div className="flex items-center text-red-600 gap-3 mb-4">
          <AlertTriangle className="h-10 w-10 animate-bounce" />
          <h3 className="text-xl font-bold">Database Locked</h3>
        </div>
        <p className="text-gray-600 mb-6 leading-relaxed">
          {error}
          <br /><br />
          <strong className="text-red-700 font-semibold">Action Required:</strong> Excel locks files when they are open. Please close <code className="bg-red-50 px-1 py-0.5 rounded border border-red-200">laundry_db.xlsx</code> in Microsoft Excel and then click <strong>Try Again</strong>.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            type="button"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 font-medium transition"
          >
            Cancel
          </button>
          <button
            onClick={onRetry}
            type="button"
            className="px-5 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium transition flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" /> Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
