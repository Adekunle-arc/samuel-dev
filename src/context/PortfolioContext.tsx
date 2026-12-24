import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DEFAULT_CV,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SKILLS,
} from '../data/verifiedCvDefaults';
import { auth, testConnection } from '../services/firebase';
import {
  fetchExperiences,
  fetchPublicCv,
  fetchPublishedProjects,
  fetchSiteProfile,
  fetchSkills,
} from '../services/portfolioService';
import type {
  CvDocument,
  ExperienceEntry,
  PortfolioProject,
  SiteProfile,
  SkillItem,
} from '../types/portfolio';

interface PortfolioContextValue {
  profile: SiteProfile;
  projects: PortfolioProject[];
  skills: SkillItem[];
  experiences: ExperienceEntry[];
  cv: CvDocument | null;
  loading: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  refreshPublicData: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_PROFILE);
  const [projects, setProjects] = useState<PortfolioProject[]>(DEFAULT_PROJECTS);
  const [skills, setSkills] = useState<SkillItem[]>(DEFAULT_SKILLS);
  const [experiences, setExperiences] = useState<ExperienceEntry[]>(DEFAULT_EXPERIENCES);
  const [cv, setCv] = useState<CvDocument | null>(DEFAULT_CV);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshPublicData = useCallback(async () => {
    try {
      const [nextProfile, nextProjects, nextSkills, nextExp, nextCv] = await Promise.all([
        fetchSiteProfile(),
        fetchPublishedProjects(),
        fetchSkills(),
        fetchExperiences(),
        fetchPublicCv(),
      ]);
      setProfile(nextProfile);
      setProjects(nextProjects);
      setSkills(nextSkills);
      setExperiences(nextExp);
      setCv(nextCv);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isFirebaseAdmin = Boolean(
    firebaseUser &&
      firebaseUser.email?.toLowerCase() === 'samadeniran15@gmail.com' &&
      firebaseUser.emailVerified,
  );

  return (
    <PortfolioContext.Provider
      value={{
        profile,
        projects,
        skills,
        experiences,
        cv,
        loading,
        firebaseUser,
        authReady,
        isFirebaseAdmin,
        refreshPublicData,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
