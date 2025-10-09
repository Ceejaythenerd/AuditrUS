import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { User, Building2, Shield, Bell, Save, Edit2 } from 'lucide-react';

export function SettingsView() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [profileData, setProfileData] = useState({
    full_name: profile?.full_name || '',
    email: profile?.email || '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [firmData, setFirmData] = useState({
    name: '',
    slug: '',
  });

  useEffect(() => {
    if (profile) {
      setProfileData({
        full_name: profile.full_name || '',
        email: profile.email || '',
      });
      fetchFirmData();
    }
  }, [profile]);

  const fetchFirmData = async () => {
    if (!profile?.firm_id) return;

    const { data } = await supabase
      .from('firms')
      .select('name, slug')
      .eq('id', profile.firm_id)
      .single();

    if (data) {
      setFirmData(data);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: profileData.full_name,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile?.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Profile updated successfully!');
      setEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    }

    setSaving(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      setSaving(false);
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      setSaving(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: passwordData.newPassword,
    });

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Password changed successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setTimeout(() => setSuccess(''), 3000);
    }

    setSaving(false);
  };

  const tabs = [
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'firm', name: 'Firm Settings', icon: Building2 },
    { id: 'security', name: 'Security', icon: Shield },
    { id: 'notifications', name: 'Notifications', icon: Bell },
  ];

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Settings</h1>
        <p className="text-gray-600 mt-2 dark:text-slate-300">Manage your account and preferences</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg dark:bg-emerald-500/10 dark:border-emerald-500/40 dark:text-emerald-200">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-50 text-blue-700 font-medium dark:bg-blue-500/20 dark:text-blue-200'
                      : 'text-gray-700 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow dark:bg-slate-800 dark:shadow-slate-900/40 dark:text-slate-100">
            {activeTab === 'profile' && (
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">Profile Information</h2>
                  {!editing && (
                    <button
                      onClick={() => setEditing(true)}
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium dark:text-blue-300 dark:hover:text-blue-200"
                    >
                      <Edit2 className="h-4 w-4" />
                      Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                      {profile?.full_name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-slate-300">Profile Picture</p>
                      <button
                        type="button"
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium mt-1 dark:text-blue-300 dark:hover:text-blue-200"
                      >
                        Change photo
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                      Full Name
                    </label>
                    <input
                      id="full_name"
                      type="text"
                      value={profileData.full_name}
                      onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                      disabled={!editing}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:border-slate-600 dark:text-slate-100 disabled:bg-gray-50 disabled:text-gray-500 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={profileData.email}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 dark:bg-slate-800/60 dark:border-slate-600 dark:text-slate-300"
                    />
                    <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">Email cannot be changed</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">Role</label>
                    <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-slate-800/60 dark:border-slate-600">
                      <span className="text-gray-700 capitalize dark:text-slate-200">{profile?.role}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">Account Status</label>
                    <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-slate-800/60 dark:border-slate-600">
                      <span className={`font-medium ${profile?.is_active ? 'text-green-600 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'}`}>
                        {profile?.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">Member Since</label>
                    <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-slate-800/60 dark:border-slate-600">
                      <span className="text-gray-700 dark:text-slate-200">
                        {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        }) : 'N/A'}
                      </span>
                    </div>
                  </div>

                  {editing && (
                    <div className="flex gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(false);
                          setProfileData({
                            full_name: profile?.full_name || '',
                            email: profile?.email || '',
                          });
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
                      >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {activeTab === 'firm' && (
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6 dark:text-slate-100">Firm Information</h2>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">Firm Name</label>
                    <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-slate-800/60 dark:border-slate-600">
                      <span className="text-gray-700 dark:text-slate-200">{firmData.name || 'Not set'}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">Firm Slug</label>
                    <div className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-slate-800/60 dark:border-slate-600">
                      <span className="text-gray-700 dark:text-slate-200">{firmData.slug || 'Not set'}</span>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-blue-500/10 dark:border-blue-500/40">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Note:</strong> Firm settings can only be modified by firm administrators. Contact your firm admin to update these settings.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6 dark:text-slate-100">Change Password</h2>

                <form onSubmit={handlePasswordChange} className="space-y-6">
                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:border-slate-600 dark:text-slate-100"
                      placeholder="Enter new password"
                    />
                    <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">Must be at least 8 characters</p>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                      Confirm New Password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:border-slate-600 dark:text-slate-100"
                      placeholder="Confirm new password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving || !passwordData.newPassword || !passwordData.confirmPassword}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    <Shield className="h-4 w-4" />
                    {saving ? 'Updating...' : 'Update Password'}
                  </button>
                </form>

                <div className="mt-8 pt-8 border-t border-gray-200 dark:border-slate-700">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 dark:text-slate-100">Two-Factor Authentication</h3>
                  <p className="text-sm text-gray-600 mb-4 dark:text-slate-300">
                    Add an extra layer of security to your account by enabling two-factor authentication.
                  </p>
                  <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium dark:border-slate-600 dark:hover:bg-slate-700">
                    Enable 2FA (Coming Soon)
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6 dark:text-slate-100">Notification Preferences</h2>

                <div className="space-y-6">
                  <div className="flex items-start justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-slate-100">Email Notifications</h3>
                      <p className="text-sm text-gray-600 mt-1 dark:text-slate-300">
                        Receive email notifications for important updates
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-start justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-slate-100">Workpaper Comments</h3>
                      <p className="text-sm text-gray-600 mt-1 dark:text-slate-300">
                        Get notified when someone comments on your workpapers
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-start justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-slate-100">Review Requests</h3>
                      <p className="text-sm text-gray-600 mt-1 dark:text-slate-300">
                        Notify when workpapers are ready for review
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-start justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-slate-100">Team Mentions</h3>
                      <p className="text-sm text-gray-600 mt-1 dark:text-slate-300">
                        Get notified when someone mentions you
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-start justify-between py-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-slate-100">Weekly Summary</h3>
                      <p className="text-sm text-gray-600 mt-1 dark:text-slate-300">
                        Receive a weekly summary of your engagement activity
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
