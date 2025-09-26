export interface Course {
  _id: string
  title: string
  description: string
  shortDescription: string
  thumbnail: string
  instructor: {
    _id: string
    firstName: string
    lastName: string
    avatar?: string
    bio: string
    rating: number
    totalStudents: number
  }
  category: string
  subcategory: string
  level: 'beginner' | 'intermediate' | 'advanced'
  duration: number // in minutes
  language: string
  price: number
  originalPrice?: number
  currency: string
  isPremium: boolean
  isPublished: boolean
  tags: string[]
  learningObjectives: string[]
  prerequisites: string[]
  modules: CourseModule[]
  totalLectures: number
  totalQuizzes: number
  totalAssignments: number
  rating: {
    average: number
    count: number
    distribution: {
      5: number
      4: number
      3: number
      2: number
      1: number
    }
  }
  enrollment: {
    totalStudents: number
    completionRate: number
  }
  seo: {
    metaTitle: string
    metaDescription: string
    keywords: string[]
    slug: string
  }
  createdAt: string
  updatedAt: string
}

export interface CourseModule {
  _id: string
  title: string
  description: string
  order: number
  duration: number
  lectures: Lecture[]
  quiz?: Quiz
  isLocked: boolean
}

export interface Lecture {
  _id: string
  title: string
  description: string
  type: 'video' | 'text' | 'interactive'
  duration: number // in seconds
  order: number
  content: {
    videoUrl?: string
    textContent?: string
    interactiveContent?: any
  }
  attachments: Attachment[]
  resources: Resource[]
  isPreview: boolean
  isCompleted?: boolean
  watchTime?: number
  lastWatchedAt?: string
}

export interface Attachment {
  _id: string
  name: string
  type: string
  size: number
  url: string
  downloadCount: number
}

export interface Resource {
  _id: string
  title: string
  type: 'link' | 'document' | 'code'
  url: string
  description?: string
}

export interface Quiz {
  _id: string
  title: string
  description: string
  questions: QuizQuestion[]
  timeLimit?: number // in minutes
  passingScore: number
  maxAttempts: number
  isRandomized: boolean
}

export interface QuizQuestion {
  _id: string
  type: 'multiple-choice' | 'true-false' | 'fill-blank' | 'code'
  question: string
  options?: string[]
  correctAnswer: string | string[]
  explanation: string
  points: number
  difficulty: 'easy' | 'medium' | 'hard'
}

export interface Assignment {
  _id: string
  title: string
  description: string
  instructions: string
  dueDate?: string
  maxScore: number
  submissionFormat: 'text' | 'file' | 'code'
  isGraded: boolean
}

export interface CourseReview {
  _id: string
  user: {
    _id: string
    firstName: string
    lastName: string
    avatar?: string
  }
  course: string
  rating: number
  title: string
  comment: string
  helpful: number
  reported: number
  createdAt: string
  updatedAt: string
}

export interface CourseFilters {
  category?: string
  level?: string[]
  price?: 'free' | 'paid' | 'all'
  duration?: string
  rating?: number
  language?: string
  sortBy?: 'newest' | 'oldest' | 'rating' | 'price-low' | 'price-high' | 'popular'
  search?: string
}

export interface CourseSearchResult {
  courses: Course[]
  total: number
  page: number
  limit: number
  totalPages: number
  filters: {
    categories: Array<{ name: string; count: number }>
    levels: Array<{ name: string; count: number }>
    languages: Array<{ name: string; count: number }>
    priceRange: { min: number; max: number }
  }
}