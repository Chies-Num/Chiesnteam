export type NavTab = 'feed' | 'projects' | 'library' | 'opportunities' | 'progress';

export interface StudentProfile {
  id: string;
  name: string;
  handle: string;
  email: string;
  dateOfBirth: string;
  university: string;
  major: string;
  year: string;
  interests: string[];
  avatarUrl?: string;
  bio: string;
}

export interface StudyComment {
  id: string;
  authorName: string;
  authorMajor: string;
  content: string;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorMajor: string;
  authorAvatar?: string;
  course: string;
  subject: string;
  title: string;
  summary: string;
  body: string;
  keyTakeaways: string[];
  attachedMaterialId?: string;
  attachedMaterialTitle?: string;
  readTimeMinutes: number;
  likes: number;
  likedByUser: boolean;
  bookmarkedByUser: boolean;
  comments: StudyComment[];
  createdAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface ProjectTask {
  id: string;
  title: string;
  assignee: string;
  status: TaskStatus;
  dueDate: string;
}

export interface ProjectUpdate {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface StudyProject {
  id: string;
  title: string;
  course: string;
  discipline: string;
  description: string;
  leadName: string;
  members: string[];
  joinedByUser: boolean;
  targetDate: string;
  tasks: ProjectTask[];
  updates: ProjectUpdate[];
}

export interface ScholarshipItem {
  id: string;
  title: string;
  provider: string;
  category: 'STEM' | 'Merit' | 'International' | 'Need-Based' | 'Research';
  amount: string;
  deadline: string;
  daysLeft: number;
  eligibility: string;
  summary: string;
  checklist: string[];
  applyUrl: string;
  bookmarked: boolean;
  status: 'open' | 'closing_soon' | 'applied';
}

export interface CareerGuide {
  id: string;
  title: string;
  topic: 'Internships' | 'Grad School' | 'Technical Interviews' | 'Research & CVs';
  authorName: string;
  authorRole: string;
  readTimeMinutes: number;
  summary: string;
  actionSteps: string[];
  publishedAt: string;
}

export interface PdfMaterial {
  id: string;
  type: 'pdf';
  title: string;
  course: string;
  subject: string;
  author: string;
  pagesCount: number;
  durationMinutes: number;
  description: string;
  pdfUrl: string;
  completed: boolean;
  audioReady: boolean;
  lastReadPage: number;
  pagesRead: number[];
  readingPercent: number;
  recommendedVideoId?: string;
  sections: {
    page: number;
    heading: string;
    content: string;
  }[];
}

export interface VideoChapter {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  summary: string;
  keyFormula?: string;
}

export interface VideoLecture {
  id: string;
  type: 'video';
  title: string;
  course: string;
  subject: string;
  instructor: string;
  durationSec: number;
  coverImage: string;
  description: string;
  chapters: VideoChapter[];
  transcript: string;
  watchedSec: number;
  completed: boolean;
  localVideoUrl?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: string;
  unlocked: boolean;
  progress: number;
  target: number;
  unlockedAt?: string;
}

export interface WeeklyStudyDay {
  day: string;
  hours: number;
  notesReviewed: number;
}

export interface LearningProgress {
  streakDays: number;
  weeklyHours: number;
  weeklyGoalHours: number;
  notesPublished: number;
  lecturesCompleted: number;
  pdfsConvertedToAudio: number;
  totalPagesRead: number;
  weeklyActivity: WeeklyStudyDay[];
  goals: {
    id: string;
    title: string;
    category?: string;
    targetDay?: string;
    completed: boolean;
  }[];
  achievements: Achievement[];
}

export interface PeerStudent {
  id: string;
  name: string;
  handle: string;
  major: string;
  university: string;
  year: string;
  statusNote: string;
  avatarUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  attachmentTitle?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  kind: 'dm' | 'group';
  title: string;
  subtitle: string;
  participantIds: string[];
  unreadCount: number;
  messages: ChatMessage[];
}

export interface SeminarProblem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  derivation: string;
  solvedByUser?: boolean;
}

export interface RigorousSeminar {
  id: string;
  course: string;
  discipline: string;
  rigorLevel: string;
  title: string;
  primaryCitation: string;
  abstract: string;
  formalFramework: {
    heading: string;
    statement: string;
    formula?: string;
  }[];
  problems: SeminarProblem[];
  mastered: boolean;
}

export interface MusicComposition {
  id: string;
  title: string;
  authorName: string;
  bpm: number;
  waveform: 'sine' | 'triangle' | 'warm-organ';
  grid: boolean[][];
  createdAt: string;
}

export interface MusicTheoryDrill {
  id: string;
  title: string;
  topic: string;
  prompt: string;
  frequencies: number[];
  playbackMode: 'harmonic' | 'melodic';
  options: string[];
  correctIndex: number;
  explanation: string;
  solvedByUser: boolean;
}

export interface AppState {
  isAuthenticated: boolean;
  currentUser: StudentProfile;
  registeredStudents: StudentProfile[];
  peers: PeerStudent[];
  conversations: Conversation[];
  notes: StudyNote[];
  projects: StudyProject[];
  scholarships: ScholarshipItem[];
  careerGuides: CareerGuide[];
  pdfMaterials: PdfMaterial[];
  videoLectures: VideoLecture[];
  seminars: RigorousSeminar[];
  musicCompositions: MusicComposition[];
  musicDrills: MusicTheoryDrill[];
  progress: LearningProgress;
}
