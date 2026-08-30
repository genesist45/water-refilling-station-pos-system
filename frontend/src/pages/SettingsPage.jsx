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
