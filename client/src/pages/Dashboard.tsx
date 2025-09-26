import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AcademicCapIcon,
  BookOpenIcon,
  ClockIcon,
  TrophyIcon,
  FireIcon,
  ChartBarIcon,
  PlayIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import LoadingSpinner from '../components/layout/LoadingSpinner'

interface EnrolledCourse {
  id: string
  title: string
  instructor: string
  thumbnail: string
  progress: number
  totalLectures: number
  completedLectures: number
  lastAccessed: string
  nextDeadline?: string
  category: string
}

interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  unlockedAt: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

interface LearningStats {
  totalHours: number
  coursesCompleted: number
  currentStreak: number
  longestStreak: number
  certificatesEarned: number
  skillsLearned: number
}

interface Activity {
  id: string
  type: 'course_completed' | 'lecture_watched' | 'quiz_passed' | 'achievement_unlocked'
  title: string
  description: string
  timestamp: string
  courseId?: string
}

const Dashboard: React.FC = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [learningStats, setLearningStats] = useState<LearningStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<Activity[]>([])

  // Mock data - replace with actual API calls
  const mockEnrolledCourses: EnrolledCourse[] = [
    {
      id: '1',
      title: 'Introduction to Machine Learning',
      instructor: 'Dr. Sarah Chen',
      thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400&h=250&fit=crop',
      progress: 65,
      totalLectures: 24,
      completedLectures: 16,
      lastAccessed: '2024-01-15',
      nextDeadline: '2024-01-20',
      category: 'Machine Learning'
    },
    {
      id: '2',
      title: 'Deep Learning with PyTorch',
      instructor: 'Prof. Michael Rodriguez',
      thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=250&fit=crop',
      progress: 30,
      totalLectures: 32,
      completedLectures: 10,
      lastAccessed: '2024-01-14',
      category: 'Deep Learning'
    },
    {
      id: '3',
      title: 'AI Ethics and Responsible AI',
      instructor: 'Prof. Anna Thompson',
      thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=250&fit=crop',
      progress: 90,
      totalLectures: 18,
      completedLectures: 16,
      lastAccessed: '2024-01-13',
      category: 'AI Ethics'
    }
  ]

  const mockAchievements: Achievement[] = [
    {
      id: '1',
      title: 'First Steps',
      description: 'Completed your first lecture',
      icon: '🎯',
      unlockedAt: '2024-01-10',
      rarity: 'common'
    },
    {
      id: '2',
      title: 'Week Warrior',
      description: 'Maintained a 7-day learning streak',
      icon: '🔥',
      unlockedAt: '2024-01-12',
      rarity: 'rare'
    },
    {
      id: '3',
      title: 'Quiz Master',
      description: 'Scored 100% on 5 quizzes',
      icon: '🏆',
      unlockedAt: '2024-01-14',
      rarity: 'epic'
    }
  ]

  const mockLearningStats: LearningStats = {
    totalHours: 47.5,
    coursesCompleted: 2,
    currentStreak: 5,
    longestStreak: 12,
    certificatesEarned: 2,
    skillsLearned: 8
  }

  const mockRecentActivity: Activity[] = [
    {
      id: '1',
      type: 'lecture_watched',
      title: 'Completed: Neural Network Basics',
      description: 'Introduction to Machine Learning',
      timestamp: '2024-01-15T10:30:00Z',
      courseId: '1'
    },
    {
      id: '2',
      type: 'quiz_passed',
      title: 'Passed: Linear Regression Quiz',
      description: 'Scored 95% on the quiz',
      timestamp: '2024-01-15T09:15:00Z',
      courseId: '1'
    },
    {
      id: '3',
      type: 'achievement_unlocked',
      title: 'Achievement Unlocked: Quiz Master',
      description: 'Scored 100% on 5 quizzes',
      timestamp: '2024-01-14T16:45:00Z'
    }
  ]

  useEffect(() => {
    // Simulate API calls
    setTimeout(() => {
      setEnrolledCourses(mockEnrolledCourses)
      setAchievements(mockAchievements)
      setLearningStats(mockLearningStats)
      setRecentActivity(mockRecentActivity)
      setLoading(false)
    }, 1000)
  }, [])

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'course_completed':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />
      case 'lecture_watched':
        return <PlayIcon className="w-5 h-5 text-blue-500" />
      case 'quiz_passed':
        return <AcademicCapIcon className="w-5 h-5 text-purple-500" />
      case 'achievement_unlocked':
        return <TrophyIcon className="w-5 h-5 text-yellow-500" />
      default:
        return <BookOpenIcon className="w-5 h-5 text-gray-500" />
    }
  }

  const getRarityColor = (rarity: Achievement['rarity']) => {
    switch (rarity) {
      case 'common':
        return 'border-gray-300 bg-gray-50'
      case 'rare':
        return 'border-blue-300 bg-blue-50'
      case 'epic':
        return 'border-purple-300 bg-purple-50'
      case 'legendary':
        return 'border-yellow-300 bg-yellow-50'
      default:
        return 'border-gray-300 bg-gray-50'
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {user?.firstName || 'Student'}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Continue your AI learning journey and track your progress.
          </p>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8"
        >
          <div className="card p-4 text-center">
            <ClockIcon className="w-8 h-8 text-primary-600 dark:text-primary-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {learningStats?.totalHours}h
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Total Hours
            </div>
          </div>

          <div className="card p-4 text-center">
            <BookOpenIcon className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {learningStats?.coursesCompleted}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Completed
            </div>
          </div>

          <div className="card p-4 text-center">
            <FireIcon className="w-8 h-8 text-orange-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {learningStats?.currentStreak}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Day Streak
            </div>
          </div>

          <div className="card p-4 text-center">
            <TrophyIcon className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {learningStats?.certificatesEarned}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Certificates
            </div>
          </div>

          <div className="card p-4 text-center">
            <ChartBarIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {learningStats?.skillsLearned}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Skills
            </div>
          </div>

          <div className="card p-4 text-center">
            <AcademicCapIcon className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {achievements.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Achievements
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Continue Learning */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Continue Learning
              </h2>
              <div className="space-y-4">
                {enrolledCourses.map((course) => (
                  <div key={course.id} className="card p-6 hover:card-hover">
                    <div className="flex items-center space-x-4">
                      <img
                        src={course.thumbnail}
                        alt={course.title}
                        className="w-20 h-20 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {course.title}
                          </h3>
                          {course.nextDeadline && (
                            <div className="flex items-center text-orange-600 dark:text-orange-400">
                              <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                              <span className="text-sm">Due {course.nextDeadline}</span>
                            </div>
                          )}
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 text-sm mb-3">
                          {course.instructor} • {course.category}
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex-1 mr-4">
                            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300 mb-1">
                              <span>Progress</span>
                              <span>{course.completedLectures}/{course.totalLectures} lectures</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <div
                                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${course.progress}%` }}
                              ></div>
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                              {course.progress}% complete
                            </div>
                          </div>
                          <Link
                            to={`/courses/${course.id}`}
                            className="btn-primary text-sm px-4 py-2"
                          >
                            Continue
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Recent Activity */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Recent Activity
              </h2>
              <div className="card p-6">
                <div className="space-y-4">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-start space-x-3">
                      <div className="flex-shrink-0 mt-1">
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1">
                        <p className="text-gray-900 dark:text-white font-medium">
                          {activity.title}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300 text-sm">
                          {activity.description}
                        </p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                          {new Date(activity.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Achievements */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Recent Achievements
              </h2>
              <div className="space-y-3">
                {achievements.slice(0, 3).map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`card p-4 border-2 ${getRarityColor(achievement.rarity)}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">{achievement.icon}</div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                          {achievement.title}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-300 text-xs">
                          {achievement.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                to="/achievements"
                className="block text-center text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm mt-4"
              >
                View all achievements
              </Link>
            </motion.div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Quick Actions
              </h2>
              <div className="space-y-3">
                <Link
                  to="/courses"
                  className="block card p-4 hover:card-hover text-center"
                >
                  <BookOpenIcon className="w-8 h-8 text-primary-600 dark:text-primary-400 mx-auto mb-2" />
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Browse Courses
                  </div>
                </Link>
                <Link
                  to="/playground"
                  className="block card p-4 hover:card-hover text-center"
                >
                  <PlayIcon className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    AI Playground
                  </div>
                </Link>
                <Link
                  to="/profile"
                  className="block card p-4 hover:card-hover text-center"
                >
                  <AcademicCapIcon className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    View Profile
                  </div>
                </Link>
              </div>
            </motion.div>

            {/* Learning Streak */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Learning Streak
              </h2>
              <div className="card p-6 text-center">
                <FireIcon className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  {learningStats?.currentStreak} days
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
                  Keep it up! Your longest streak was {learningStats?.longestStreak} days.
                </p>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Come back tomorrow to continue your streak!
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard