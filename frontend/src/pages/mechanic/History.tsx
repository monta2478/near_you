import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mechanicApi } from '../../api/mechanicApi';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import {
  ArrowLeft,
  Wrench,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';

export const MechanicHistory: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await mechanicApi.getHistory(page, 10);
      setRequests(res.data.data.requests);
      setTotalPages(res.data.data.pagination.totalPages || 1);
      setTotalCount(res.data.data.pagination.total || 0);
    } catch (err) {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page]);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/mechanic"
            className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-700 rounded-full">
            Mechanic History
          </span>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="p-6 border-b flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Completed & Past Jobs</h3>
                <p className="text-xs text-slate-500">Total jobs logged: {totalCount}</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <span className="text-sm">Loading job records...</span>
            </div>
          ) : requests.length === 0 ? (
            <div className="py-20 text-center text-slate-500">
              <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">No job records yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Accepted roadside requests and completed service logs will show up here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((job) => (
                <div key={job.id} className="p-6 hover:bg-slate-50/70 transition flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-900 capitalize text-sm">
                        {job.vehicle_type} • {job.problem_type}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>

                    {job.description && (
                      <p className="text-xs text-slate-500 italic max-w-lg">
                        "{job.description}"
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(job.created_at).toLocaleDateString()} {new Date(job.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-slate-600 font-medium">
                        Customer: {job.customer_name}
                      </span>
                    </div>
                  </div>

                  <div className="text-right sm:self-center shrink-0">
                    <div className="text-sm font-bold text-emerald-700">
                      ৳{job.agreed_charge || '0.00'}
                    </div>
                    <span className="text-[11px] text-slate-400">Earned</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-3.5 bg-slate-50 border-t flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-2"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MechanicHistory;
