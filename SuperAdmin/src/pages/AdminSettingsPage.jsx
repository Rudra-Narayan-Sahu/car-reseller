import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/AdminLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatShortDate } from '../utils/formatters.js';

export function AdminSettingsPage() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Super Admin management state
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);
  const [newAdminForm, setNewAdminForm] = useState({ full_name: '', email: '', password: '' });
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminMessage, setAdminMessage] = useState('');
  const [adminError, setAdminError] = useState('');

  const loadAdmins = useCallback(async () => {
    setLoadingAdmins(true);
    try {
      const res = await adminApi.listAdmins();
      setAdmins(res.data || []);
    } catch (err) {
      setAdminError(err?.message || 'Unable to load Super Admin accounts.');
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  async function handleChangePassword(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      await adminApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setMessage('Password updated. All active sessions have been revoked—please sign in again.');
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(async () => {
        await logout(true);
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateAdmin(e) {
    e.preventDefault();
    setAdminMessage('');
    setAdminError('');
    setCreatingAdmin(true);

    try {
      const res = await adminApi.createAdmin({
        full_name: newAdminForm.full_name.trim(),
        email: newAdminForm.email.trim(),
        password: newAdminForm.password,
      });
      setAdminMessage(`Super Admin "${res.data.fullName}" (${res.data.email}) created successfully.`);
      setNewAdminForm({ full_name: '', email: '', password: '' });
      loadAdmins();
    } catch (err) {
      const firstIssue = err?.details?.[0]?.issue;
      setAdminError(firstIssue ? `${err.message}: ${firstIssue}` : err?.message || 'Unable to create Super Admin.');
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleToggleActive(targetAdmin) {
    setAdminMessage('');
    setAdminError('');
    try {
      const nextActive = !targetAdmin.isActive;
      await adminApi.updateAdminStatus(targetAdmin.id, nextActive);
      setAdminMessage(
        `${targetAdmin.fullName} has been ${nextActive ? 'activated' : 'deactivated'}.`
      );
      loadAdmins();
    } catch (err) {
      setAdminError(err?.message || 'Failed to update admin status.');
    }
  }

  return (
    <AdminLayout title="Security & Settings" breadcrumb="Settings">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Change Password */}
        <section className="bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-lg font-semibold">Change Super Admin Password</h2>
            <p className="text-xs text-on-surface-variant">
              Minimum 12 characters with uppercase, lowercase, and at least one number.
            </p>
          </div>

          {message && (
            <div className="flex items-center gap-2 rounded-xl bg-success-container text-on-success-container px-4 py-3 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-error-container text-on-error-container px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-xs font-medium">
              Current Password
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              New Password
              <input
                type="password"
                required
                minLength={12}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="self-start px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>

        {/* Active Session Profile */}
        <section className="bg-surface border border-outline rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-lg font-semibold">Active Session Profile</h2>
            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm">
              <div>
                <dt className="text-xs text-on-surface-variant">Full Name</dt>
                <dd className="font-medium">{admin?.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Email</dt>
                <dd className="font-medium">{admin?.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Role</dt>
                <dd className="font-mono text-xs">{admin?.role}</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout(true);
              navigate('/login', { replace: true });
            }}
            className="self-start px-5 py-2.5 rounded-full bg-error-container text-on-error-container text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            Revoke All Sessions &amp; Sign Out
          </button>
        </section>
      </div>

      {/* Add Super Admin + Team List */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Add Super Admin Form */}
        <section className="lg:col-span-2 bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-lg font-semibold">Add Super Admin</h2>
            <p className="text-xs text-on-surface-variant">
              Provision a new administrator with full dashboard access.
            </p>
          </div>

          {adminMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-success-container text-on-success-container px-4 py-3 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{adminMessage}</span>
            </div>
          )}

          {adminError && (
            <div className="rounded-xl bg-error-container text-on-error-container px-4 py-3 text-sm">
              {adminError}
            </div>
          )}

          <form onSubmit={handleCreateAdmin} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-xs font-medium">
              Full Name *
              <input
                type="text"
                required
                minLength={2}
                value={newAdminForm.full_name}
                onChange={(e) => setNewAdminForm((p) => ({ ...p, full_name: e.target.value }))}
                placeholder="e.g. Ananya Verma"
                className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium">
              Admin Email *
              <input
                type="email"
                required
                value={newAdminForm.email}
                onChange={(e) => setNewAdminForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="ananya.verma@mahaveermotors.in"
                className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium">
              Initial Password *
              <div className="relative flex items-center">
                <input
                  type={showNewAdminPassword ? 'text' : 'password'}
                  required
                  minLength={12}
                  value={newAdminForm.password}
                  onChange={(e) => setNewAdminForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min 12 chars, Aa1..."
                  className="w-full rounded-xl border border-outline-strong bg-surface-canvas px-3.5 pr-10 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewAdminPassword((p) => !p)}
                  aria-label={showNewAdminPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  {showNewAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <span className="text-[11px] text-on-surface-variant">
                Must be at least 12 characters with uppercase, lowercase, and a number.
              </span>
            </label>

            <button
              type="submit"
              disabled={creatingAdmin}
              className="self-start px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary text-sm font-semibold cursor-pointer"
            >
              {creatingAdmin ? 'Creating...' : 'Create Super Admin'}
            </button>
          </form>
        </section>

        {/* Registered Super Admins Table */}
        <section className="lg:col-span-3 bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-lg font-semibold">Registered Super Admins</h2>
              <p className="text-xs text-on-surface-variant">
                All accounts are stored with Argon2id password hashes and audited on creation.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-primary-container text-primary text-xs font-semibold tabular-nums">
              {admins.length} Total
            </span>
          </div>

          {loadingAdmins ? (
            <div className="flex flex-col gap-2.5">
              {[1, 2].map((n) => (
                <div key={n} className="h-14 rounded-xl bg-surface-container animate-pulse" />
              ))}
            </div>
          ) : admins.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-8 text-center">No administrators found.</p>
          ) : (
            <>
              <div className="md:hidden divide-y divide-outline">
                {admins.map((row) => {
                  const isSelf = row.id === admin?.id;
                  return (
                    <article key={row.id} className="py-3.5 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-on-surface">{row.fullName}</p>
                          <p className="text-xs text-on-surface-variant break-all">{row.email}</p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                            row.isActive
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-error-container text-on-error-container'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${row.isActive ? 'bg-success' : 'bg-error'}`} />
                          {row.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
                        <span className="font-mono">{row.role}</span>
                        <span className="tabular-nums">Last login: {formatShortDate(row.lastLoginAt)}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleActive(row)}
                        className="self-start px-4 py-1.5 rounded-full border border-outline-strong text-xs font-semibold hover:border-brand-orange disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {row.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </article>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-outline text-xs font-semibold text-on-surface-variant">
                      <th className="py-2.5 px-3">Admin</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Last Login</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {admins.map((row) => {
                      const isSelf = row.id === admin?.id;
                      return (
                        <tr key={row.id} className="hover:bg-surface-canvas">
                          <td className="py-3 px-3">
                            <span className="font-semibold text-on-surface">{row.fullName}</span>
                            <p className="text-xs text-on-surface-variant">{row.email}</p>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-on-surface-variant">{row.role}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                row.isActive
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-error-container text-on-error-container'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${row.isActive ? 'bg-success' : 'bg-error'}`}
                              />
                              {row.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-xs text-on-surface-variant tabular-nums">
                            {formatShortDate(row.lastLoginAt)}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleActive(row)}
                              className="px-3 py-1 rounded-full border border-outline-strong text-xs font-semibold hover:border-brand-orange disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {row.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
