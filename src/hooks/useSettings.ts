import { useState, useEffect } from 'react';
import { AppProfile, AppSettings } from '../types';

export const INITIAL_PROFILE: AppProfile = {
  name: 'Chef Rafael',
  role: 'Proprietário / Chef Executivo',
  email: 'rafael@restaurantecentral.mz',
  avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD2-Fu1-Mau2_DmmkxeL-ODN8mR_ENuHq5YmcI1Mz_WpRTn606iGT-AFQcgPeEDHtx_r8HMi1oF9Cidmede3hqhuYONOE8g9iUTEvKBaHdPkICqin_CVKjw1q26oWLVzhe8GxNhLSM1gMEgABFReoRUnUsXy2H0lxK8_YXekS4Bo3yVY42D9p_5ZgR4XljYhs29CoJsmYHZney0oXIaKJCdshb7SoVRzrWMNHOA7RwP',
  plan: 'Pro',
  planExpiresDays: 28,
  planRenewalDate: '26/11/2026'
};

export const INITIAL_SETTINGS: AppSettings = {
  currency: 'MT',
  currencySymbol: 'MT',
  unitSystem: 'metric',
  posConnected: true,
  posLastSync: 'Sincronizado há 5m',
  integrations: {
    posCentral: true,
    whatsappAlerts: true,
    emailAccounting: false
  },
  wasteToleranceTarget: 3.0
};

export const useSettings = () => {
  const [profile, setProfile] = useState<AppProfile>(() => {
    try {
      const saved = localStorage.getItem('estokio_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PROFILE;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('estokio_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_SETTINGS;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    localStorage.setItem('estokio_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('estokio_settings', JSON.stringify(settings));
  }, [settings]);

  const updateProfile = (updates: Partial<AppProfile>) => {
    setProfile(prev => ({ ...prev, ...updates }));
  };

  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const toggleIntegration = (key: keyof AppSettings['integrations']) => {
    setSettings(prev => ({
      ...prev,
      integrations: {
        ...prev.integrations,
        [key]: !prev.integrations[key]
      }
    }));
  };

  const syncNow = async (): Promise<void> => {
    setIsSyncing(true);
    setJustSynced(false);
    return new Promise(resolve => {
      setTimeout(() => {
        setIsSyncing(false);
        setJustSynced(true);
        setSettings(prev => ({
          ...prev,
          posConnected: true,
          posLastSync: 'Sincronizado agora'
        }));
        setTimeout(() => setJustSynced(false), 4000);
        resolve();
      }, 1200);
    });
  };

  const formatCurrency = (amount: number): string => {
    const symbol = settings.currencySymbol || 'MT';
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M ${symbol}`;
    }
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}k ${symbol}`;
    }
    return `${amount.toLocaleString('pt-MZ', { maximumFractionDigits: 1 })} ${symbol}`;
  };

  return {
    profile,
    updateProfile,
    settings,
    updateSettings,
    toggleIntegration,
    syncNow,
    isSyncing,
    justSynced,
    formatCurrency
  };
};
