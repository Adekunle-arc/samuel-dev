export type AvailabilityStatus =
  | 'Available for opportunities'
  | 'Open to internships'
  | 'Open to collaboration'
  | 'Available for freelance projects'
  | 'Currently unavailable';

export interface CarouselPhotoItem {
  id: string;
  title: string;
  url: string;
  altText: string;
  focalPoint: string;
}

export interface SiteProfile {
  fullName: string;
  displayName: string;
  headline: string;
  subheadline: string;
  introduction: string;
  biography: string;
  location: string;
  email: string;
  phone: string;
  whatsapp?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  studioUrl?: string;
  sammieStudioNote?: string;
  availabilityStatus: AvailabilityStatus;
  showAvailability: boolean;
  activePhotoId?: string;
  activePhotoUrl?: string;
  activePhotoAlt?: string;
  activePhotoFocus?: string;
  carouselPhotos?: CarouselPhotoItem[];
  updatedAt?: unknown;
}

export interface ProfilePhoto {
  id: string;
  title: string;
  url: string;
  storagePath?: string;
  altText: string;
  focalPoint: string;
  mimeType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  createdAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  category: 'Profile' | 'Projects' | 'General';
  url: string;
  storagePath?: string;
  altText?: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt?: unknown;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  category: 'Web Development' | 'Graphic Design';
  shortDescription: string;
  overview: string;
  problemSolved?: string;
  objectives?: string;
  roleAndContribution?: string;
  implementationDetails?: string;
  challengesAndSolutions?: string;
  technologies: string[];
  coverImageUrl?: string;
  screenshots?: string[];
  liveUrl?: string;
  githubUrl?: string;
  completionDate?: string;
  status: 'published' | 'draft';
  displayOrder: number;
  featured?: boolean;
  isPlaceholder?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'Primary Technical' | 'Complementary Creative' | 'Professional';
  description: string;
  displayOrder: number;
  updatedAt?: unknown;
}

export interface ExperienceEntry {
  id: string;
  kind: 'education' | 'work';
  title: string;
  organization: string;
  period: string;
  highlights: string[];
  displayOrder: number;
  updatedAt?: unknown;
}

export interface CvDocument {
  id: string;
  title: string;
  fileName: string;
  fileUrl: string;
  storagePath?: string;
  fileSizeBytes?: number;
  allowDownload: boolean;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'project_view'
  | 'project_link_click'
  | 'cv_download'
  | 'contact_click'
  | 'contact_submit';

export interface AnalyticsEvent {
  id?: string;
  eventType: AnalyticsEventType;
  path: string;
  projectSlug?: string;
  deviceCategory: 'desktop' | 'tablet' | 'mobile';
  browserCategory: string;
  referrer?: string;
  createdAt?: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
