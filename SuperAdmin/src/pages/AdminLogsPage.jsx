import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  ScrollText,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';

const FILTER_TABS = [
  { id: 'all', label: 'All Logs', params: { level: 'all', source: 'all' } },
  { id: 'warnings', label: 'Warning Logs', params: { level: 'warnings', source: 'all' } },
  { id: 'audit', label: 'Audit Trail', params: { level: 'all', source: 'audit' } },
  { id: 'system', label: 'System Alerts', params: { level: 'all', source: 'system' } },
];

function formatLogTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getLevelMeta(level) {
  if (level === 'ERROR') {
    return {
      label: 'ERROR',
      classes: 'bg-error-container text-on-error-container',
      dot: 'bg-error',
      Icon: XCircle,
    };
  }
  if (level === 'WARN') {
    return {
      label: 'WARNING',
      classes: 'bg-primary-container text-on-primary-container',
      dot: 'bg-brand-orange',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'INFO',
    classes: 'bg-info-container text-on-info-container',
    dot: 'bg-info',
    Icon: Info,
  };
}

export function AdminLogsPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 25, total: 0, totalPages: 1, hasPrev: false, hasNext: false });
  const [summary, setSummary] = useState({ totalAudit: 0, warningLogs: 0, runtimeAlerts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const currentTab = FILTER_TABS.find((t) => t.id === activeTab) || FILTER_TABS[0];

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listLogs({
        level: currentTab.params.level,
        source: currentTab.params.source,
        search: searchQuery || undefined,
        page,
        limit: 25,
      });
      setItems(res.data || []);
      setMeta(
        res.meta || { page: 1, limit: 25, total: 0, totalPages: 1, hasPrev: false, hasNext: false }
      );
      if (res.meta?.summary) {
        setSummary(res.meta.summary);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load system and security logs.');
    } finally {
      setLoading(false);
    }
  }, [currentTab.params.level, currentTab.params.source, searchQuery, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  function handleTabChange(tabId) {
    setActiveTab(tabId);
    setPage(1);
    setExpandedId(null);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function handleResetSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  return (
    <AdminLayout title="Security & System Logs" breadcrumb="Logs">
      <section aria-label="Log Summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="bg-surface border border-outline rounded-2xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Total Audit Logs</p>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-0.5">
              {summary.totalAudit}
            </p>
          </div>
          <span className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
            <ScrollText className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>

        <article className="bg-surface border border-outline rounded-2xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Warning &amp; Security Alerts</p>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-0.5">
              {summary.warningLogs}
            </p>
          </div>
          <span className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-brand-orange" aria-hidden="true" />
          </span>
        </article>

        <article className="bg-surface border border-outline rounded-2xl p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Live Runtime Alerts</p>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-0.5">
              {summary.runtimeAlerts}
            </p>
          </div>
          <span className="w-10 h-10 rounded-full bg-error-container text-error flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>
      </section>

      <section className="bg-surface border border-outline rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div role="tablist" aria-label="Log category filters" className="flex flex-wrap items-center gap-2">
          {FILTER_TABS.map((tab) => {
            const isSelected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-canvas border border-outline-strong text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'warnings' && summary.warningLogs > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-primary-container text-on-primary-container'
                    }`}
                  >
                    {summary.warningLogs}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search action, admin, IP, ID..."
              aria-label="Search logs"
              className="w-full sm:w-64 rounded-full border border-outline-strong bg-surface-canvas pl-10 pr-4 py-2 text-xs text-on-surface placeholder:text-secondary-text focus:outline-none focus:border-primary"
            />
          </form>

          {searchQuery && (
            <button
              type="button"
              onClick={handleResetSearch}
              className="px-3.5 py-2 rounded-full border border-outline-strong text-xs font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline-strong bg-surface hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl bg-error-container text-on-error-container px-5 py-4 text-sm">
          {error}
        </div>
      )}

      <section className="bg-surface border border-outline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 flex flex-col gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 rounded-xl bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-2">
            <ScrollText className="w-8 h-8 text-on-surface-variant" aria-hidden="true" />
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {activeTab === 'warnings' ? 'No Warning Logs Found' : 'No Matching Logs Found'}
            </h2>
            <p className="text-sm text-on-surface-variant max-w-md">
              {activeTab === 'warnings'
                ? 'Security warnings, failed logins, destructive actions, and runtime errors will appear here automatically.'
                : 'No audit or system log entries match the active filter criteria.'}
            </p>
          </div>
        ) : (
          <>
          <div className="md:hidden divide-y divide-outline">
              {items.map((row) => {
                const levelMeta = getLevelMeta(row.level);
                const isExpanded = expandedId === row.id;
                return (
                  <article key={row.id} className="p-4 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${levelMeta.classes}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${levelMeta.dot}`} aria-hidden="true" />
                          <span>{levelMeta.label}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-mono text-[11px] font-semibold">
                          {row.source}
                        </span>
                      </div>
                      <span className="text-[11px] text-on-surface-variant tabular-nums">
                        {formatLogTimestamp(row.createdAt)}
                      </span>
                    </div>

                    <div>
                      <p className="font-mono text-[11px] font-semibold text-primary break-all">{row.action}</p>
                      <p className="text-xs text-on-surface mt-0.5 leading-relaxed">{row.message}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant">
                      <span className="truncate">
                        {row.adminEmail ? `${row.adminName || 'Admin'} (${row.adminEmail})` : 'System / HTTP'}
                      </span>
                      <span className="font-mono">{row.ipAddress || row.requestId || '—'}</span>
                    </div>

                    {row.details && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : row.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-outline-strong text-xs font-medium text-on-surface hover:bg-surface-container cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Payload' : 'Inspect Payload'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                        {isExpanded && (
                          <pre className="mt-2 font-mono text-xs bg-surface-canvas border border-outline rounded-xl p-3 overflow-x-auto text-on-surface">
                            {JSON.stringify(row.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container border-b border-outline text-xs font-semibold text-on-surface-variant">
                    <th className="py-3 px-4">Level</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Event / Message</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Request / IP</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {items.map((row) => {
                    const levelMeta = getLevelMeta(row.level);
                    const isExpanded = expandedId === row.id;

                    return (
                      <Fragment key={row.id}>
                        <tr className="hover:bg-surface-canvas transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${levelMeta.classes}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${levelMeta.dot}`} aria-hidden="true" />
                              <span>{levelMeta.label}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-mono text-[11px] font-semibold">
                              {row.source}
                            </span>
                          </td>
                          <td className="py-3 px-4 min-w-[260px]">
                            <p className="font-mono text-[11px] font-semibold text-primary">{row.action}</p>
                            <p className="text-xs text-on-surface mt-0.5 leading-snug">{row.message}</p>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            {row.adminEmail ? (
                              <div className="flex flex-col">
                                <span className="font-medium text-on-surface">{row.adminName || 'Super Admin'}</span>
                                <span className="text-on-surface-variant">{row.adminEmail}</span>
                              </div>
                            ) : (
                              <span className="text-on-surface-variant">System / HTTP</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-on-surface-variant">
                            <div>{row.requestId || '—'}</div>
                            <div>{row.ipAddress || '—'}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                            {formatLogTimestamp(row.createdAt)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {row.details ? (
                              <button
                                type="button"
                                onClick={() => setExpandedId(isExpanded ? null : row.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-outline-strong text-xs font-medium text-on-surface hover:bg-surface-container cursor-pointer"
                              >
                                <span>{isExpanded ? 'Hide' : 'Payload'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </button>
                            ) : (
                              <span className="text-xs text-secondary-text">—</span>
                            )}
                          </td>
                        </tr>
                        {isExpanded && row.details && (
                          <tr className="bg-surface-canvas">
                            <td colSpan={7} className="px-4 py-3">
                              <pre className="font-mono text-xs bg-surface border border-outline rounded-xl p-3 overflow-x-auto text-on-surface">
                                {JSON.stringify(row.details, null, 2)}
                              </pre>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-outline flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
              <span>
                Total matching logs: <strong className="text-on-surface tabular-nums">{meta.total}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!meta.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-1.5 rounded-full border border-outline-strong disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="tabular-nums">
                  Page {meta.page} / {meta.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!meta.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3.5 py-1.5 rounded-full border border-outline-strong disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </AdminLayout>
  );
}
