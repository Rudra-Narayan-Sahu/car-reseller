import { CheckCircle2, Lock, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/adminApi.js';
import { AdminLayout } from '../components/admin/AdminLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminSettingsPage() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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
        navigate('/admin/login', { replace: true });
      }, 1500);
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminLayout title="Security & Settings" breadcrumb="Settings">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-primary-container text-primary flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-headline text-lg font-semibold">Change Super Admin Password</h2>
              <p className="text-xs text-on-surface-variant">
                Minimum 12 characters with uppercase, lowercase, and at least one number.
              </p>
            </div>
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
              navigate('/admin/login', { replace: true });
            }}
            className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-error-container text-on-error-container text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Revoke All Sessions &amp; Sign Out</span>
          </button>
        </section>
      </div>
    </AdminLayout>
  );
}
