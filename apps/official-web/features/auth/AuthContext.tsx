'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, UserSession, LanguageCode } from '@/../../shared/types';

interface AuthContextType {
  user: UserSession | null;
  loading: boolean;
  login: (role: UserRole, email?: string) => void;
  loginWithInviteCode: (code: string) => boolean;
  completeOnboarding: (updatedProfile: Partial<UserSession>) => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  setLanguage: (lang: LanguageCode) => void;
}

const DEFAULT_USERS: Record<UserRole, UserSession> = {
  admin: {
    userId: 'u_admin_001',
    email: 'admin@jalsetu.odisha.gov.in',
    role: 'admin',
    fullName: 'Shri Ramesh Chandra Mohanty, IAS',
    language: 'en',
    onboardingCompleted: true,
  },
  officer: {
    userId: 'u_officer_001',
    email: 'officer.sambalpur@jalsetu.odisha.gov.in',
    mobile: '9437012345',
    role: 'officer',
    fullName: 'Er. Soumya Ranjan Das (AEE)',
    language: 'en',
    onboardingCompleted: true,
    assignedDistrictId: 'sambalpur',
    assignedBlockId: 'dhankauda',
    assignedSchemeIds: ['scheme_hirakud_01', 'scheme_attabira_02'],
  },
  operator: {
    userId: 'u_operator_001',
    email: 'operator.dhankauda@jalsetu.odisha.gov.in',
    mobile: '9861998877',
    role: 'operator',
    fullName: 'Jagannath Behera (Head Pump Operator)',
    language: 'or',
    onboardingCompleted: true,
    assignedDistrictId: 'sambalpur',
    assignedBlockId: 'dhankauda',
    assignedSchemeIds: ['scheme_hirakud_01'],
    assignedPumpIds: ['pmp_hrk_01', 'pmp_hrk_02', 'pmp_hrk_03'],
  },
  farmer: {
    userId: 'u_farmer_001',
    mobile: '9861234501',
    role: 'farmer',
    fullName: 'Baidyanath Pradhan',
    language: 'or',
    onboardingCompleted: true,
    farmerId: 'JAL-OD-000001',
    assignedDistrictId: 'sambalpur',
    assignedBlockId: 'dhankauda',
    assignedSchemeIds: ['scheme_hirakud_01'],
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('jalsetu_official_session');
      if (stored) {
        setUser(JSON.parse(stored));
      } else {
        // Default to Irrigation Officer for seamless evaluation of official dashboard
        setUser(DEFAULT_USERS.officer);
      }
    } catch {
      setUser(DEFAULT_USERS.officer);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveUser = (u: UserSession | null) => {
    setUser(u);
    if (u) {
      localStorage.setItem('jalsetu_official_session', JSON.stringify(u));
    } else {
      localStorage.removeItem('jalsetu_official_session');
    }
  };

  const login = (role: UserRole, email?: string) => {
    const base = DEFAULT_USERS[role] || DEFAULT_USERS.officer;
    const session: UserSession = {
      ...base,
      email: email || base.email,
    };
    saveUser(session);
  };

  const loginWithInviteCode = (code: string): boolean => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.startsWith('JAL-OFF-') || cleanCode === 'OFFICER2026') {
      const newUser: UserSession = {
        userId: `u_officer_${Date.now()}`,
        email: 'invited.officer@jalsetu.odisha.gov.in',
        role: 'officer',
        fullName: 'New Irrigation Officer',
        language: 'en',
        onboardingCompleted: false, // Compulsory onboarding required!
      };
      saveUser(newUser);
      return true;
    }
    if (cleanCode.startsWith('JAL-OP-') || cleanCode === 'OPERATOR2026') {
      const newUser: UserSession = {
        userId: `u_op_${Date.now()}`,
        mobile: '9800000000',
        role: 'operator',
        fullName: 'New Pump Operator',
        language: 'or',
        onboardingCompleted: false, // Compulsory onboarding required!
      };
      saveUser(newUser);
      return true;
    }
    return false;
  };

  const completeOnboarding = (updatedProfile: Partial<UserSession>) => {
    if (!user) return;
    const updated: UserSession = {
      ...user,
      ...updatedProfile,
      onboardingCompleted: true,
    };
    saveUser(updated);
  };

  const logout = () => {
    saveUser(null);
  };

  const switchRole = (role: UserRole) => {
    saveUser(DEFAULT_USERS[role] || DEFAULT_USERS.officer);
  };

  const setLanguage = (language: LanguageCode) => {
    if (!user) return;
    saveUser({ ...user, language });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithInviteCode,
        completeOnboarding,
        logout,
        switchRole,
        setLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
