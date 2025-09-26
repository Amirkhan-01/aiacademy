import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  PlayIcon,
  ClockIcon,
  UserGroupIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ShareIcon,
  HeartIcon,
  DocumentTextIcon,
  CodeBracketIcon,
  QuestionMarkCircleIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolidIcon, HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useAuth } from '../contexts/AuthContext'
import LoadingSpinner from '../components/layout/LoadingSpinner'
import { toast } from 'react-hot-toast'

interface CourseModule {
  id: string
  title: string
  description: string
  duration: string
  lectures: Lecture[]
  isLocked: boolean
}

interface Lecture {
  id: string
  title: string
  duration: string
  type: 'video' | 'reading' | 'quiz' | 'assignment'
  isCompleted: boolean
  isLocked: boolean
  preview?: boolean
}

interface CourseReview {
  id: string
  user: {
    name: string
    avatar: string
  }
  rating: number
  comment: string
  date: string
  helpful: number
}

interface CourseData {
  id: string
  title: string
  description: string
  longDescription: string
  instructor: {
    name: string
    avatar: string
    bio: string
    rating: number
    students: number
  }
  thumbnail: string
  videoPreview: string
  duration: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  category: string
  rating: number
  reviewCount: number
  enrolledCount: number
  price: number
  originalPrice?: number
  tags: string[]
  whatYouWillLearn: string[]
  requirements: string[]
  modules: CourseModule[]
  reviews: CourseReview[]
  isEnrolled: boolean
  isFavorited: boolean
  lastUpdated: string
  language: string
  certificate: boolean
}

const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [course, setCourse] = useState<CourseData | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'overview' | 'curriculum' | 'reviews'>('overview')
  const [enrolling, setEnrolling] = useState(false)

  // Mock data - replace with actual API call
  const mockCourse: CourseData = {
    id: '1',
    title: 'Introduction to Machine Learning',
    description: 'Learn the fundamentals of machine learning with hands-on projects and real-world applications.',
    longDescription: 'This comprehensive course covers the essential concepts of machine learning, from basic algorithms to advanced techniques. You\'ll learn how to build, train, and evaluate machine learning models using Python and popular libraries like scikit-learn, pandas, and numpy. The course includes hands-on projects that will help you apply what you\'ve learned to real-world problems.',
    instructor: {
      name: 'Dr. Sarah Chen',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      bio: 'Dr. Sarah Chen is a leading expert in machine learning with over 10 years of experience in both academia and industry. She has published numerous papers in top-tier conferences and has worked at companies like Google and Microsoft.',
      rating: 4.9,
      students: 25000
    },
    thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&h=450&fit=crop',
    videoPreview: 'https://example.com/preview.mp4',
    duration: '8 weeks',
    level: 'Beginner',
    category: 'Machine Learning',
    rating: 4.8,
    reviewCount: 1250,
    enrolledCount: 15420,
    price: 99,
    originalPrice: 149,
    tags: ['Python', 'Scikit-learn', 'Data Science', 'Algorithms'],
    whatYouWillLearn: [
      'Understand the fundamentals of machine learning',
      'Build and train machine learning models',
      'Work with popular Python libraries like scikit-learn',
      'Apply ML algorithms to real-world problems',
      'Evaluate and improve model performance',
      'Handle different types of data and features'
    ],
    requirements: [
      'Basic knowledge of Python programming',
      'High school level mathematics',
      'No prior machine learning experience required'
    ],
    modules: [
      {
        id: '1',
        title: 'Introduction to Machine Learning',
        description: 'Get started with the basics of machine learning',
        duration: '2 hours',
        isLocked: false,
        lectures: [
          {
            id: '1',
            title: 'What is Machine Learning?',
            duration: '15 min',
            type: 'video',
            isCompleted: false,
            isLocked: false,
            preview: true
          },
          {
            id: '2',
            title: 'Types of Machine Learning',
            duration: '20 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '3',
            title: 'Setting up the Environment',
            duration: '25 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '4',
            title: 'Knowledge Check',
            duration: '10 min',
            type: 'quiz',
            isCompleted: false,
            isLocked: false
          }
        ]
      },
      {
        id: '2',
        title: 'Data Preprocessing',
        description: 'Learn how to prepare and clean your data',
        duration: '3 hours',
        isLocked: false,
        lectures: [
          {
            id: '5',
            title: 'Understanding Your Data',
            duration: '30 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '6',
            title: 'Handling Missing Values',
            duration: '25 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '7',
            title: 'Feature Scaling and Normalization',
            duration: '20 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '8',
            title: 'Data Preprocessing Lab',
            duration: '45 min',
            type: 'assignment',
            isCompleted: false,
            isLocked: false
          }
        ]
      },
      {
        id: '3',
        title: 'Supervised Learning Algorithms',
        description: 'Explore classification and regression algorithms',
        duration: '4 hours',
        isLocked: false,
        lectures: [
          {
            id: '9',
            title: 'Linear Regression',
            duration: '35 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '10',
            title: 'Logistic Regression',
            duration: '30 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '11',
            title: 'Decision Trees',
            duration: '40 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '12',
            title: 'Random Forest',
            duration: '25 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '13',
            title: 'Support Vector Machines',
            duration: '35 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '14',
            title: 'Algorithm Comparison Lab',
            duration: '60 min',
            type: 'assignment',
            isCompleted: false,
            isLocked: false
          }
        ]
      },
      {
        id: '4',
        title: 'Unsupervised Learning',
        description: 'Discover patterns in data without labels',
        duration: '3 hours',
        isLocked: false,
        lectures: [
          {
            id: '15',
            title: 'K-Means Clustering',
            duration: '30 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '16',
            title: 'Hierarchical Clustering',
            duration: '25 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '17',
            title: 'Principal Component Analysis (PCA)',
            duration: '40 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '18',
            title: 'Clustering Project',
            duration: '50 min',
            type: 'assignment',
            isCompleted: false,
            isLocked: false
          }
        ]
      },
      {
        id: '5',
        title: 'Model Evaluation and Optimization',
        description: 'Learn to evaluate and improve your models',
        duration: '3.5 hours',
        isLocked: false,
        lectures: [
          {
            id: '19',
            title: 'Cross-Validation',
            duration: '30 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '20',
            title: 'Performance Metrics',
            duration: '35 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '21',
            title: 'Hyperparameter Tuning',
            duration: '40 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '22',
            title: 'Overfitting and Regularization',
            duration: '30 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '23',
            title: 'Model Optimization Lab',
            duration: '55 min',
            type: 'assignment',
            isCompleted: false,
            isLocked: false
          }
        ]
      },
      {
        id: '6',
        title: 'Real-World Applications',
        description: 'Apply ML to solve real business problems',
        duration: '4 hours',
        isLocked: false,
        lectures: [
          {
            id: '24',
            title: 'Case Study: Customer Segmentation',
            duration: '45 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '25',
            title: 'Case Study: Fraud Detection',
            duration: '40 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '26',
            title: 'Case Study: Recommendation Systems',
            duration: '50 min',
            type: 'video',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '27',
            title: 'Final Project: End-to-End ML Pipeline',
            duration: '120 min',
            type: 'assignment',
            isCompleted: false,
            isLocked: false
          },
          {
            id: '28',
            title: 'Course Completion Quiz',
            duration: '15 min',
            type: 'quiz',
            isCompleted: false,
            isLocked: false
          }
        ]
      }
    ],
    reviews: [
      {
        id: '1',
        user: {
          name: 'John Smith',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face'
        },
        rating: 5,
        comment: 'Excellent course! The instructor explains complex concepts in a very clear and understandable way.',
        date: '2024-01-10',
        helpful: 24
      },
      {
        id: '2',
        user: {
          name: 'Emily Johnson',
          avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face'
        },
        rating: 4,
        comment: 'Great content and practical examples. Would recommend to anyone starting with ML.',
        date: '2024-01-08',
        helpful: 18
      }
    ],
    isEnrolled: false,
    isFavorited: false,
    lastUpdated: '2024-01-01',
    language: 'English',
    certificate: true
  }

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCourse(mockCourse)
      setLoading(false)
    }, 1000)
  }, [id])

  const toggleModule = (moduleId: string) => {
    const newExpanded = new Set(expandedModules)
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId)
    } else {
      newExpanded.add(moduleId)
    }
    setExpandedModules(newExpanded)
  }

  const handleEnroll = async () => {
    if (!user) {
      toast.error('Please log in to enroll in courses')
      return
    }

    setEnrolling(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      setCourse(prev => prev ? { ...prev, isEnrolled: true } : null)
      toast.success('Successfully enrolled in the course!')
    } catch (error) {
      toast.error('Failed to enroll in course')
    } finally {
      setEnrolling(false)
    }
  }

  const handleFavorite = () => {
    setCourse(prev => prev ? { ...prev, isFavorited: !prev.isFavorited } : null)
    toast.success(course?.isFavorited ? 'Removed from favorites' : 'Added to favorites')
  }

  const getLectureIcon = (type: Lecture['type']) => {
    switch (type) {
      case 'video':
        return <PlayIcon className="w-4 h-4" />
      case 'reading':
        return <DocumentTextIcon className="w-4 h-4" />
      case 'quiz':
        return <QuestionMarkCircleIcon className="w-4 h-4" />
      case 'assignment':
        return <CodeBracketIcon className="w-4 h-4" />
      default:
        return <BookOpenIcon className="w-4 h-4" />
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Course not found
          </h1>
          <Link to="/courses" className="btn-primary">
            Browse Courses
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Hero Section */}
      <div className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="flex items-center space-x-2 mb-4">
                  <span className="text-primary-400 font-medium">{course.category}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-400">{course.level}</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold mb-4">
                  {course.title}
                </h1>
                <p className="text-xl text-gray-300 mb-6">
                  {course.description}
                </p>
                <div className="flex items-center space-x-6 text-sm">
                  <div className="flex items-center">
                    <StarSolidIcon className="w-5 h-5 text-yellow-400 mr-1" />
                    <span className="font-medium">{course.rating}</span>
                    <span className="text-gray-400 ml-1">({course.reviewCount} reviews)</span>
                  </div>
                  <div className="flex items-center">
                    <UserGroupIcon className="w-5 h-5 text-gray-400 mr-1" />
                    <span>{course.enrolledCount.toLocaleString()} students</span>
                  </div>
                  <div className="flex items-center">
                    <ClockIcon className="w-5 h-5 text-gray-400 mr-1" />
                    <span>{course.duration}</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg"
              >
                <div className="relative mb-4">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                  <button className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg hover:bg-opacity-40 transition-all">
                    <PlayIcon className="w-16 h-16 text-white" />
                  </button>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      ${course.price}
                    </span>
                    {course.originalPrice && (
                      <span className="text-lg text-gray-500 line-through">
                        ${course.originalPrice}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={handleFavorite}
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    {course.isFavorited ? (
                      <HeartSolidIcon className="w-6 h-6 text-red-500" />
                    ) : (
                      <HeartIcon className="w-6 h-6 text-gray-400" />
                    )}
                  </button>
                </div>

                {course.isEnrolled ? (
                  <Link
                    to={`/courses/${course.id}/learn`}
                    className="btn-primary w-full mb-4"
                  >
                    Continue Learning
                  </Link>
                ) : (
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="btn-primary w-full mb-4 disabled:opacity-50"
                  >
                    {enrolling ? (
                      <LoadingSpinner size="sm" color="white" />
                    ) : (
                      'Enroll Now'
                    )}
                  </button>
                )}

                <button className="btn-outline w-full mb-4">
                  <ShareIcon className="w-4 h-4 mr-2" />
                  Share Course
                </button>

                <div className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex items-center justify-between">
                    <span>Language:</span>
                    <span className="font-medium">{course.language}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Last updated:</span>
                    <span className="font-medium">{course.lastUpdated}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Certificate:</span>
                    <span className="font-medium">
                      {course.certificate ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
              <nav className="flex space-x-8">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'curriculum', label: 'Curriculum' },
                  { id: 'reviews', label: 'Reviews' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                      About this course
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                      {course.longDescription}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                      What you'll learn
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {course.whatYouWillLearn.map((item, index) => (
                        <div key={index} className="flex items-start space-x-3">
                          <CheckIcon className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-300">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                      Requirements
                    </h3>
                    <ul className="space-y-2">
                      {course.requirements.map((requirement, index) => (
                        <li key={index} className="flex items-start space-x-3">
                          <div className="w-2 h-2 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-gray-600 dark:text-gray-300">{requirement}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                      Tags
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {course.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 px-3 py-1 rounded-full text-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'curriculum' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    Course Curriculum
                  </h2>
                  {course.modules.map((module) => (
                    <div key={module.id} className="card">
                      <button
                        onClick={() => toggleModule(module.id)}
                        className="w-full p-6 text-left flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            {module.title}
                          </h3>
                          <p className="text-gray-600 dark:text-gray-300 text-sm mb-2">
                            {module.description}
                          </p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                            <span>{module.lectures.length} lectures</span>
                            <span>{module.duration}</span>
                            {module.isLocked && (
                              <span className="text-orange-500">🔒 Locked</span>
                            )}
                          </div>
                        </div>
                        {expandedModules.has(module.id) ? (
                          <ChevronUpIcon className="w-5 h-5 text-gray-400" />
                        ) : (
                          <ChevronDownIcon className="w-5 h-5 text-gray-400" />
                        )}
                      </button>

                      {expandedModules.has(module.id) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="border-t border-gray-200 dark:border-gray-700"
                        >
                          <div className="p-6 pt-4">
                            <div className="space-y-3">
                              {module.lectures.map((lecture) => (
                                <div
                                  key={lecture.id}
                                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                  <div className="flex items-center space-x-3">
                                    <div className={`p-2 rounded-full ${
                                      lecture.isCompleted
                                        ? 'bg-green-100 text-green-600'
                                        : lecture.isLocked
                                        ? 'bg-gray-100 text-gray-400'
                                        : 'bg-primary-100 text-primary-600'
                                    }`}>
                                      {lecture.isCompleted ? (
                                        <CheckIcon className="w-4 h-4" />
                                      ) : (
                                        getLectureIcon(lecture.type)
                                      )}
                                    </div>
                                    <div>
                                      <h4 className={`font-medium ${
                                        lecture.isLocked
                                          ? 'text-gray-400'
                                          : 'text-gray-900 dark:text-white'
                                      }`}>
                                        {lecture.title}
                                      </h4>
                                      <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                                        <span>{lecture.duration}</span>
                                        {lecture.preview && (
                                          <span className="text-primary-600 dark:text-primary-400">
                                            • Preview
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  {lecture.isLocked && (
                                    <span className="text-xs text-orange-500">🔒</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      Student Reviews
                    </h2>
                    <div className="flex items-center space-x-2">
                      <StarSolidIcon className="w-5 h-5 text-yellow-400" />
                      <span className="font-medium text-gray-900 dark:text-white">
                        {course.rating}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400">
                        ({course.reviewCount} reviews)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {course.reviews.map((review) => (
                      <div key={review.id} className="card p-6">
                        <div className="flex items-start space-x-4">
                          <img
                            src={review.user.avatar}
                            alt={review.user.name}
                            className="w-12 h-12 rounded-full"
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-gray-900 dark:text-white">
                                {review.user.name}
                              </h4>
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                {review.date}
                              </span>
                            </div>
                            <div className="flex items-center mb-3">
                              {[...Array(5)].map((_, i) => (
                                <StarSolidIcon
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < review.rating
                                      ? 'text-yellow-400'
                                      : 'text-gray-300 dark:text-gray-600'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="text-gray-600 dark:text-gray-300 mb-3">
                              {review.comment}
                            </p>
                            <div className="flex items-center space-x-4 text-sm">
                              <button className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
                                Helpful ({review.helpful})
                              </button>
                              <button className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
                                Reply
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Instructor Info */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="card p-6 sticky top-8"
            >
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Your Instructor
              </h3>
              <div className="flex items-center space-x-4 mb-4">
                <img
                  src={course.instructor.avatar}
                  alt={course.instructor.name}
                  className="w-16 h-16 rounded-full"
                />
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {course.instructor.name}
                  </h4>
                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center">
                      <StarSolidIcon className="w-4 h-4 text-yellow-400 mr-1" />
                      <span>{course.instructor.rating}</span>
                    </div>
                    <div className="flex items-center">
                      <UserGroupIcon className="w-4 h-4 mr-1" />
                      <span>{course.instructor.students.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                {course.instructor.bio}
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CourseDetail