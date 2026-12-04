export type UserRole = "SUPER_ADMIN" | "ADMIN" | "STUDENT";

export interface College {
  id: number;
  name: string;
  code: string;
  logo_url?: string | null;
  description?: string | null;
  address?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CollegeWithStats extends College {
  student_count: number;
  active_student_count: number;
  enrollment_count: number;
  test_attempt_count: number;
}

export interface User {
  id: number;
  college_id?: number | null;
  college_name?: string | null;
  college_code?: string | null;
  email: string;
  college_roll_id?: string | null;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  department?: string | null;
  year_of_study?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  must_change_password?: boolean;
  last_login_at?: string | null;
  permissions?: string[];
  assigned_colleges?: College[];
  created_at: string;
}

export interface PermissionItem {
  id: number;
  code: string;
  name: string;
  module: string;
  description?: string | null;
}

export interface AdminCollegeBrief {
  id: number;
  name: string;
  code: string;
}

export interface AdminAccount {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at?: string | null;
  created_at: string;
  assigned_colleges: AdminCollegeBrief[];
  permissions: string[];
  temporary_password?: string | null;
}

export interface AuditLogItem {
  id: number;
  actor_id?: number | null;
  actor_email?: string | null;
  actor_role?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  college_id?: number | null;
  details?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
  selected_college?: College | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  course_count: number;
  created_at: string;
}

export interface Lesson {
  id: number;
  section_id: number;
  title: string;
  description?: string | null;
  video_url?: string | null;
  video_storage_provider: string;
  material_url?: string | null;
  duration_seconds: number;
  order_index: number;
  is_preview: boolean;
  is_completed: boolean;
  watched_seconds: number;
}

export interface Section {
  id: number;
  course_id: number;
  title: string;
  description?: string | null;
  order_index: number;
  lessons: Lesson[];
}

export interface Course {
  id: number;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  learning_objectives: string[];
  instructor_name: string;
  instructor_bio?: string | null;
  thumbnail_url?: string | null;
  preview_video_url?: string | null;
  category_id?: number | null;
  category_name?: string | null;
  college_id?: number | null;
  level: string;
  duration_minutes: number;
  is_published: boolean;
  section_count: number;
  lesson_count: number;
  enrollment_count: number;
  is_enrolled: boolean;
  progress_percent: number;
  is_completed: boolean;
  created_at: string;
}

export interface CourseDetail extends Course {
  sections: Section[];
  last_lesson_id?: number | null;
}

export interface Enrollment {
  id: number;
  course_id: number;
  course: Course;
  progress_percent: number;
  is_completed: boolean;
  last_lesson_id?: number | null;
  enrolled_at: string;
  completed_at?: string | null;
}

export interface Certificate {
  id: number;
  certificate_code: string;
  course_id: number;
  course_title: string;
  instructor_name: string;
  student_name: string;
  college_name: string;
  issued_at: string;
}

export interface ResumeEducation {
  id?: number;
  institution_name: string;
  degree: string;
  department?: string;
  year_of_passing?: string;
  score?: string;
  order_index: number;
}

export interface ResumeProject {
  id?: number;
  title: string;
  description?: string;
  technologies?: string;
  project_link?: string;
  order_index: number;
}

export interface ResumeSkill {
  id?: number;
  category: string;
  skill_name: string;
  proficiency?: string;
  order_index: number;
}

export interface ResumeInternship {
  id?: number;
  company_name: string;
  role: string;
  duration?: string;
  description?: string;
  order_index: number;
}

export interface ResumeCertification {
  id?: number;
  title: string;
  issuer?: string;
  issue_date?: string;
  credential_url?: string;
  order_index: number;
}

export interface ResumeAchievement {
  id?: number;
  title: string;
  description?: string;
  date?: string;
  order_index: number;
}

export interface LanguageItem {
  language: string;
  proficiency: string;
}

export interface ReferenceInfo {
  name?: string | null;
  role?: string | null;
  phone?: string | null;
  email?: string | null;
}

export type ResumeTemplateName = "classic" | "executive";
export type ResumeTemplateAudience = "both" | "student" | "admin";

export interface ResumeTemplateItem {
  id: number;
  role_label: string;
  slug: string;
  badge: string;
  target_audience: ResumeTemplateAudience;
  title: string;
  template_name: ResumeTemplateName;
  sample_full_name: string;
  sample_email: string;
  sample_phone?: string | null;
  address?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  portfolio_url?: string | null;
  career_objective?: string | null;
  education: ResumeEducation[];
  skills: ResumeSkill[];
  projects: ResumeProject[];
  internships: ResumeInternship[];
  certifications: ResumeCertification[];
  achievements: ResumeAchievement[];
  languages: LanguageItem[];
  reference_info?: ReferenceInfo | null;
  is_active: boolean;
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: number;
  student_id: number;
  college_id: number;
  title: string;
  template_id?: number | null;
  template_name: ResumeTemplateName;
  full_name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  portfolio_url?: string | null;
  photo_url?: string | null;
  career_objective?: string | null;
  languages: LanguageItem[];
  reference_info?: ReferenceInfo | null;
  education: ResumeEducation[];
  projects: ResumeProject[];
  skills: ResumeSkill[];
  internships: ResumeInternship[];
  certifications: ResumeCertification[];
  achievements: ResumeAchievement[];
  completion_percent: number;
  created_at: string;
  updated_at: string;
}

export type TestCategory =
  | "APTITUDE"
  | "LOGICAL REASONING"
  | "VERBAL ABILITY"
  | "TECHNICAL"
  | "PROGRAMMING";

export interface OptionItem {
  id: number;
  option_label: string;
  option_text: string;
  is_correct?: boolean;
}

export interface QuestionItem {
  id: number;
  test_id?: number;
  question_text: string;
  code_snippet?: string | null;
  question_type: "mcq" | "coding_mcq" | "output_prediction";
  marks: number;
  explanation?: string | null;
  order_index: number;
  options: OptionItem[];
}

export interface TestItem {
  id: number;
  title: string;
  description?: string | null;
  category: TestCategory;
  subcategory?: string | null;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  instructions?: string | null;
  is_published: boolean;
  college_id?: number | null;
  college_name?: string | null;
  college_code?: string | null;
  question_count: number;
  attempt_count: number;
  created_at: string;
}

export interface SampleTestPreset {
  key: string;
  title: string;
  description: string;
  category: TestCategory;
  subcategory: string;
  duration_minutes: number;
  question_count: number;
  total_marks: number;
  already_exists: boolean;
}

export interface TestDetail extends TestItem {
  questions: QuestionItem[];
}

export interface TestResultSummary {
  id: number;
  test_id: number;
  test_title: string;
  category: TestCategory;
  subcategory?: string | null;
  student_id: number;
  student_name?: string | null;
  college_code?: string | null;
  status: string;
  started_at: string;
  submitted_at?: string | null;
  score: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
}

export interface QuestionReview {
  question_id: number;
  question_text: string;
  code_snippet?: string | null;
  question_type: string;
  marks: number;
  marks_awarded: number;
  selected_option_id?: number | null;
  correct_option_id?: number | null;
  is_correct: boolean;
  is_marked_for_review: boolean;
  explanation?: string | null;
  options: OptionItem[];
}

export interface TestResultDetail extends TestResultSummary {
  questions: QuestionReview[];
}
