import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  ClockIcon,
  UserGroupIcon,
  BookOpenIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid'
import LoadingSpinner from '../components/layout/LoadingSpinner'

interface Course {
  id: string
  title: string
  description: string
  instructor: string
  instructorAvatar: string
  thumbnail: string
  duration: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  category: string
  rating: number
  reviewCount: number
  enrolledCount: number
  price: number
  originalPrice?: number
  tags: string[]
  isPopular?: boolean
  isNew?: boolean
}

const Courses: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([])
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedLevel, setSelectedLevel] = useState('All')
  const [sortBy, setSortBy] = useState('popular')
  const [showFilters, setShowFilters] = useState(false)

  // Comprehensive course catalog with prepared lectures
  const mockCourses: Course[] = [
    {
      id: '1',
      title: 'Introduction to Machine Learning',
      description: 'Learn the fundamentals of machine learning with hands-on projects and real-world applications.',
      instructor: 'Dr. Sarah Chen',
      instructorAvatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400&h=250&fit=crop',
      duration: '8 weeks',
      level: 'Beginner',
      category: 'Machine Learning',
      rating: 4.8,
      reviewCount: 1250,
      enrolledCount: 15420,
      price: 99,
      originalPrice: 149,
      tags: ['Python', 'Scikit-learn', 'Data Science'],
      isPopular: true
    },
    {
      id: '2',
      title: 'Deep Learning with PyTorch',
      description: 'Master deep learning concepts and build neural networks using PyTorch framework.',
      instructor: 'Prof. Michael Rodriguez',
      instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=250&fit=crop',
      duration: '12 weeks',
      level: 'Intermediate',
      category: 'Deep Learning',
      rating: 4.9,
      reviewCount: 890,
      enrolledCount: 8750,
      price: 149,
      originalPrice: 199,
      tags: ['PyTorch', 'Neural Networks', 'Computer Vision'],
      isNew: true
    },
    {
      id: '3',
      title: 'Natural Language Processing',
      description: 'Explore NLP techniques and build chatbots, sentiment analysis, and language models.',
      instructor: 'Dr. Emily Watson',
      instructorAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&h=250&fit=crop',
      duration: '10 weeks',
      level: 'Advanced',
      category: 'NLP',
      rating: 4.7,
      reviewCount: 650,
      enrolledCount: 5200,
      price: 179,
      tags: ['NLTK', 'Transformers', 'BERT'],
      isPopular: true
    },
    {
      id: '4',
      title: 'Computer Vision Fundamentals',
      description: 'Learn image processing, object detection, and facial recognition using OpenCV and TensorFlow.',
      instructor: 'Dr. James Liu',
      instructorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400&h=250&fit=crop',
      duration: '9 weeks',
      level: 'Intermediate',
      category: 'Computer Vision',
      rating: 4.6,
      reviewCount: 420,
      enrolledCount: 3800,
      price: 129,
      tags: ['OpenCV', 'TensorFlow', 'Image Processing']
    },
    {
      id: '5',
      title: 'AI Ethics and Responsible AI',
      description: 'Understand the ethical implications of AI and learn to build responsible AI systems.',
      instructor: 'Prof. Anna Thompson',
      instructorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=250&fit=crop',
      duration: '6 weeks',
      level: 'Beginner',
      category: 'AI Ethics',
      rating: 4.5,
      reviewCount: 280,
      enrolledCount: 2100,
      price: 79,
      tags: ['Ethics', 'Bias', 'Fairness'],
      isNew: true
    },
    {
      id: '6',
      title: 'Reinforcement Learning',
      description: 'Master RL algorithms and build intelligent agents that learn from interaction.',
      instructor: 'Dr. Robert Kim',
      instructorAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=250&fit=crop',
      duration: '14 weeks',
      level: 'Advanced',
      category: 'Reinforcement Learning',
      rating: 4.8,
      reviewCount: 340,
      enrolledCount: 1950,
      price: 199,
      tags: ['Q-Learning', 'Policy Gradient', 'Game AI']
    },
    {
      id: '7',
      title: 'Data Science Fundamentals',
      description: 'Complete introduction to data science with Python, statistics, and visualization.',
      instructor: 'Dr. Maria Garcia',
      instructorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=250&fit=crop',
      duration: '10 weeks',
      level: 'Beginner',
      category: 'Data Science',
      rating: 4.7,
      reviewCount: 980,
      enrolledCount: 12300,
      price: 89,
      originalPrice: 129,
      tags: ['Python', 'Pandas', 'Matplotlib', 'Statistics'],
      isPopular: true
    },
    {
      id: '8',
      title: 'Advanced Neural Networks',
      description: 'Deep dive into advanced neural network architectures and optimization techniques.',
      instructor: 'Prof. David Park',
      instructorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=250&fit=crop',
      duration: '16 weeks',
      level: 'Advanced',
      category: 'Deep Learning',
      rating: 4.9,
      reviewCount: 420,
      enrolledCount: 2800,
      price: 249,
      tags: ['GANs', 'Transformers', 'Optimization', 'Research'],
      isNew: true
    },
    {
      id: '9',
      title: 'AI for Business Applications',
      description: 'Learn how to implement AI solutions in business contexts and drive digital transformation.',
      instructor: 'Dr. Lisa Johnson',
      instructorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=250&fit=crop',
      duration: '8 weeks',
      level: 'Intermediate',
      category: 'Business AI',
      rating: 4.6,
      reviewCount: 650,
      enrolledCount: 5400,
      price: 159,
      tags: ['Strategy', 'ROI', 'Implementation', 'Case Studies']
    },
    {
      id: '10',
      title: 'Generative AI and Large Language Models',
      description: 'Explore the latest in generative AI, from GPT to DALL-E and beyond.',
      instructor: 'Dr. Alex Chen',
      instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=250&fit=crop',
      duration: '12 weeks',
      level: 'Advanced',
      category: 'Generative AI',
      rating: 4.9,
      reviewCount: 1100,
      enrolledCount: 8900,
      price: 199,
      originalPrice: 299,
      tags: ['GPT', 'DALL-E', 'Prompt Engineering', 'Fine-tuning'],
      isPopular: true,
      isNew: true
    }
  ]

  const categories = ['All', 'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'AI Ethics', 'Reinforcement Learning', 'Data Science', 'Business AI', 'Generative AI']
  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced']

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCourses(mockCourses)
      setFilteredCourses(mockCourses)
      setLoading(false)
    }, 1000)
  }, [])

  useEffect(() => {
    let filtered = courses

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.instructor.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    }

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(course => course.category === selectedCategory)
    }

    // Filter by level
    if (selectedLevel !== 'All') {
      filtered = filtered.filter(course => course.level === selectedLevel)
    }

    // Sort courses
    switch (sortBy) {
      case 'popular':
        filtered.sort((a, b) => b.enrolledCount - a.enrolledCount)
        break
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating)
        break
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price)
        break
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price)
        break
      case 'newest':
        filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0))
        break
      default:
        break
    }

    setFilteredCourses(filtered)
  }, [courses, searchTerm, selectedCategory, selectedLevel, sortBy])

  const CourseCard = ({ course }: { course: Course }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="card overflow-hidden hover:card-hover group"
    >
      <div className="relative">
        <img
          src={course.thumbnail}
          alt={course.title}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-4 left-4 flex gap-2">
          {course.isPopular && (
            <span className="badge-primary text-xs">Popular</span>
          )}
          {course.isNew && (
            <span className="badge-secondary text-xs">New</span>
          )}
        </div>
        <div className="absolute top-4 right-4">
          <span className={`badge text-xs ${
            course.level === 'Beginner' ? 'badge-success' :
            course.level === 'Intermediate' ? 'badge-warning' :
            'badge-danger'
          }`}>
            {course.level}
          </span>
        </div>
      </div>

      <div className="p-6">
        <div className="flex items-center mb-2">
          <span className="text-sm text-primary-600 dark:text-primary-400 font-medium">
            {course.category}
          </span>
        </div>

        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
          {course.title}
        </h3>

        <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
          {course.description}
        </p>

        <div className="flex items-center mb-4">
          <img
            src={course.instructorAvatar}
            alt={course.instructor}
            className="w-8 h-8 rounded-full mr-3"
          />
          <span className="text-sm text-gray-600 dark:text-gray-300">
            {course.instructor}
          </span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <div className="flex items-center">
              <ClockIcon className="w-4 h-4 mr-1" />
              {course.duration}
            </div>
            <div className="flex items-center">
              <UserGroupIcon className="w-4 h-4 mr-1" />
              {course.enrolledCount.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <div className="flex items-center mr-2">
              {[...Array(5)].map((_, i) => (
                <StarSolidIcon
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.floor(course.rating)
                      ? 'text-yellow-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {course.rating}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
              ({course.reviewCount})
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              ${course.price}
            </span>
            {course.originalPrice && (
              <span className="text-lg text-gray-500 dark:text-gray-400 line-through">
                ${course.originalPrice}
              </span>
            )}
          </div>
          <Link
            to={`/courses/${course.id}`}
            className="btn-primary text-sm px-4 py-2"
          >
            View Course
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-1">
          {course.tags.slice(0, 3).map((tag, index) => (
            <span
              key={index}
              className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Explore Our Courses
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Discover comprehensive AI and machine learning courses designed by industry experts.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search courses, instructors, or topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Filters Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-outline flex items-center space-x-2 lg:hidden"
            >
              <FunnelIcon className="w-5 h-5" />
              <span>Filters</span>
            </button>

            {/* Desktop Filters */}
            <div className="hidden lg:flex items-center space-x-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input-field"
              >
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>

              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="input-field"
              >
                {levels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-field"
              >
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          {/* Mobile Filters */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 lg:hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="input-field"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>

                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="input-field"
                >
                  {levels.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-field"
                >
                  <option value="popular">Most Popular</option>
                  <option value="rating">Highest Rated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </motion.div>
          )}
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-gray-600 dark:text-gray-300">
            Showing {filteredCourses.length} of {courses.length} courses
          </p>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCourses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No courses found
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Courses