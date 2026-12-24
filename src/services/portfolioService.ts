import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import {
  DEFAULT_CV,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SKILLS,
} from '../data/verifiedCvDefaults';
import {
  OperationType,
  type AnalyticsEvent,
  type AnalyticsEventType,
  type ContactMessage,
  type CvDocument,
  type ExperienceEntry,
  type MediaAsset,
  type PortfolioProject,
  type ProfilePhoto,
  type SiteProfile,
  type SkillItem,
} from '../types/portfolio';
import { db, handleFirestoreError, storage } from './firebase';

const MAX_STR = {
  fullName: 120,
  displayName: 80,
  headline: 160,
  subheadline: 160,
  introduction: 600,
  biography: 4000,
  location: 120,
  email: 140,
  phone: 40,
  url: 2000,
  shortUrl: 500,
  title: 160,
  shortDescription: 350,
  overview: 2000,
  detail: 1500,
  impl: 2500,
};

function clip(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || `project-${Date.now()}`;
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Image Optimization before Firebase Storage Upload
// ---------------------------------------------------------------------------
export async function optimizeImageFile(
  file: File,
  maxWidth = 960,
  quality = 0.78,
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Unsupported file format. Please select JPG, JPEG, PNG, or WebP.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image exceeds 15MB maximum upload size.');
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, width: img.width, height: img.height, mimeType: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outMime = 'image/webp';
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size > 0) {
              URL.revokeObjectURL(objectUrl);
              resolve({ blob, width: targetW, height: targetH, mimeType: blob.type || outMime });
              return;
            }
            // Fallback to compact JPEG if browser lacks WebP encoding
            canvas.toBlob(
              (jpegBlob) => {
                URL.revokeObjectURL(objectUrl);
                if (!jpegBlob) {
                  resolve({ blob: file, width: img.width, height: img.height, mimeType: file.type });
                  return;
                }
                resolve({ blob: jpegBlob, width: targetW, height: targetH, mimeType: 'image/jpeg' });
              },
              'image/jpeg',
              0.8,
            );
          },
          outMime,
          quality,
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode selected image file.'));
    };
    img.src = objectUrl;
  });
}

const FIRESTORE_BLOB_CHUNK_CHARS = 500_000;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not encode file for upload.'));
    reader.readAsDataURL(blob);
  });
}

function normalizeUploadMime(mime: string, originalName: string): string {
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'image/png') return 'image/png';
  if (mime === 'image/webp') return 'image/webp';
  if (mime === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf')) return 'application/pdf';
  return 'image/webp';
}

export async function uploadFileToStorage(
  blobOrFile: Blob | File,
  _folder: 'profile-photos' | 'project-media' | 'cv-files',
  originalName: string,
): Promise<{ url: string; storagePath: string; sizeBytes: number }> {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'upload.webp';
  const mimeType = normalizeUploadMime(blobOrFile.type, safeName);
  const base64 = await blobToBase64(blobOrFile);

  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += FIRESTORE_BLOB_CHUNK_CHARS) {
    chunks.push(base64.slice(offset, offset + FIRESTORE_BLOB_CHUNK_CHARS));
  }
  if (chunks.length === 0) {
    throw new Error('Selected file is empty.');
  }
  if (chunks.length > 30) {
    throw new Error('File is too large for upload. Please choose a smaller image or PDF (under 8MB).');
  }

  const blobId = `blob_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'uploaded_blobs', blobId), {
      fileName: safeName,
      mimeType,
      sizeBytes: blobOrFile.size,
      chunkCount: chunks.length,
      createdAt: serverTimestamp(),
    });
    await Promise.all(
      chunks.map((chunkData, i) =>
        setDoc(doc(db, 'uploaded_blobs', blobId, 'chunks', String(i)), {
          index: i,
          data: chunkData,
        }),
      ),
    );
    return {
      url: `/api/media/${blobId}`,
      storagePath: `firestore-blob:${blobId}`,
      sizeBytes: blobOrFile.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `uploaded_blobs/${blobId}`);
  }
}

export async function deleteFileFromStorage(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  if (storagePath.startsWith('firestore-blob:')) {
    const blobId = storagePath.slice('firestore-blob:'.length);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) return;
    try {
      const metaSnap = await getDoc(doc(db, 'uploaded_blobs', blobId));
      const chunkCount = metaSnap.exists() ? Number(metaSnap.data()?.chunkCount || 0) : 0;
      for (let i = 0; i < chunkCount; i += 1) {
        await deleteDoc(doc(db, 'uploaded_blobs', blobId, 'chunks', String(i))).catch(() => undefined);
      }
      await deleteDoc(doc(db, 'uploaded_blobs', blobId));
    } catch (err) {
      console.warn('Blob cleanup notice:', err);
    }
    return;
  }
  try {
    const fileRef = ref(storage, storagePath);
    await deleteObject(fileRef);
  } catch (err) {
    console.warn('Storage file cleanup notice:', err);
  }
}

// ---------------------------------------------------------------------------
// Public Portfolio Queries
// ---------------------------------------------------------------------------
export async function fetchSiteProfile(): Promise<SiteProfile> {
  const path = 'site_profile/main';
  try {
    const snap = await getDoc(doc(db, 'site_profile', 'main'));
    if (snap.exists()) {
      return { ...DEFAULT_PROFILE, ...(snap.data() as Partial<SiteProfile>) };
    }
    return DEFAULT_PROFILE;
  } catch (error) {
    console.warn('Using default verified profile (Firestore read fallback):', error);
    return DEFAULT_PROFILE;
  }
}

export async function saveSiteProfile(profile: SiteProfile): Promise<void> {
  const path = 'site_profile/main';
  try {
    await setDoc(doc(db, 'site_profile', 'main'), {
      fullName: clip(profile.fullName, MAX_STR.fullName),
      displayName: clip(profile.displayName, MAX_STR.displayName),
      headline: clip(profile.headline, MAX_STR.headline),
      subheadline: clip(profile.subheadline, MAX_STR.subheadline),
      introduction: clip(profile.introduction, MAX_STR.introduction),
      biography: clip(profile.biography, MAX_STR.biography),
      location: clip(profile.location, MAX_STR.location),
      email: clip(profile.email, 120),
      phone: clip(profile.phone, MAX_STR.phone),
      whatsapp: clip(profile.whatsapp, MAX_STR.phone),
      githubUrl: clip(profile.githubUrl, 300),
      linkedinUrl: clip(profile.linkedinUrl, 300),
      studioUrl: clip(profile.studioUrl, 300),
      sammieStudioNote: clip(profile.sammieStudioNote, 500),
      availabilityStatus: profile.availabilityStatus,
      showAvailability: Boolean(profile.showAvailability),
      activePhotoId: clip(profile.activePhotoId, 128),
      activePhotoUrl: clip(profile.activePhotoUrl, MAX_STR.url),
      activePhotoAlt: clip(profile.activePhotoAlt, 200),
      activePhotoFocus: clip(profile.activePhotoFocus || '50% 20%', 40),
      carouselPhotos: (profile.carouselPhotos || []).slice(0, 8).map((item) => ({
        id: clip(item.id, 128),
        title: clip(item.title, 120),
        url: clip(item.url, MAX_STR.url),
        altText: clip(item.altText, 200),
        focalPoint: clip(item.focalPoint || '50% 20%', 40),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublishedProjects(): Promise<PortfolioProject[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(50),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PortfolioProject, 'id'>) }))
      .filter((p) => !p.isPlaceholder);
    return items.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error) {
    console.warn('No published projects loaded (Firestore read fallback):', error);
    return [];
  }
}

export async function fetchAllProjectsAdmin(): Promise<PortfolioProject[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PortfolioProject, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectAdmin(
  project: Omit<PortfolioProject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; isNew?: boolean },
): Promise<string> {
  const id = project.id && /^[a-zA-Z0-9_-]+$/.test(project.id) ? project.id : `proj_${Date.now()}`;
  const path = `projects/${id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'projects', id));
    const createdAtValue = existingSnap.exists()
      ? existingSnap.data().createdAt
      : serverTimestamp();

    await setDoc(doc(db, 'projects', id), {
      slug: sanitizeSlug(project.slug || project.title),
      title: clip(project.title, MAX_STR.title),
      category: project.category,
      shortDescription: clip(project.shortDescription, MAX_STR.shortDescription),
      overview: clip(project.overview, MAX_STR.overview),
      problemSolved: clip(project.problemSolved, MAX_STR.detail),
      objectives: clip(project.objectives, MAX_STR.detail),
      roleAndContribution: clip(project.roleAndContribution, MAX_STR.detail),
      implementationDetails: clip(project.implementationDetails, MAX_STR.impl),
      challengesAndSolutions: clip(project.challengesAndSolutions, MAX_STR.overview),
      technologies: (project.technologies || []).slice(0, 15).map((t) => clip(t, 60)).filter(Boolean),
      coverImageUrl: clip(project.coverImageUrl, MAX_STR.url),
      screenshots: (project.screenshots || []).slice(0, 12).map((s) => clip(s, MAX_STR.url)).filter(Boolean),
      liveUrl: clip(project.liveUrl, MAX_STR.shortUrl),
      githubUrl: clip(project.githubUrl, MAX_STR.shortUrl),
      completionDate: clip(project.completionDate, 40),
      status: project.status === 'draft' ? 'draft' : 'published',
      displayOrder: Math.max(0, Number(project.displayOrder) || 0),
      featured: Boolean(project.featured),
      isPlaceholder: Boolean(project.isPlaceholder),
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectAdmin(id: string): Promise<void> {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Profile Photos Library (Private Admin Library + Active Site Reference)
// ---------------------------------------------------------------------------
export async function fetchProfilePhotosAdmin(): Promise<ProfilePhoto[]> {
  const path = 'profile_photos';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProfilePhoto, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addProfilePhotoAdmin(photo: Omit<ProfilePhoto, 'id' | 'createdAt'>): Promise<string> {
  const id = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `profile_photos/${id}`;
  try {
    await setDoc(doc(db, 'profile_photos', id), {
      title: clip(photo.title || 'Portrait', 120),
      url: clip(photo.url, MAX_STR.url),
      storagePath: clip(photo.storagePath, 300),
      altText: clip(photo.altText || 'Adeniran Samuel Portrait', 200),
      focalPoint: clip(photo.focalPoint || '50% 20%', 40),
      mimeType: clip(photo.mimeType, 40),
      sizeBytes: Number(photo.sizeBytes) || 0,
      width: Number(photo.width) || 0,
      height: Number(photo.height) || 0,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProfilePhotoMetaAdmin(
  id: string,
  fields: { title: string; altText: string; focalPoint: string },
): Promise<void> {
  const path = `profile_photos/${id}`;
  try {
    await updateDoc(doc(db, 'profile_photos', id), {
      title: clip(fields.title, 120),
      altText: clip(fields.altText, 200),
      focalPoint: clip(fields.focalPoint, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProfilePhotoAdmin(photo: ProfilePhoto): Promise<void> {
  const path = `profile_photos/${photo.id}`;
  try {
    await deleteDoc(doc(db, 'profile_photos', photo.id));
    await deleteFileFromStorage(photo.storagePath);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Central Media Library
// ---------------------------------------------------------------------------
export async function fetchMediaLibraryAdmin(): Promise<MediaAsset[]> {
  const path = 'media_library';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaAsset, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addMediaAssetAdmin(asset: Omit<MediaAsset, 'id' | 'createdAt'>): Promise<string> {
  const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `media_library/${id}`;
  try {
    await setDoc(doc(db, 'media_library', id), {
      title: clip(asset.title || 'Media Asset', 140),
      category: asset.category,
      url: clip(asset.url, MAX_STR.url),
      storagePath: clip(asset.storagePath, 300),
      altText: clip(asset.altText, 200),
      mimeType: clip(asset.mimeType, 40),
      sizeBytes: Number(asset.sizeBytes) || 0,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMediaAssetAdmin(asset: MediaAsset): Promise<void> {
  const path = `media_library/${asset.id}`;
  try {
    await deleteDoc(doc(db, 'media_library', asset.id));
    await deleteFileFromStorage(asset.storagePath);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Skills & Experiences
// ---------------------------------------------------------------------------
export async function fetchSkills(): Promise<SkillItem[]> {
  try {
    const q = query(collection(db, 'skills'), orderBy('displayOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SKILLS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillItem, 'id'>) }));
  } catch {
    return DEFAULT_SKILLS;
  }
}

export async function saveSkillAdmin(skill: Omit<SkillItem, 'id' | 'updatedAt'> & { id?: string }): Promise<string> {
  const id = skill.id && /^[a-zA-Z0-9_-]+$/.test(skill.id) ? skill.id : `skill_${Date.now()}`;
  const path = `skills/${id}`;
  try {
    await setDoc(doc(db, 'skills', id), {
      name: clip(skill.name, 100),
      category: skill.category,
      description: clip(skill.description, 300),
      displayOrder: Math.max(0, Number(skill.displayOrder) || 0),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSkillAdmin(id: string): Promise<void> {
  const path = `skills/${id}`;
  try {
    await deleteDoc(doc(db, 'skills', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchExperiences(): Promise<ExperienceEntry[]> {
  try {
    const q = query(collection(db, 'experiences'), orderBy('displayOrder', 'asc'), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_EXPERIENCES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExperienceEntry, 'id'>) }));
  } catch {
    return DEFAULT_EXPERIENCES;
  }
}

export async function saveExperienceAdmin(
  entry: Omit<ExperienceEntry, 'id' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const id = entry.id && /^[a-zA-Z0-9_-]+$/.test(entry.id) ? entry.id : `exp_${Date.now()}`;
  const path = `experiences/${id}`;
  try {
    await setDoc(doc(db, 'experiences', id), {
      kind: entry.kind,
      title: clip(entry.title, 140),
      organization: clip(entry.organization, 160),
      period: clip(entry.period, 60),
      highlights: (entry.highlights || []).slice(0, 10).map((h) => clip(h, 400)).filter(Boolean),
      displayOrder: Math.max(0, Number(entry.displayOrder) || 0),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExperienceAdmin(id: string): Promise<void> {
  const path = `experiences/${id}`;
  try {
    await deleteDoc(doc(db, 'experiences', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// CV Document Management
// ---------------------------------------------------------------------------
export async function fetchPublicCv(): Promise<CvDocument | null> {
  try {
    const q = query(collection(db, 'cv_documents'), where('allowDownload', '==', true), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...(d.data() as Omit<CvDocument, 'id'>) };
    }
    // Check if an admin explicitly set allowDownload: false on current
    const allSnap = await getDocs(query(collection(db, 'cv_documents'), limit(1))).catch(() => null);
    if (!allSnap || !allSnap.empty) return null;
    return DEFAULT_CV;
  } catch {
    // Fallback check: if document 'current' exists and is disabled, getDoc throws permission-denied
    try {
      const cur = await getDoc(doc(db, 'cv_documents', 'current'));
      if (cur.exists()) {
        return { id: cur.id, ...(cur.data() as Omit<CvDocument, 'id'>) };
      }
      return DEFAULT_CV;
    } catch {
      return null;
    }
  }
}

export async function fetchCvAdmin(): Promise<CvDocument | null> {
  const path = 'cv_documents/current';
  try {
    const snap = await getDoc(doc(db, 'cv_documents', 'current'));
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<CvDocument, 'id'>) };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCvAdmin(cv: Omit<CvDocument, 'id' | 'updatedAt'>): Promise<void> {
  const path = 'cv_documents/current';
  try {
    await setDoc(doc(db, 'cv_documents', 'current'), {
      title: clip(cv.title, 140),
      fileName: clip(cv.fileName, 180),
      fileUrl: clip(cv.fileUrl, MAX_STR.url),
      storagePath: clip(cv.storagePath, 300),
      fileSizeBytes: Number(cv.fileSizeBytes) || 0,
      allowDownload: Boolean(cv.allowDownload),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCvAdmin(storagePath?: string): Promise<void> {
  const path = 'cv_documents/current';
  try {
    await deleteDoc(doc(db, 'cv_documents', 'current'));
    await deleteFileFromStorage(storagePath);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Contact Messages (PII Isolated)
// ---------------------------------------------------------------------------
export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  _gotcha?: string;
}): Promise<void> {
  // 1. Validate cleanly through backend API endpoint first
  const res = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Could not validate contact message.');
  }

  // 2. Persist securely into Firestore contact_messages (write-only for visitors)
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `contact_messages/${id}`;
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      name: clip(payload.name, 100),
      email: clip(payload.email, 140),
      subject: clip(payload.subject, 160),
      message: clip(payload.message, 3000),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  const path = 'contact_messages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markMessageReadAdmin(id: string, read: boolean): Promise<void> {
  const path = `contact_messages/${id}`;
  try {
    await updateDoc(doc(db, 'contact_messages', id), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessageAdmin(id: string): Promise<void> {
  const path = `contact_messages/${id}`;
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Privacy-Conscious Analytics (Zero PII, Real Recorded Events Only)
// ---------------------------------------------------------------------------
function detectDeviceCategory(): 'desktop' | 'tablet' | 'mobile' {
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function detectBrowserCategory(): string {
  const ua = navigator.userAgent;
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  return 'Other';
}

export async function trackAnalyticsEvent(
  eventType: AnalyticsEventType,
  path: string,
  projectSlug = '',
): Promise<void> {
  // Never track inside admin workspace
  if (path.startsWith('/admin')) return;
  const id = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    const refHost = document.referrer ? new URL(document.referrer).hostname.slice(0, 120) : 'Direct';
    await setDoc(doc(db, 'analytics_events', id), {
      eventType,
      path: clip(path || '/', 200),
      projectSlug: clip(projectSlug, 120),
      deviceCategory: detectDeviceCategory(),
      browserCategory: clip(detectBrowserCategory(), 40),
      referrer: clip(refHost, 200),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Analytics must never interrupt UX if offline
  }
}

export async function fetchAnalyticsEventsAdmin(): Promise<AnalyticsEvent[]> {
  const path = 'analytics_events';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnalyticsEvent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// One-time Verified CV Seed Helper for Admin Initialization
// ---------------------------------------------------------------------------
export async function seedVerifiedDefaultsToFirestore(): Promise<void> {
  await saveSiteProfile(DEFAULT_PROFILE);
  await saveCvAdmin({
    title: DEFAULT_CV.title,
    fileName: DEFAULT_CV.fileName,
    fileUrl: DEFAULT_CV.fileUrl,
    allowDownload: DEFAULT_CV.allowDownload,
  });
  for (const exp of DEFAULT_EXPERIENCES) {
    await saveExperienceAdmin(exp);
  }
  for (const skill of DEFAULT_SKILLS) {
    await saveSkillAdmin(skill);
  }
}

export async function removeLegacyStarterProjectsAdmin(projectIds: string[]): Promise<number> {
  let removed = 0;
  for (const id of projectIds) {
    await deleteProjectAdmin(id);
    removed += 1;
  }
  return removed;
}
