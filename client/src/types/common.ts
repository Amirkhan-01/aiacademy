export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ApiError {
  success: false
  message: string
  errors?: Array<{
    field: string
    message: string
  }>
  code?: string
}

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface SearchParams extends PaginationParams {
  query?: string
  filters?: Record<string, any>
}

export interface Notification {
  _id: string
  user: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  isRead: boolean
  actionUrl?: string
  actionText?: string
  metadata?: Record<string, any>
  createdAt: string
  expiresAt?: string
}

export interface Activity {
  _id: string
  user: string
  type: 'course_started' | 'course_completed' | 'lecture_completed' | 'quiz_passed' | 'achievement_unlocked'
  title: string
  description: string
  metadata?: {
    courseId?: string
    lectureId?: string
    quizId?: string
    achievementId?: string
    points?: number
  }
  createdAt: string
}

export interface DashboardData {
  user: {
    totalCourses: number
    completedCourses: number
    inProgressCourses: number
    totalWatchTime: number
    currentStreak: number
    totalPoints: number
  }
  recentActivity: Activity[]
  upcomingDeadlines: Array<{
    type: 'assignment' | 'quiz'
    title: string
    courseTitle: string
    dueDate: string
    isOverdue: boolean
  }>
  recommendations: Array<{
    course: {
      _id: string
      title: string
      thumbnail: string
      instructor: string
      rating: number
      level: string
    }
    reason: string
  }>
  achievements: Array<{
    _id: string
    title: string
    description: string
    icon: string
    unlockedAt: string
    points: number
  }>
}

export interface ContactForm {
  name: string
  email: string
  subject: string
  message: string
  type: 'general' | 'support' | 'business' | 'feedback'
}

export interface NewsletterForm {
  email: string
  preferences?: {
    weeklyDigest: boolean
    courseUpdates: boolean
    promotions: boolean
  }
}

export interface FeedbackForm {
  type: 'bug' | 'feature' | 'improvement' | 'other'
  title: string
  description: string
  priority: 'low' | 'medium' | 'high'
  category: string
  attachments?: File[]
}

export interface SEOData {
  title: string
  description: string
  keywords: string[]
  canonicalUrl: string
  ogImage?: string
  ogType?: string
  twitterCard?: string
  structuredData?: Record<string, any>
}

export interface BreadcrumbItem {
  label: string
  href?: string
  isActive?: boolean
}

export interface MenuItem {
  label: string
  href?: string
  icon?: string
  children?: MenuItem[]
  isActive?: boolean
  badge?: string
  onClick?: () => void
}

export interface FilterOption {
  label: string
  value: string
  count?: number
  isSelected?: boolean
}

export interface SortOption {
  label: string
  value: string
  isSelected?: boolean
}