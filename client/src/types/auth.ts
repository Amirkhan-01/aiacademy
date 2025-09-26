export interface User {
  _id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  role: 'student' | 'instructor' | 'admin'
  subscription?: {
    type: 'free' | 'premium' | 'enterprise'
    status: 'active' | 'canceled' | 'past_due'
    currentPeriodEnd: string
  }
  profile: {
    bio?: string
    website?: string
    github?: string
    linkedin?: string
    twitter?: string
    location?: string
    timezone: string
    language: string
  }
  learning: {
    totalPoints: number
    currentStreak: number
    longestStreak: number
    coursesCompleted: number
    certificatesEarned: number
    skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  }
  preferences: {
    emailNotifications: boolean
    pushNotifications: boolean
    learningReminders: boolean
    weeklyDigest: boolean
    darkMode: boolean
  }
  createdAt: string
  updatedAt: string
}

export interface LoginCredentials {
  email: string
  password: string
  rememberMe?: boolean
}

export interface RegisterData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  agreeToTerms: boolean
}

export interface AuthResponse {
  success: boolean
  data: {
    user: User
    token: string
  }
  message: string
}