import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/profileApi';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ShieldAlert,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Calendar,
  Phone,
} from 'lucide-react';

export const NidQueue: React.FC = () => {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await adminApi.listNidSubmissions({
        status: statusFilter || undefined,
        page,
        limit: 10,
      });

      setSubmissions(res.data.data.submissions);
      setTotalPages(res.data.data.pagination.totalPages || 1);
      setTotalCount(res.data.data.pagination.total || 0);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to fetch NID verification queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter, page]);

  return (
    <div className="space-y-6">
      {/* Filters and Header Bar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#ECFDF5] text-[#047857] border border-emerald-200">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              NID Verification Queue
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Total records: <span className="font-semibold text-[#0F172A]">{totalCount}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-[#475569] font-semibold">
            <Filter className="w-4 h-4 text-[#047857]" /> Status:
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="flex-1 sm:flex-none px-3.5 py-2 border border-slate-300 rounded-xl text-xs bg-white text-[#0F172A] font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All Statuses</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm">
          {errorMsg}
        </div>
      )}

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-[#475569] gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-[#047857]" />
            <span className="text-sm">Loading verification requests...</span>
          </div>
        ) : submissions.length === 0 ? (
          <div className="py-20 text-center text-[#475569] px-4">
            <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-[#0F172A]">No verification submissions found</p>
            <p className="text-xs text-[#475569] mt-1">
              There are no submissions matching status "{statusFilter || 'all'}".
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-[#475569] uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Mechanic Details</th>
                  <th className="px-6 py-3.5">Garage</th>
                  <th className="px-6 py-3.5">NID Last 4</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Submitted At</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#F8FAFC] transition">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-[#0F172A]">{sub.mechanic_name}</div>
                      <div className="text-xs text-[#475569] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" /> {sub.mechanic_phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#0F172A] font-medium">
                      {sub.garage_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 font-mono font-semibold text-[#0F172A]">
                      ••••{sub.nid_last4}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={sub.status} />
                    </td>
                    <td className="px-6 py-4 text-xs text-[#475569]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(sub.submitted_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to={`/admin/nid/${sub.id}`}>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5 text-xs rounded-xl border-emerald-200 text-[#047857] hover:bg-[#ECFDF5]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Review
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between text-xs text-[#475569]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-2 rounded-lg"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 px-2 rounded-lg"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NidQueue;
