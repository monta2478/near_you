import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { adminApi } from '../../api/profileApi';
import { Button } from '../../components/ui/button';
import {
  ShieldAlert,
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Calendar,
  Phone,
  CheckCircle2,
  AlertCircle,
  Eye,
  Check,
  XCircle,
  Clock,
} from 'lucide-react';

interface SubmissionItem {
  id: string;
  mechanic_id: string;
  mechanic_name: string;
  mechanic_phone: string;
  garage_name: string;
  vehicle_types: string[] | string;
  experience_years: number;
  nid_number: string;
  nid_last4: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  reject_reason?: string | null;
  submitted_at: string;
  reviewed_at?: string | null;
  reviewer_name?: string | null;
}

interface NidImageCacheEntry {
  frontUrl: string | null;
  backUrl: string | null;
  loading: boolean;
  error: string | null;
}

type NidStatusOption = 'pending' | 'approved' | 'rejected';

const STATUS_CONFIG: Record<
  NidStatusOption,
  {
    label: string;
    pillClass: string;
    interactiveHoverClass: string;
    dotClass: string;
    menuItemClass: string;
    menuDotClass: string;
  }
> = {
  pending: {
    label: 'Pending',
    pillClass: 'bg-amber-50 text-amber-700 border-amber-200/90',
    interactiveHoverClass: 'hover:bg-amber-100/80 hover:border-amber-300',
    dotClass: 'bg-amber-500',
    menuItemClass: 'text-amber-700 hover:bg-amber-50',
    menuDotClass: 'bg-amber-500',
  },
  approved: {
    label: 'Approved',
    pillClass: 'bg-[#ECFDF5] text-[#047857] border-emerald-200/90',
    interactiveHoverClass: 'hover:bg-emerald-100/80 hover:border-emerald-300',
    dotClass: 'bg-emerald-500',
    menuItemClass: 'text-[#047857] hover:bg-[#ECFDF5]',
    menuDotClass: 'bg-emerald-500',
  },
  rejected: {
    label: 'Rejected',
    pillClass: 'bg-rose-50 text-rose-700 border-rose-200/90',
    interactiveHoverClass: 'hover:bg-rose-100/80 hover:border-rose-300',
    dotClass: 'bg-rose-500',
    menuItemClass: 'text-rose-700 hover:bg-rose-50',
    menuDotClass: 'bg-rose-500',
  },
};

interface StatusDropdownProps {
  value: string;
  disabled: boolean;
  isUpdating: boolean;
  onChange: (nextStatus: NidStatusOption) => void;
}

const StatusDropdown: React.FC<StatusDropdownProps> = ({
  value,
  disabled,
  isUpdating,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const normalizedKey: NidStatusOption =
    value === 'approved' || value === 'rejected' ? value : 'pending';
  const currentConfig = STATUS_CONFIG[normalizedKey];

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    const handleScrollOrResize = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const handleToggle = () => {
    if (disabled || isUpdating) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const estimatedMenuHeight = 132;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openAbove = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;
      setMenuPos({
        top: openAbove ? rect.top - estimatedMenuHeight - 6 : rect.bottom + 6,
        left: Math.min(rect.left, window.innerWidth - 176),
      });
    }
    setOpen((prev) => !prev);
  };

  return (
    <div className="inline-flex items-center gap-2">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || isUpdating}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 ${
          currentConfig.pillClass
        } ${
          disabled || isUpdating
            ? 'cursor-default opacity-90'
            : `cursor-pointer ${currentConfig.interactiveHoverClass}`
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${currentConfig.dotClass} ${
            normalizedKey === 'pending' && !disabled ? 'animate-pulse' : ''
          }`}
        />
        <span>{currentConfig.label}</span>
        {!disabled && (
          <ChevronDown
            className={`w-3.5 h-3.5 opacity-75 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      {isUpdating && <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />}

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            className="fixed z-50 w-40 bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 space-y-0.5"
          >
            {(['pending', 'approved', 'rejected'] as NidStatusOption[]).map((optionKey) => {
              const cfg = STATUS_CONFIG[optionKey];
              const isSelected = normalizedKey === optionKey;

              return (
                <button
                  key={optionKey}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setOpen(false);
                    onChange(optionKey);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition ${
                    cfg.menuItemClass
                  } ${isSelected ? 'bg-slate-50 ring-1 ring-inset ring-slate-200/80' : ''}`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${cfg.menuDotClass}`} />
                    <span>{cfg.label}</span>
                  </span>
                  {optionKey === 'approved' && <Check className="w-3.5 h-3.5 opacity-80" />}
                  {optionKey === 'rejected' && <XCircle className="w-3.5 h-3.5 opacity-80" />}
                  {optionKey === 'pending' && <Clock className="w-3.5 h-3.5 opacity-70" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};

interface InlineNidImagesProps {
  imageState?: NidImageCacheEntry;
  mechanicName: string;
}

const InlineNidImages: React.FC<InlineNidImagesProps> = ({ imageState, mechanicName }) => {
  if (!imageState || imageState.loading) {
    return (
      <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#475569]">
        <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
        <span>Loading NID images...</span>
      </div>
    );
  }

  if (imageState.error) {
    return (
      <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs">
        {imageState.error}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-2.5">
        <span className="text-[11px] font-semibold text-[#475569] uppercase tracking-wider block mb-1.5">
          Front Side
        </span>
        <div className="bg-[#F8FAFC] rounded-lg flex items-center justify-center p-2 min-h-[140px]">
          {imageState.frontUrl ? (
            <img
              src={imageState.frontUrl}
              alt={`${mechanicName} NID Front`}
              className="max-h-48 w-auto object-contain rounded"
            />
          ) : (
            <span className="text-xs text-slate-400">No front image</span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-2.5">
        <span className="text-[11px] font-semibold text-[#475569] uppercase tracking-wider block mb-1.5">
          Back Side
        </span>
        <div className="bg-[#F8FAFC] rounded-lg flex items-center justify-center p-2 min-h-[140px]">
          {imageState.backUrl ? (
            <img
              src={imageState.backUrl}
              alt={`${mechanicName} NID Back`}
              className="max-h-48 w-auto object-contain rounded"
            />
          ) : (
            <span className="text-xs text-slate-400">No back image</span>
          )}
        </div>
      </div>
    </div>
  );
};

export const NidQueue: React.FC = () => {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Default filter is All Statuses ('')
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Preloaded NID images cache (loaded automatically when submissions arrive)
  const [nidImagesCache, setNidImagesCache] = useState<Record<string, NidImageCacheEntry>>({});
  const mountedRef = useRef(true);
  const startedPrefetchIdsRef = useRef<Set<string>>(new Set());
  const createdBlobUrlsRef = useRef<string[]>([]);

  // Track which rows have their NID dropdown expanded
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  // Track pending rejection input per row when "Rejected" is selected in status dropdown
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Cleanup all created blob URLs on unmount
  useEffect(() => {
    mountedRef.current = true;
    const startedIds = startedPrefetchIdsRef.current;

    return () => {
      mountedRef.current = false;
      createdBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdBlobUrlsRef.current = [];
      startedIds.clear();
    };
  }, []);

  const fetchQueue = useCallback(async () => {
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
  }, [statusFilter, page]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // Preload NID images in background as soon as submissions load on the page
  useEffect(() => {
    if (submissions.length === 0) return;

    submissions.forEach((sub) => {
      if (startedPrefetchIdsRef.current.has(sub.id)) return;
      startedPrefetchIdsRef.current.add(sub.id);

      setNidImagesCache((prev) => ({
        ...prev,
        [sub.id]: {
          frontUrl: null,
          backUrl: null,
          loading: true,
          error: null,
        },
      }));

      (async () => {
        try {
          const [frontRes, backRes] = await Promise.all([
            adminApi.getNidImageBlob(sub.id, 'front'),
            adminApi.getNidImageBlob(sub.id, 'back'),
          ]);

          if (!mountedRef.current) return;

          const frontBlobUrl = URL.createObjectURL(frontRes.data);
          const backBlobUrl = URL.createObjectURL(backRes.data);
          createdBlobUrlsRef.current.push(frontBlobUrl, backBlobUrl);

          setNidImagesCache((prev) => ({
            ...prev,
            [sub.id]: {
              frontUrl: frontBlobUrl,
              backUrl: backBlobUrl,
              loading: false,
              error: null,
            },
          }));
        } catch (err: any) {
          if (!mountedRef.current) return;
          setNidImagesCache((prev) => ({
            ...prev,
            [sub.id]: {
              frontUrl: null,
              backUrl: null,
              loading: false,
              error:
                err.response?.status === 404
                  ? 'NID image not found in Supabase Storage (legacy submission).'
                  : 'Failed to load NID images from Supabase.',
            },
          }));
        }
      })();
    });
  }, [submissions]);

  const toggleShowNid = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleStatusSelectChange = async (sub: SubmissionItem, nextStatus: NidStatusOption) => {
    if (sub.status !== 'pending') return;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (nextStatus === 'pending') {
      setRejectingId((prev) => (prev === sub.id ? null : prev));
      return;
    }

    if (nextStatus === 'rejected') {
      setRejectingId(sub.id);
      return;
    }

    if (nextStatus === 'approved') {
      try {
        setUpdatingId(sub.id);
        await adminApi.reviewNid(sub.id, { decision: 'approved' });
        setRejectingId(null);
        setSuccessMsg(`${sub.mechanic_name}'s NID has been approved.`);
        await fetchQueue();
      } catch (err: any) {
        setErrorMsg(err.response?.data?.error?.message || 'Failed to approve NID');
      } finally {
        setUpdatingId(null);
      }
    }
  };

  const handleConfirmReject = async (sub: SubmissionItem) => {
    const reason = (rejectDrafts[sub.id] || '').trim();
    if (!reason) {
      setErrorMsg('Please enter a rejection reason.');
      return;
    }

    try {
      setUpdatingId(sub.id);
      setErrorMsg(null);
      await adminApi.reviewNid(sub.id, {
        decision: 'rejected',
        reject_reason: reason,
      });
      setRejectingId(null);
      setRejectDrafts((prev) => {
        const copy = { ...prev };
        delete copy[sub.id];
        return copy;
      });
      setSuccessMsg(`${sub.mechanic_name}'s NID has been rejected.`);
      await fetchQueue();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to reject NID');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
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
            <Filter className="w-4 h-4 text-[#047857]" /> Filter:
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
              setSuccessMsg(null);
              setExpandedIds({});
              setRejectingId(null);
            }}
            className="flex-1 sm:flex-none px-3.5 py-2 border border-slate-300 rounded-xl text-xs bg-white text-[#0F172A] font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-[#ECFDF5] border border-emerald-200 text-[#047857] rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Submissions Table with Inline Preloaded NID Dropdown & Color-Matched Status Dropdown */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-[#475569] gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-[#047857]" />
            <span className="text-sm">Loading verification requests...</span>
          </div>
        ) : submissions.length === 0 ? (
          <div className="py-16 text-center text-[#475569] px-4">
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
                  <th className="px-5 py-3.5">Mechanic Details</th>
                  <th className="px-5 py-3.5">Garage</th>
                  <th className="px-5 py-3.5">NID Number</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Submitted At</th>
                  <th className="px-5 py-3.5 text-right">NID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => {
                  const isExpanded = !!expandedIds[sub.id];
                  const isRejecting = rejectingId === sub.id;
                  const isUpdating = updatingId === sub.id;
                  const dropdownValue = isRejecting ? 'rejected' : sub.status;
                  const cachedImageState = nidImagesCache[sub.id];

                  return (
                    <React.Fragment key={sub.id}>
                      <tr className="hover:bg-[#F8FAFC]/80 transition">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#0F172A]">{sub.mechanic_name}</div>
                          <div className="text-xs text-[#475569] flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-400" /> {sub.mechanic_phone}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-[#0F172A] font-medium">
                          {sub.garage_name || 'N/A'}
                        </td>
                        <td className="px-5 py-3.5 font-mono font-semibold text-[#047857]">
                          {sub.nid_number || `••••${sub.nid_last4}`}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusDropdown
                            value={dropdownValue}
                            disabled={sub.status !== 'pending'}
                            isUpdating={isUpdating}
                            onChange={(nextStatus) => handleStatusSelectChange(sub, nextStatus)}
                          />
                          {sub.status === 'rejected' && sub.reject_reason && (
                            <p
                              className="text-[11px] text-rose-600 mt-1 max-w-[180px] truncate"
                              title={sub.reject_reason}
                            >
                              {sub.reject_reason}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#475569]">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {new Date(sub.submitted_at).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => toggleShowNid(sub.id)}
                            className="gap-1.5 text-xs rounded-xl border-emerald-200 text-[#047857] hover:bg-[#ECFDF5]"
                          >
                            {cachedImageState?.loading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#047857]" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                            <span>{isExpanded ? 'Hide NID' : 'Show NID'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </td>
                      </tr>

                      {/* Rejection reason input row when Admin selects Rejected */}
                      {isRejecting && (
                        <tr className="bg-rose-50/50">
                          <td colSpan={6} className="px-5 py-3.5">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                              <input
                                type="text"
                                value={rejectDrafts[sub.id] || ''}
                                onChange={(e) =>
                                  setRejectDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                }
                                placeholder="Enter rejection reason (required)..."
                                className="flex-1 px-3 py-2 text-xs bg-white border border-rose-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                              />
                              <div className="flex items-center gap-2 justify-end">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setRejectingId(null)}
                                  className="text-xs rounded-xl"
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  disabled={isUpdating || !(rejectDrafts[sub.id] || '').trim()}
                                  onClick={() => handleConfirmReject(sub)}
                                  className="text-xs rounded-xl"
                                >
                                  {isUpdating ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    'Confirm Reject'
                                  )}
                                </Button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* Expandable Inline NID Images Dropdown */}
                      {isExpanded && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={6} className="px-5 py-4">
                            <InlineNidImages
                              imageState={cachedImageState}
                              mechanicName={sub.mechanic_name}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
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
