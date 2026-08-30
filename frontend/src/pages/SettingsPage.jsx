import { useState, useEffect, useRef } from 'react';
import { Upload, RotateCcw, Save, Loader2, Menu, LogOut, Globe, Image as ImageIcon } from 'lucide-react';
import Header from '../layouts/Header';
import AdminSidemenu from '../layouts/AdminSidemenu';
import Breadcrumb from '../components/Breadcrumb';
import Footer from '../layouts/Footer';
import Snackbar from '../components/Snackbar';
import AlertPopUp from '../components/AlertPopUp';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import {
  useSettings,
  DEFAULT_SYSTEM_NAME,
  DEFAULT_LOGO_URL,
} from '../context/SettingsContext';

const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];
const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2MB

const SettingsPage = () => {
  const { isClose } = useAuth();
  const { systemName, logoUrl, hasCustomLogo, updateSettings } = useSettings();

  const fileInputRef = useRef(null);
  const [title, setTitle] = useState(systemName);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [fileError, setFileError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ show: false, message: '', type: 'success' });

  // Sync input when SettingsContext finishes initial fetch
  useEffect(() => {
    setTitle(systemName);
  }, [systemName]);

  // Revoke object URL cleanly when file changes or component unmounts
  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileError('');

    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setFileError('Invalid file type. Please upload a PNG, JPG, JPEG, WebP, or SVG image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      setFileError('Logo file exceeds the 2MB limit. Please choose a smaller image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }

    setSelectedFile(file);
    setFilePreviewUrl(URL.createObjectURL(file));
    setRemoveLogo(false);
  };

  const handleResetLogo = () => {
    setFileError('');
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
      setFilePreviewUrl(null);
    }
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (hasCustomLogo) {
      setRemoveLogo(true);
    }
  };

  const handleCancelReset = () => {
    setRemoveLogo(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTitleError('');
    setFileError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('System / Business Title is required.');
      return;
    }
    if (trimmedTitle.length > 100) {
      setTitleError('System / Business Title must be 100 characters or fewer.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('system_name', trimmedTitle);

      if (selectedFile) {
        formData.append('logo', selectedFile);
      } else if (removeLogo) {
        formData.append('remove_logo', 'true');
      }

      const response = await api.post('/settings', formData);

      updateSettings(response.data);

      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
        setFilePreviewUrl(null);
      }
      setSelectedFile(null);
      setRemoveLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setSnackbar({
        show: true,
        message: 'System branding updated successfully.',
        type: 'success',
      });
    } catch (error) {
      const errors = error.response?.data?.errors;
      if (errors?.system_name?.[0]) setTitleError(errors.system_name[0]);
      if (errors?.logo?.[0]) setFileError(errors.logo[0]);

      const errMsg =
        errors?.system_name?.[0] ||
        errors?.logo?.[0] ||
        error.response?.data?.message ||
        'Failed to update system settings.';

      setSnackbar({
        show: true,
        message: errMsg,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const previewTitle = title.trim() || DEFAULT_SYSTEM_NAME;
  const previewLogo = filePreviewUrl
    ? filePreviewUrl
    : removeLogo
      ? DEFAULT_LOGO_URL
      : logoUrl;

  const canResetLogo = Boolean(selectedFile) || (hasCustomLogo && !removeLogo);

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="flex h-full w-full overflow-x-hidden">
      {snackbar.show && (
        <Snackbar
          message={snackbar.message}
          type={snackbar.type}
          duration={4000}
          onClose={() => setSnackbar((prev) => ({ ...prev, show: false }))}
        />
      )}

      <AdminSidemenu />

      <div className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden scrollbar-thin">
        <Header />
        <div className="flex flex-col justify-between min-h-[calc(100%-3.25rem)] w-full min-w-0">
          <div>
            <Breadcrumb />
            {isClose && (
              <div className="block md:hidden h-full w-full fixed bg-white z-8" />
            )}

            {!snackbar.show && <AlertPopUp />}

            <div className="w-full px-5 py-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Left Column: Branding Settings Form */}
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-dashed border-gray-400 bg-gray-50">
                    <h2 className="text-[18px] font-bold text-primary">
                      Branding & Identity
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Customize your station name and logo across the header, login page, receipts, footer, and browser tab.
                    </p>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* System / Business Title */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="system_name"
                          className="text-[14px] font-medium text-blue-900"
                        >
                          System / Business Title <span className="text-red-500">*</span>
                        </label>
                        <span className="text-xs text-gray-400">
                          {title.length} / 100
                        </span>
                      </div>
                      <input
                        id="system_name"
                        name="system_name"
                        type="text"
                        maxLength={100}
                        required
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          if (titleError) setTitleError('');
                        }}
                        placeholder="e.g., Aqua Springs"
                        disabled={saving}
                        className="w-full text-[15px] border border-gray-400 px-3 py-2 rounded-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      />
                      {titleError && (
                        <p className="text-xs text-red-600">{titleError}</p>
                      )}
                    </div>

                    {/* System Logo Upload */}
                    <div className="space-y-3">
                      <label
                        htmlFor="system_logo"
                        className="block text-[14px] font-medium text-blue-900"
                      >
                        System Logo
                      </label>

                      <div className="flex items-center gap-4 p-4 rounded-md border border-dashed border-gray-400 bg-gray-50">
                        <div className="h-16 w-16 shrink-0 rounded-md bg-primary flex items-center justify-center p-2 border border-gray-300">
                          <img
                            src={previewLogo}
                            alt={previewTitle}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {selectedFile
                              ? selectedFile.name
                              : removeLogo
                                ? 'Default logo will be restored on save'
                                : hasCustomLogo
                                  ? 'Custom logo active'
                                  : 'Default Aqua Springs logo'}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {selectedFile
                              ? `${formatBytes(selectedFile.size)} • Ready to upload`
                              : 'PNG, JPG, JPEG, WebP, or SVG (max 2MB)'}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-3">
                            <label
                              htmlFor="system_logo"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-100 text-white text-xs font-medium rounded-sm cursor-pointer transition-colors"
                            >
                              <Upload size={14} />
                              Choose Logo
                            </label>
                            <input
                              ref={fileInputRef}
                              id="system_logo"
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              onChange={handleFileChange}
                              disabled={saving}
                              className="hidden"
                            />

                            {canResetLogo && (
                              <button
                                type="button"
                                onClick={handleResetLogo}
                                disabled={saving}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-medium rounded-sm cursor-pointer transition-colors"
                              >
                                <RotateCcw size={14} />
                                Remove / Reset to Default Logo
                              </button>
                            )}

                            {removeLogo && hasCustomLogo && !selectedFile && (
                              <button
                                type="button"
                                onClick={handleCancelReset}
                                disabled={saving}
                                className="text-xs text-blue-700 hover:underline cursor-pointer"
                              >
                                Keep current logo
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {fileError && (
                        <p className="text-xs text-red-600">{fileError}</p>
                      )}
                    </div>

                    {/* Save Changes Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={saving || !title.trim()}
                        className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-100 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-2.5 px-4 rounded-sm cursor-pointer transition-colors"
                      >
                        {saving ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Saving Changes...
                          </>
                        ) : (
                          <>
                            <Save size={18} />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </form>

                {/* Right Column: Real-Time Live Preview */}
                <div className="bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-dashed border-gray-400 bg-gray-50 flex items-center justify-between">
                    <div>
                      <h2 className="text-[18px] font-bold text-primary">
                        Live Preview
                      </h2>
                      <p className="text-xs text-gray-500 mt-1">
                        Preview how your changes will appear before saving.
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full bg-blue-50 text-primary border border-blue-200">
                      Real-Time
                    </span>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Browser Tab Preview */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                        <Globe size={14} className="text-primary" />
                        Browser Tab Preview
                      </p>
                      <div className="rounded-md border border-gray-300 overflow-hidden bg-gray-200">
                        <div className="flex items-end px-3 pt-2 gap-1.5">
                          <div className="flex items-center gap-1.5 mr-2 pb-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-red-400 inline-block" />
                            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400 inline-block" />
                            <span className="h-2.5 w-2.5 rounded-full bg-green-400 inline-block" />
                          </div>
                          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-t-md border-t border-x border-gray-300 max-w-[260px]">
                            <img
                              src={previewLogo}
                              alt={previewTitle}
                              className="h-4 w-4 shrink-0 object-contain"
                            />
                            <span className="text-xs font-medium text-gray-700 truncate">
                              {previewTitle} | Dashboard
                            </span>
                          </div>
                        </div>
                        <div className="bg-white px-3 py-2 border-t border-gray-200 text-xs text-gray-400 font-mono truncate">
                          http://localhost:5173/admin-dashboard
                        </div>
                      </div>
                    </div>

                    {/* Header Bar Preview */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                        <ImageIcon size={14} className="text-primary" />
                        Header Bar Preview
                      </p>
                      <div className="rounded-md overflow-hidden border border-gray-300 shadow-xs">
                        <div className="flex items-center justify-between h-13 w-full bg-primary px-5">
                          <div className="flex items-center gap-4 min-w-0">
                            <span className="p-1 text-white">
                              <Menu size={24} />
                            </span>
                            <img
                              src={previewLogo}
                              alt={previewTitle}
                              className="h-8 max-w-[140px] object-contain"
                            />
                          </div>
                          <LogOut size={18} className="text-white shrink-0" />
                        </div>
                        <div className="bg-white px-5 py-2.5 border-b border-dashed border-gray-300 text-xs font-bold text-primary">
                          DASHBOARD
                        </div>
                        <div className="bg-gray-50 px-5 py-3 text-center border-t border-gray-200">
                          <p className="text-primary-500 text-[12px]">
                            Copyright @2025{' '}
                            <span className="font-medium text-blue-700">
                              {previewTitle}
                            </span>
                            . All rights reserved
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Login & Receipt Branding Snippet */}
                    <div className="rounded-md border border-gray-200 bg-gray-50 p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                          Login &amp; POS Receipt Title
                        </p>
                        <p className="text-base font-bold text-primary truncate mt-1">
                          {previewTitle}
                        </p>
                        <p className="text-xs text-gray-500">POS System</p>
                      </div>
                      <img
                        src={previewLogo}
                        alt={previewTitle}
                        className="h-12 max-w-[100px] object-contain shrink-0"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Footer />
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
