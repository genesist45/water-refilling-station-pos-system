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
