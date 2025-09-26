export interface CourseProgress {
  _id: string
  user: string
  course: string
  overallProgress: number
  completedLectures: number
  totalLectures: number
  watchTime: number
  lastAccessedAt: string
  completedAt?: string
  modules: ModuleProgress[]
  quizzes: QuizAttempt[]
  notes: Note[]
  bookmarks: string[]
  certificates: string[]
  achievements: string[]
  streakDays: number
  totalPoints: number
  createdAt: string
  updatedAt: string
}

export interface ModuleProgress {
  moduleId: string
  progress: number
  completedLectures: number
  totalLectures: number
  watchTime: number
  isCompleted: boolean
  completedAt?: string
  lectures: LectureProgress[]
}

export interface LectureProgress {
  lectureId: string
  watchTime: number
  totalDuration: number
  progress: number
  isCompleted: boolean
  lastWatchedPosition: number
  completedAt?: string
  notes: Note[]
  isBookmarked: boolean
}

export interface QuizAttempt {
  _id: string
  quiz: string
  score: number
  maxScore: number
  percentage: number
  passed: boolean
  answers: QuizAnswer[]
  timeSpent: number
  completedAt: string
  attempt: number
}

export interface QuizAnswer {
  questionId: string
  answer: string | string[]
  isCorrect: boolean
  points: number
}

export interface Note {
  _id: string
  lecture: string
  content: string
  timestamp: number
  createdAt: string
  updatedAt: string
}

export interface LearningStats {
  totalCourses: number
  completedCourses: number
  inProgressCourses: number
  totalWatchTime: number
  averageProgress: number
  streakDays: number
  totalPoints: number
  achievements: Achievement[]
  weeklyProgress: Array<{
    week: string
    watchTime: number
    coursesCompleted: number
    points: number
  }>
  monthlyProgress: Array<{
    month: string
    watchTime: number
    coursesCompleted: number
    points: number
  }>
}

export interface Achievement {
  _id: string
  title: string
  description: string
  icon: string
  type: 'course' | 'streak' | 'points' | 'quiz' | 'time'
  requirement: number
  points: number
  unlockedAt?: string
  isUnlocked: boolean
}