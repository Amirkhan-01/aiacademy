import axios from 'axios'
import Cookies from 'js-cookie'
import toast from 'react-hot-toast'

import type { 
  User, 
  LoginCredentials, 
  RegisterData, 
  Course, 
  CourseProgress,
  PlaygroundExecution,
  AIChat,
  Template
} from '../types'

// Create axios instance
const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || 'An error occurred'
    
    // Handle specific error codes
    if (error.response?.status === 401) {
      Cookies.remove('token')
      window.location.href = '/login'
      toast.error('Session expired. Please login again.')
    } else if (error.response?.status === 403) {
      toast.error('Access denied')
    } else if (error.response?.status === 429) {
      toast.error('Too many requests. Please try again later.')
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.')
    } else {
      toast.error(message)
    }
    
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  login: async (credentials: LoginCredentials) => {
    const response = await api.post('/auth/login', credentials)
    return response.data
  },

  register: async (data: RegisterData) => {
    const response = await api.post('/auth/register', data)
    return response.data
  },

  logout: async () => {
    const response = await api.post('/auth/logout')
    return response.data
  },

  getProfile: async (): Promise<User> => {
    const response = await api.get('/users/profile')
    return response.data
  },

  updateProfile: async (data: Partial<User>) => {
    const response = await api.put('/users/profile', data)
    return response.data
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    const response = await api.put('/users/password', data)
    return response.data
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },

  resetPassword: async (data: { token: string; password: string }) => {
    const response = await api.post('/auth/reset-password', data)
    return response.data
  },
}

// Courses API
export const coursesAPI = {
  getCourses: async (params?: {
    search?: string
    category?: string
    level?: string
    pricing?: string
    sort?: string
    page?: number
    limit?: number
  }) => {
    const response = await api.get('/courses', { params })
    return response.data
  },

  getFeaturedCourses: async () => {
    const response = await api.get('/courses/featured')
    return response.data
  },

  getCategories: async () => {
    const response = await api.get('/courses/categories')
    return response.data
  },

  getCourse: async (slug: string): Promise<Course> => {
    const response = await api.get(`/courses/${slug}`)
    return response.data
  },

  enrollCourse: async (courseId: string, paymentIntentId?: string) => {
    const response = await api.post(`/courses/${courseId}/enroll`, { paymentIntentId })
    return response.data
  },

  getLectureContent: async (courseId: string, moduleId: string, lectureId: string) => {
    const response = await api.get(`/courses/${courseId}/content/${moduleId}/${lectureId}`)
    return response.data
  },

  addReview: async (courseId: string, data: { rating: number; comment: string }) => {
    const response = await api.post(`/courses/${courseId}/reviews`, data)
    return response.data
  },

  getReviews: async (courseId: string, params?: { page?: number; sort?: string }) => {
    const response = await api.get(`/courses/${courseId}/reviews`, { params })
    return response.data
  },
}

// Progress API
export const progressAPI = {
  getCourseProgress: async (courseId: string): Promise<CourseProgress> => {
    const response = await api.get(`/progress/${courseId}`)
    return response.data
  },

  updateLectureProgress: async (courseId: string, data: {
    moduleId: string
    lectureId: string
    watchTime: number
    lastWatchedPosition: number
    completed: boolean
  }) => {
    const response = await api.put(`/progress/${courseId}/lecture`, data)
    return response.data
  },

  submitQuiz: async (courseId: string, data: {
    moduleId: string
    lectureId: string
    answers: Record<string, any>
  }) => {
    const response = await api.post(`/progress/${courseId}/quiz`, data)
    return response.data
  },

  addNote: async (courseId: string, data: {
    moduleId: string
    lectureId: string
    content: string
    timestamp: number
  }) => {
    const response = await api.post(`/progress/${courseId}/note`, data)
    return response.data
  },

  deleteNote: async (courseId: string, noteId: string) => {
    const response = await api.delete(`/progress/${courseId}/note/${noteId}`)
    return response.data
  },

  toggleBookmark: async (courseId: string, lectureId: string) => {
    const response = await api.put(`/progress/${courseId}/bookmark/${lectureId}`)
    return response.data
  },

  getNotes: async (courseId: string) => {
    const response = await api.get(`/progress/${courseId}/notes`)
    return response.data
  },

  getBookmarks: async (courseId: string) => {
    const response = await api.get(`/progress/${courseId}/bookmarks`)
    return response.data
  },
}

// User API
export const userAPI = {
  getDashboard: async () => {
    const response = await api.get('/users/dashboard')
    return response.data
  },

  getAchievements: async () => {
    const response = await api.get('/users/achievements')
    return response.data
  },

  getLearningStats: async (period?: string) => {
    const response = await api.get('/users/learning-stats', { params: { period } })
    return response.data
  },

  updatePreferences: async (data: {
    emailNotifications: boolean
    pushNotifications: boolean
    learningReminders: boolean
    weeklyDigest: boolean
    language: string
    timezone: string
  }) => {
    const response = await api.put('/users/preferences', data)
    return response.data
  },

  deleteAccount: async (password: string) => {
    const response = await api.delete('/users/account', { data: { password } })
    return response.data
  },
}

// Playground API
export const playgroundAPI = {
  executeCode: async (data: {
    code: string
    language: string
    input?: string
    timeout?: number
  }): Promise<PlaygroundExecution> => {
    const response = await api.post('/playground/execute', data)
    return response.data
  },

  chatWithAI: async (data: {
    message: string
    context?: any
    model?: string
  }): Promise<AIChat> => {
    const response = await api.post('/playground/ai-chat', data)
    return response.data
  },

  getTemplates: async (params?: {
    category?: string
    language?: string
    search?: string
    page?: number
    limit?: number
  }) => {
    const response = await api.get('/playground/templates', { params })
    return response.data
  },

  getTemplate: async (id: string): Promise<Template> => {
    const response = await api.get(`/playground/templates/${id}`)
    return response.data
  },

  createTemplate: async (data: {
    name: string
    description?: string
    code: string
    language: string
    category: string
    tags?: string[]
    isPublic?: boolean
  }) => {
    const response = await api.post('/playground/templates', data)
    return response.data
  },

  getLanguages: async () => {
    const response = await api.get('/playground/languages')
    return response.data
  },
}

// Payments API
export const paymentsAPI = {
  createPaymentIntent: async (data: {
    courseId: string
    amount: number
    currency: string
  }) => {
    const response = await api.post('/payments/create-payment-intent', data)
    return response.data
  },

  createSubscription: async (data: {
    priceId: string
    paymentMethodId: string
  }) => {
    const response = await api.post('/payments/create-subscription', data)
    return response.data
  },

  getPaymentHistory: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get('/payments/history', { params })
    return response.data
  },

  cancelSubscription: async () => {
    const response = await api.post('/payments/cancel-subscription')
    return response.data
  },

  updatePaymentMethod: async (paymentMethodId: string) => {
    const response = await api.put('/payments/payment-method', { paymentMethodId })
    return response.data
  },
}

// Analytics API (for admin/instructor use)
export const analyticsAPI = {
  getCourseAnalytics: async (courseId: string, period?: string) => {
    const response = await api.get(`/analytics/courses/${courseId}`, { params: { period } })
    return response.data
  },

  getUserAnalytics: async (period?: string) => {
    const response = await api.get('/analytics/users', { params: { period } })
    return response.data
  },

  getRevenueAnalytics: async (period?: string) => {
    const response = await api.get('/analytics/revenue', { params: { period } })
    return response.data
  },
}

export default api