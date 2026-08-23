import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/axios';

export const DEFAULT_SYSTEM_NAME = 'Aqua Springs';
export const DEFAULT_LOGO_URL = '/images/Aqua2.png';

const ROUTE_TITLES = {
  '/': 'Login',
  '/admin-dashboard': 'Dashboard',
  '/inventory': 'Products',
  '/new-sales': 'New Transaction',
  '/sales': 'Sales History',
  '/expenses': 'Expenses',
  '/netProfit': 'Profit Reports',
  '/reports': 'Reports',
  '/users': 'Users',
  '/settings': 'Settings',
};

const withCacheBust = (url) => {
  if (!url) return null;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${Date.now()}`;
};

const SettingsContext = createContext({
  systemName: DEFAULT_SYSTEM_NAME,
  logoUrl: DEFAULT_LOGO_URL,
  rawLogoUrl: null,
  hasCustomLogo: false,
  loading: true,
  updateSettings: () => {},
  refreshSettings: async () => {},
});

export const SettingsProvider = ({ children }) => {
  const location = useLocation();
  const [systemName, setSystemName] = useState(DEFAULT_SYSTEM_NAME);
  const [rawLogoUrl, setRawLogoUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySettingsPayload = useCallback((payload, cacheBust = false) => {
    if (!payload) return;

    const nextName =
      (payload.system_name ?? payload.systemName ?? '').trim() || DEFAULT_SYSTEM_NAME;
    const incomingLogo =
      payload.logo_url !== undefined ? payload.logo_url : payload.logoUrl;

    setSystemName(nextName);
    if (incomingLogo) {
      setRawLogoUrl(cacheBust ? withCacheBust(incomingLogo) : incomingLogo);
    } else if (incomingLogo === null || incomingLogo === '') {
      setRawLogoUrl(null);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const response = await api.get('/settings');
      applySettingsPayload(response.data, false);
    } catch (error) {
      // Gracefully fall back to defaults if settings cannot be fetched
      console.error('Failed to fetch system settings:', error);
    } finally {
      setLoading(false);
    }
  }, [applySettingsPayload]);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettings = useCallback(
    (newSettings) => {
      applySettingsPayload(newSettings, true);
    },
    [applySettingsPayload]
  );

  const logoUrl = rawLogoUrl || DEFAULT_LOGO_URL;
  const hasCustomLogo = Boolean(rawLogoUrl);

  // Sync browser tab title with systemName and current route
  useEffect(() => {
    const pageTitle = ROUTE_TITLES[location.pathname];
    document.title = pageTitle
      ? `${systemName} | ${pageTitle}`
      : `${systemName} | Water Refilling POS`;
  }, [systemName, location.pathname]);

  // Sync browser favicon with active logoUrl
  useEffect(() => {
    let iconLink = document.querySelector("link[rel~='icon']");
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.removeAttribute('type');
    iconLink.href = logoUrl;
  }, [logoUrl]);

  return (
    <SettingsContext.Provider
      value={{
        systemName,
        logoUrl,
        rawLogoUrl,
        hasCustomLogo,
        loading,
        updateSettings,
        refreshSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
