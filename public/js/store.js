// Complete Firestore data & media upload service (100% pure browser JS)
import {
  DEFAULT_CV,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_SKILLS,
} from './config.js';
import {
  db,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
} from './firebase.js';
import { clip, slugify } from './utils.js';

const BLOB_CHUNK_SIZE = 700000; // <= 750000 chars rule limit

// ---------------------------------------------------------------------------
// Public Reads
// ---------------------------------------------------------------------------
export async function fetchSiteProfile() {
  try {
    const snap = await getDoc(doc(db, 'site_profile', 'main'));
    if (snap.exists()) {
      return { ...DEFAULT_PROFILE, ...snap.data() };
    }
    return { ...DEFAULT_PROFILE };
  } catch (err) {
    console.warn('Profile read fallback:', err);
    return { ...DEFAULT_PROFILE };
  }
}

export async function fetchPublicCv() {
  try {
    const q = query(collection(db, 'cv_documents'), where('allowDownload', '==', true), limit(5));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...d.data() };
    }
    return { ...DEFAULT_CV };
  } catch {
    return { ...DEFAULT_CV };
  }
}

export async function fetchPublishedProjects() {
  try {
    const q = query(collection(db, 'projects'), where('status', '==', 'published'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => !p.isPlaceholder)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (err) {
    console.warn('Projects read fallback:', err);
    return [];
  }
}

export async function fetchSkills() {
  try {
    const q = query(collection(db, 'skills'), orderBy('displayOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) return [...DEFAULT_SKILLS];
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [...DEFAULT_SKILLS];
  }
}

export async function fetchExperiences() {
  try {
    const q = query(collection(db, 'experiences'), orderBy('displayOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) return [...DEFAULT_EXPERIENCES];
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [...DEFAULT_EXPERIENCES];
  }
}

export async function loadPublicBundle() {
  const [profile, cv, projects, skills, experiences] = await Promise.all([
    fetchSiteProfile(),
    fetchPublicCv(),
    fetchPublishedProjects(),
    fetchSkills(),
    fetchExperiences(),
  ]);
  return { profile, cv, projects, skills, experiences };
}

// ---------------------------------------------------------------------------
// Analytics & Contact Submission
// ---------------------------------------------------------------------------
function getDeviceCategory() {
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getBrowserCategory() {
  const ua = navigator.userAgent || '';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Safari/') && !ua.includes('Chrome')) return 'Safari';
  if (ua.includes('Firefox/')) return 'Firefox';
  return 'Other';
}

export async function trackEvent(eventType, path, projectSlug = '') {
  try {
    const payload = {
      eventType,
      path: clip(path || window.location.pathname || '/', 200),
      deviceCategory: getDeviceCategory(),
      browserCategory: clip(getBrowserCategory(), 40),
      createdAt: serverTimestamp(),
    };
    if (projectSlug) payload.projectSlug = clip(projectSlug, 120);
    if (document.referrer) payload.referrer = clip(document.referrer, 200);
    await addDoc(collection(db, 'analytics_events'), payload);
  } catch {
    // Silent analytics failure so public UX is never blocked
  }
}

export async function submitContactMessage(payload) {
  const apiRes = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const apiData = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    throw new Error(apiData.error || 'Please check your form details and try again.');
  }
  if (payload._gotcha && String(payload._gotcha).trim()) {
    return;
  }
  await addDoc(collection(db, 'contact_messages'), {
    name: clip(payload.name, 100),
    email: clip(payload.email, 140),
    subject: clip(payload.subject, 160),
    message: clip(payload.message, 3000),
    read: false,
    createdAt: serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Fast Image Compression + Parallel Chunked Blob Upload (Firestore-backed)
// ---------------------------------------------------------------------------
export function optimizeImageFile(file, maxWidth = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Please choose a JPG, PNG, or WebP image.'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Image file must be under 15 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const finish = (blob, mime) => {
          if (!blob) {
            reject(new Error('Image compression failed.'));
            return;
          }
          resolve({
            blob,
            mimeType: mime,
            sizeBytes: blob.size,
            width,
            height,
          });
        };

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.type === 'image/webp') {
              finish(webpBlob, 'image/webp');
            } else {
              canvas.toBlob((jpegBlob) => finish(jpegBlob, 'image/jpeg'), 'image/jpeg', 0.8);
            }
          },
          'image/webp',
          quality,
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to encode file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl);
    };
    reader.readAsDataURL(blob);
  });
}

function makeBlobId(prefix = 'file') {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export async function uploadBlobToFirestore(blob, fileName, mimeType, prefix = 'img') {
  if (blob.size <= 0 || blob.size > 11 * 1024 * 1024) {
    throw new Error('File must be between 1 byte and 11 MB.');
  }
  const base64 = await blobToBase64(blob);
  const chunks = [];
  for (let i = 0; i < base64.length; i += BLOB_CHUNK_SIZE) {
    chunks.push(base64.slice(i, i + BLOB_CHUNK_SIZE));
  }
  if (chunks.length > 30) {
    throw new Error('File is too large after encoding. Please upload a smaller file.');
  }

  const blobId = makeBlobId(prefix);
  await setDoc(doc(db, 'uploaded_blobs', blobId), {
    fileName: clip(fileName || 'file', 180),
    mimeType,
    sizeBytes: blob.size,
    chunkCount: chunks.length,
    createdAt: serverTimestamp(),
  });

  // Upload chunks in parallel for fast uploads
  await Promise.all(
    chunks.map((data, index) =>
      setDoc(doc(db, 'uploaded_blobs', blobId, 'chunks', String(index)), {
        index,
        data,
      }),
    ),
  );

  return {
    blobId,
    storagePath: `firestore_blob:${blobId}`,
    url: `/api/media/${blobId}`,
    sizeBytes: blob.size,
  };
}

export async function deleteBlobFromFirestore(storagePath) {
  if (!storagePath || !storagePath.startsWith('firestore_blob:')) return;
  const blobId = storagePath.slice('firestore_blob:'.length).trim();
  if (!blobId) return;
  try {
    const chunksSnap = await getDocs(collection(db, 'uploaded_blobs', blobId, 'chunks'));
    await Promise.all(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'uploaded_blobs', blobId));
  } catch (err) {
    console.warn('Could not clean blob chunks:', err);
  }
}

// ---------------------------------------------------------------------------
// Admin Writes & Queries
// ---------------------------------------------------------------------------
export async function saveSiteProfile(profile) {
  await setDoc(doc(db, 'site_profile', 'main'), {
    fullName: clip(profile.fullName, 120),
    displayName: clip(profile.displayName, 80),
    headline: clip(profile.headline, 160),
    subheadline: clip(profile.subheadline, 160),
    introduction: clip(profile.introduction, 600),
    biography: clip(profile.biography, 4000),
    location: clip(profile.location, 120),
    email: clip(profile.email, 120),
    phone: clip(profile.phone, 40),
    whatsapp: clip(profile.whatsapp, 40),
    githubUrl: clip(profile.githubUrl, 300),
    linkedinUrl: clip(profile.linkedinUrl, 300),
    studioUrl: clip(profile.studioUrl, 300),
    sammieStudioNote: clip(profile.sammieStudioNote, 500),
    availabilityStatus: profile.availabilityStatus || 'Available for opportunities',
    showAvailability: Boolean(profile.showAvailability),
    activePhotoId: clip(profile.activePhotoId, 128),
    activePhotoUrl: clip(profile.activePhotoUrl, 2000),
    activePhotoAlt: clip(profile.activePhotoAlt, 200),
    activePhotoFocus: clip(profile.activePhotoFocus || '50% 20%', 40),
    carouselPhotos: (profile.carouselPhotos || []).slice(0, 8).map((p) => ({
      id: clip(p.id, 128),
      title: clip(p.title, 120),
      url: clip(p.url, 2000),
      altText: clip(p.altText, 200),
      focalPoint: clip(p.focalPoint || '50% 20%', 40),
    })),
    updatedAt: serverTimestamp(),
  });
}

export async function fetchAllProjectsAdmin() {
  const snap = await getDocs(query(collection(db, 'projects'), orderBy('displayOrder', 'asc'), limit(100)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function saveProjectAdmin(project) {
  const slug = slugify(project.slug || project.title) || `project-${Date.now()}`;
  const docId = project.id || slug;
  const payload = {
    slug,
    title: clip(project.title, 160),
    category: project.category === 'Graphic Design' ? 'Graphic Design' : 'Web Development',
    shortDescription: clip(project.shortDescription, 350),
    overview: clip(project.overview, 2000),
    problemSolved: clip(project.problemSolved, 1500),
    objectives: clip(project.objectives, 1500),
    roleAndContribution: clip(project.roleAndContribution, 1500),
    implementationDetails: clip(project.implementationDetails, 2500),
    challengesAndSolutions: clip(project.challengesAndSolutions, 2000),
    technologies: (project.technologies || []).map((t) => clip(t, 60)).filter(Boolean).slice(0, 15),
    coverImageUrl: clip(project.coverImageUrl, 2000),
    screenshots: (project.screenshots || []).map((s) => clip(s, 2000)).filter(Boolean).slice(0, 12),
    liveUrl: clip(project.liveUrl, 500),
    githubUrl: clip(project.githubUrl, 500),
    completionDate: clip(project.completionDate, 40),
    status: project.status === 'published' ? 'published' : 'draft',
    displayOrder: Number(project.displayOrder) || 0,
    featured: Boolean(project.featured),
    isPlaceholder: false,
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, 'projects', docId);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    await setDoc(ref, { ...payload, createdAt: existing.data().createdAt || serverTimestamp() });
  } else {
    await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
  }
}

export async function deleteProjectAdmin(id) {
  await deleteDoc(doc(db, 'projects', id));
}

export async function removeLegacyProjectsAdmin(ids) {
  let removed = 0;
  for (const id of ids) {
    try {
      await deleteDoc(doc(db, 'projects', id));
      removed += 1;
    } catch {
      // Skip missing
    }
  }
  return removed;
}

export async function fetchProfilePhotosAdmin() {
  const snap = await getDocs(query(collection(db, 'profile_photos'), orderBy('createdAt', 'desc'), limit(100)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createProfilePhotoDoc(data) {
  const ref = await addDoc(collection(db, 'profile_photos'), {
    title: clip(data.title || 'Portrait', 120),
    url: clip(data.url, 2000),
    storagePath: clip(data.storagePath, 300),
    altText: clip(data.altText || 'Adeniran Samuel portrait', 200),
    focalPoint: clip(data.focalPoint || '50% 20%', 40),
    mimeType: clip(data.mimeType, 40),
    sizeBytes: Number(data.sizeBytes) || 0,
    width: Number(data.width) || 0,
    height: Number(data.height) || 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProfilePhotoDoc(id, updates) {
  await updateDoc(doc(db, 'profile_photos', id), {
    title: clip(updates.title, 120),
    altText: clip(updates.altText, 200),
    focalPoint: clip(updates.focalPoint || '50% 20%', 40),
  });
}

export async function deleteProfilePhotoDoc(photo) {
  await deleteDoc(doc(db, 'profile_photos', photo.id));
  await deleteBlobFromFirestore(photo.storagePath);
}

export async function fetchMediaLibraryAdmin() {
  const snap = await getDocs(query(collection(db, 'media_library'), orderBy('createdAt', 'desc'), limit(150)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createMediaAssetDoc(data) {
  const ref = await addDoc(collection(db, 'media_library'), {
    title: clip(data.title || 'Asset', 140),
    category: ['Profile', 'Projects', 'General'].includes(data.category) ? data.category : 'General',
    url: clip(data.url, 2000),
    storagePath: clip(data.storagePath, 300),
    altText: clip(data.altText, 200),
    mimeType: clip(data.mimeType, 40),
    sizeBytes: Number(data.sizeBytes) || 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteMediaAssetDoc(asset) {
  await deleteDoc(doc(db, 'media_library', asset.id));
  await deleteBlobFromFirestore(asset.storagePath);
}

export async function saveSkillAdmin(skill) {
  const id = skill.id || `skill-${slugify(skill.name) || Date.now()}`;
  await setDoc(doc(db, 'skills', id), {
    name: clip(skill.name, 100),
    category: ['Primary Technical', 'Complementary Creative', 'Professional'].includes(skill.category)
      ? skill.category
      : 'Primary Technical',
    description: clip(skill.description, 300),
    displayOrder: Number(skill.displayOrder) || 0,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSkillAdmin(id) {
  await deleteDoc(doc(db, 'skills', id));
}

export async function saveExperienceAdmin(exp) {
  const id = exp.id || `${exp.kind || 'work'}-${slugify(exp.title) || Date.now()}`;
  await setDoc(doc(db, 'experiences', id), {
    kind: exp.kind === 'education' ? 'education' : 'work',
    title: clip(exp.title, 140),
    organization: clip(exp.organization, 160),
    period: clip(exp.period, 60),
    highlights: (exp.highlights || []).map((h) => clip(h, 400)).filter(Boolean).slice(0, 10),
    displayOrder: Number(exp.displayOrder) || 0,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExperienceAdmin(id) {
  await deleteDoc(doc(db, 'experiences', id));
}

export async function fetchCvAdmin() {
  const snap = await getDoc(doc(db, 'cv_documents', 'current'));
  return snap.exists() ? { id: snap.id, ...snap.data() } : { ...DEFAULT_CV };
}

export async function saveCvAdmin(cv) {
  await setDoc(doc(db, 'cv_documents', 'current'), {
    title: clip(cv.title, 140),
    fileName: clip(cv.fileName, 180),
    fileUrl: clip(cv.fileUrl, 2000),
    storagePath: clip(cv.storagePath, 300),
    fileSizeBytes: Number(cv.fileSizeBytes) || 0,
    allowDownload: Boolean(cv.allowDownload),
    updatedAt: serverTimestamp(),
  });
}

export async function fetchMessagesAdmin() {
  const snap = await getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(200)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function toggleMessageReadAdmin(msg) {
  await updateDoc(doc(db, 'contact_messages', msg.id), { read: !msg.read });
}

export async function deleteMessageAdmin(id) {
  await deleteDoc(doc(db, 'contact_messages', id));
}

export async function fetchAnalyticsAdmin() {
  const snap = await getDocs(query(collection(db, 'analytics_events'), orderBy('createdAt', 'desc'), limit(250)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function seedVerifiedDefaults() {
  const batch = writeBatch(db);
  batch.set(doc(db, 'site_profile', 'main'), {
    ...DEFAULT_PROFILE,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'cv_documents', 'current'), {
    title: DEFAULT_CV.title,
    fileName: DEFAULT_CV.fileName,
    fileUrl: DEFAULT_CV.fileUrl,
    allowDownload: DEFAULT_CV.allowDownload,
    updatedAt: serverTimestamp(),
  });
  for (const s of DEFAULT_SKILLS) {
    batch.set(doc(db, 'skills', s.id), {
      name: s.name,
      category: s.category,
      description: s.description,
      displayOrder: s.displayOrder,
      updatedAt: serverTimestamp(),
    });
  }
  for (const e of DEFAULT_EXPERIENCES) {
    batch.set(doc(db, 'experiences', e.id), {
      kind: e.kind,
      title: e.title,
      organization: e.organization,
      period: e.period,
      highlights: e.highlights,
      displayOrder: e.displayOrder,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
