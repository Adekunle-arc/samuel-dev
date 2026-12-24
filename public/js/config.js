// Firebase configuration & verified CV defaults for Adeniran Samuel Inioluwa
// Source of truth: /assets/aistudio/ADENIRAN_SAMUEL_CV_f847fb64.pdf

export const FIREBASE_CONFIG = {
  projectId: 'digital-wharf-4c9s2',
  appId: '1:519949529809:web:339b95a3fd1cf744e30bf0',
  apiKey: 'AIzaSyAieVLQaXaiglSwy-8ZMZYWsrgh90-oMRw',
  authDomain: 'digital-wharf-4c9s2.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-adeniransamuelpo-260e9d25-d39a-4ef7-89b5-0bde94d232a8',
  storageBucket: 'digital-wharf-4c9s2.firebasestorage.app',
  messagingSenderId: '519949529809',
};

export const OWNER_EMAIL = 'samadeniran15@gmail.com';

export const DEFAULT_PROFILE = {
  fullName: 'Adeniran Samuel Inioluwa',
  displayName: 'Adeniran Samuel',
  headline: 'Computer Science Graduate | Front-End Web Developer',
  subheadline: 'With complementary skills in Graphic Design & Digital Branding',
  introduction:
    'I design and develop responsive, user-friendly websites using HTML5, CSS3, and JavaScript, focusing on clean layouts, visual clarity, and practical user experiences.',
  biography:
    'I am a motivated and adaptable Computer Science graduate from ESTAM University (2023–2026) seeking opportunities to apply my technical knowledge, creativity, problem-solving abilities, and communication skills in a technology-driven environment. Through personal and freelance projects (2025–Present), I design and build responsive websites using HTML, CSS, and JavaScript, while also bringing customer service and clear communication experience from my role as Front Desk Officer at Brightlight Integrated Services (2026).',
  location: 'Ogun State, Nigeria',
  email: 'samadeniran15@gmail.com',
  phone: '08168874826',
  whatsapp: '+22942502201',
  githubUrl: '',
  linkedinUrl: '',
  studioUrl: 'https://sammiedigitalstudio.vercel.app',
  sammieStudioNote: '',
  availabilityStatus: 'Available for opportunities',
  showAvailability: true,
  activePhotoId: '',
  activePhotoUrl: '',
  activePhotoAlt: 'Adeniran Samuel',
  activePhotoFocus: '50% 20%',
  carouselPhotos: [],
};

export const DEFAULT_CV = {
  id: 'current',
  title: 'Adeniran Samuel Inioluwa — Curriculum Vitae',
  fileName: 'ADENIRAN_SAMUEL_CV.pdf',
  fileUrl: '/assets/aistudio/ADENIRAN_SAMUEL_CV_f847fb64.pdf',
  allowDownload: true,
};

export const DEFAULT_EXPERIENCES = [
  {
    id: 'work-freelance-frontend',
    kind: 'work',
    title: 'Front-End Developer',
    organization: 'Personal & Freelance Projects',
    period: '2025 – Present',
    highlights: [
      'Design and develop responsive websites using HTML, CSS and JavaScript.',
      'Create user friendly and visually appealing web interfaces based on project requirement.',
      'Implement responsive layouts suitable for different screen sizes and devices.',
      'Maintain and update websites while identifying and resolving basic technical issues.',
    ],
    displayOrder: 1,
  },
  {
    id: 'work-brightlight-frontdesk',
    kind: 'work',
    title: 'Front Desk Officer',
    organization: 'Brightlight Integrated Services',
    period: '2026',
    highlights: [
      'Attending to customers promptly and professionally.',
      'Handling inquiries and providing accurate information.',
      'Coordinating information and communication with management.',
    ],
    displayOrder: 2,
  },
  {
    id: 'edu-estam-bsc',
    kind: 'education',
    title: 'Bachelor of Science (B.Sc.) in Computer Science',
    organization: 'ESTAM University (École Supérieure de Technologie et de Gestion), Cotonou, Benin Republic',
    period: '2023 – 2026',
    highlights: [],
    displayOrder: 1,
  },
  {
    id: 'edu-nimotallahi-ssce',
    kind: 'education',
    title: 'Senior Secondary School Certificate (SSCE)',
    organization: 'Nimotallahi Memorial College',
    period: '2018 – 2023',
    highlights: [],
    displayOrder: 2,
  },
  {
    id: 'edu-dee-crystal-fslc',
    kind: 'education',
    title: 'First School Leaving Certificate (FSLC)',
    organization: 'Dee Crystal Fountain Private Academy',
    period: '2012 – 2017',
    highlights: [],
    displayOrder: 3,
  },
];

export const DEFAULT_SKILLS = [
  { id: 'skill-html5', name: 'HTML5', category: 'Primary Technical', description: 'Clean semantic structure and well-organized page markup.', displayOrder: 1 },
  { id: 'skill-css3', name: 'CSS3', category: 'Primary Technical', description: 'Responsive styling, flexible grid layouts, and consistent spacing.', displayOrder: 2 },
  { id: 'skill-javascript', name: 'JavaScript', category: 'Primary Technical', description: 'Interactive web features, form checks, and responsive client-side behavior.', displayOrder: 3 },
  { id: 'skill-frontend-dev', name: 'Front-End Web Development', category: 'Primary Technical', description: 'Designing and developing complete, user-friendly websites.', displayOrder: 4 },
  { id: 'skill-responsive', name: 'Responsive Web Design', category: 'Primary Technical', description: 'Implementing layouts suitable for phones, tablets, and desktops.', displayOrder: 5 },
  { id: 'skill-ui-impl', name: 'User Interface Implementation', category: 'Primary Technical', description: 'Turning visual requirements into clean, easy-to-use web interfaces.', displayOrder: 6 },
  { id: 'skill-maintenance', name: 'Website Maintenance', category: 'Primary Technical', description: 'Updating website content and identifying and resolving basic technical issues.', displayOrder: 7 },
  { id: 'skill-digital-tools', name: 'Digital Tools & Technology', category: 'Primary Technical', description: 'Exploring and applying practical digital tools to improve web work.', displayOrder: 8 },
  { id: 'skill-graphic-design', name: 'Graphic Design', category: 'Complementary Creative', description: 'Complementary visual layout, typography, and graphic communication.', displayOrder: 9 },
  { id: 'skill-digital-branding', name: 'Digital Branding', category: 'Complementary Creative', description: 'Cohesive visual branding elements supporting web and digital presence.', displayOrder: 10 },
  { id: 'skill-communication', name: 'Effective Communication & Customer Service', category: 'Professional', description: 'Clear communication, inquiry handling, and courteous customer support.', displayOrder: 11 },
  { id: 'skill-problem-solving', name: 'Problem Solving & Fast Learning', category: 'Professional', description: 'Analytical problem solving, time management, teamwork, and collaboration.', displayOrder: 12 },
];

export const INTERESTS_LIST = [
  'Listening to music',
  'Graphic design',
  'Exploring digital tools',
  'Drumming',
  'Coding and building websites',
];

export const LEGACY_UNVERIFIED_PROJECT_IDS = [
  'project-personal-portfolio-cms',
  'project-slot-frontend-showcase',
  'project-slot-graphic-design',
];

export const AVAILABILITY_OPTIONS = [
  'Available for opportunities',
  'Open to internships',
  'Open to collaboration',
  'Available for freelance projects',
  'Currently unavailable',
];
