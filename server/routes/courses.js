const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Course = require('../models/Course');
const Progress = require('../models/Progress');
const User = require('../models/User');
const { auth, optionalAuth, courseAccessAuth, instructorAuth, adminAuth, authRateLimit } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateCourseSearch = [
  query('search').optional().trim().isLength({ max: 100 }).withMessage('Search term too long'),
  query('category').optional().isIn([
    'machine-learning', 'deep-learning', 'computer-vision', 'natural-language-processing',
    'data-science', 'ai-fundamentals', 'robotics', 'ai-ethics', 'reinforcement-learning', 'generative-ai'
  ]).withMessage('Invalid category'),
  query('level').optional().isIn(['beginner', 'intermediate', 'advanced', 'expert']).withMessage('Invalid level'),
  query('pricing').optional().isIn(['free', 'paid', 'premium', 'enterprise']).withMessage('Invalid pricing type'),
  query('sort').optional().isIn(['newest', 'oldest', 'popular', 'rating', 'price-low', 'price-high']).withMessage('Invalid sort option'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
];

const validateEnrollment = [
  body('courseId').isMongoId().withMessage('Invalid course ID'),
  body('paymentIntentId').optional().isString().withMessage('Invalid payment intent ID')
];

const validateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters')
];

// @route   GET /api/courses
// @desc    Get all published courses with filtering and pagination
// @access  Public
router.get('/', validateCourseSearch, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      search,
      category,
      level,
      pricing,
      sort = 'newest',
      page = 1,
      limit = 12,
      featured,
      popular
    } = req.query;

    // Build query
    let query = { status: 'published' };

    // Add filters
    if (category) query.category = category;
    if (level) query.level = level;
    if (pricing) query['pricing.type'] = pricing;
    if (featured === 'true') query.isFeatured = true;
    if (popular === 'true') query.isPopular = true;

    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { shortDescription: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
        { 'instructor.name': { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort options
    let sortOptions = {};
    switch (sort) {
      case 'newest':
        sortOptions = { publishedAt: -1 };
        break;
      case 'oldest':
        sortOptions = { publishedAt: 1 };
        break;
      case 'popular':
        sortOptions = { enrollmentCount: -1, averageRating: -1 };
        break;
      case 'rating':
        sortOptions = { averageRating: -1, totalRatings: -1 };
        break;
      case 'price-low':
        sortOptions = { 'pricing.price': 1 };
        break;
      case 'price-high':
        sortOptions = { 'pricing.price': -1 };
        break;
      default:
        sortOptions = { publishedAt: -1 };
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const courses = await Course.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .select('-modules.lectures.transcript -modules.lectures.codeExamples -modules.lectures.quiz -reviews');

    // Get total count for pagination
    const totalCourses = await Course.countDocuments(query);
    const totalPages = Math.ceil(totalCourses / limitNum);

    // Get aggregated statistics
    const stats = await Course.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalCourses: { $sum: 1 },
          averageRating: { $avg: '$averageRating' },
          totalEnrollments: { $sum: '$enrollmentCount' },
          freeCoursesCount: {
            $sum: { $cond: [{ $eq: ['$pricing.type', 'free'] }, 1, 0] }
          },
          paidCoursesCount: {
            $sum: { $cond: [{ $ne: ['$pricing.type', 'free'] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        courses,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalCourses,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
          limit: limitNum
        },
        stats: stats[0] || {
          totalCourses: 0,
          averageRating: 0,
          totalEnrollments: 0,
          freeCoursesCount: 0,
          paidCoursesCount: 0
        },
        filters: {
          search,
          category,
          level,
          pricing,
          sort
        }
      }
    });

  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching courses'
    });
  }
});

// @route   GET /api/courses/featured
// @desc    Get featured courses
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const featuredCourses = await Course.find({
      status: 'published',
      isFeatured: true
    })
      .sort({ averageRating: -1, enrollmentCount: -1 })
      .limit(6)
      .select('-modules.lectures.transcript -modules.lectures.codeExamples -modules.lectures.quiz -reviews');

    res.json({
      success: true,
      data: {
        courses: featuredCourses
      }
    });

  } catch (error) {
    console.error('Get featured courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching featured courses'
    });
  }
});

// @route   GET /api/courses/categories
// @desc    Get course categories with counts
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await Course.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          averageRating: { $avg: '$averageRating' },
          totalEnrollments: { $sum: '$enrollmentCount' }
        }
      },
      {
        $project: {
          category: '$_id',
          count: 1,
          averageRating: { $round: ['$averageRating', 1] },
          totalEnrollments: 1,
          _id: 0
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Add category metadata
    const categoryMetadata = {
      'machine-learning': {
        name: 'Machine Learning',
        description: 'Learn the fundamentals and advanced concepts of machine learning',
        icon: 'brain'
      },
      'deep-learning': {
        name: 'Deep Learning',
        description: 'Master neural networks and deep learning architectures',
        icon: 'network'
      },
      'computer-vision': {
        name: 'Computer Vision',
        description: 'Build applications that can see and understand images',
        icon: 'eye'
      },
      'natural-language-processing': {
        name: 'Natural Language Processing',
        description: 'Process and understand human language with AI',
        icon: 'message'
      },
      'data-science': {
        name: 'Data Science',
        description: 'Extract insights from data using statistical methods',
        icon: 'chart'
      },
      'ai-fundamentals': {
        name: 'AI Fundamentals',
        description: 'Start your AI journey with core concepts',
        icon: 'lightbulb'
      },
      'robotics': {
        name: 'Robotics',
        description: 'Build intelligent robots and autonomous systems',
        icon: 'robot'
      },
      'ai-ethics': {
        name: 'AI Ethics',
        description: 'Understand the ethical implications of AI technology',
        icon: 'shield'
      },
      'reinforcement-learning': {
        name: 'Reinforcement Learning',
        description: 'Train agents to make decisions through trial and error',
        icon: 'target'
      },
      'generative-ai': {
        name: 'Generative AI',
        description: 'Create content with AI models like GPT and DALL-E',
        icon: 'sparkles'
      }
    };

    const enrichedCategories = categories.map(cat => ({
      ...cat,
      ...categoryMetadata[cat.category]
    }));

    res.json({
      success: true,
      data: {
        categories: enrichedCategories
      }
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching categories'
    });
  }
});

// @route   GET /api/courses/:slug
// @desc    Get course by slug
// @access  Public (with optional auth for enrollment status)
router.get('/:slug', optionalAuth, async (req, res) => {
  try {
    const { slug } = req.params;

    // Find course by slug
    const course = await Course.findOne({ slug, status: 'published' });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Increment view count
    course.analytics.views += 1;
    if (req.user) {
      course.analytics.uniqueViews += 1;
    }
    await course.save();

    // Check if user is enrolled (if authenticated)
    let userProgress = null;
    let isEnrolled = false;
    let canAccess = course.pricing.type === 'free';

    if (req.user) {
      userProgress = await Progress.findOne({
        userId: req.user.userId,
        courseId: course._id
      });

      isEnrolled = !!userProgress;
      
      // Check access for paid courses
      if (course.pricing.type !== 'free') {
        canAccess = isEnrolled && ['paid', 'gifted'].includes(userProgress?.enrollmentType);
        
        // Check subscription access for premium courses
        if (!canAccess && course.pricing.type === 'premium') {
          canAccess = ['premium', 'enterprise'].includes(req.user.subscription?.type) &&
                     req.user.subscription?.status === 'active';
        }
      }
    }

    // Prepare course data based on access level
    let courseData = course.toObject();

    // If user doesn't have access, limit the content shown
    if (!canAccess) {
      courseData.modules = courseData.modules.map(module => ({
        ...module,
        lectures: module.lectures.map((lecture, index) => {
          // Show first lecture and any preview lectures
          if (index === 0 || lecture.isPreview) {
            return {
              ...lecture,
              transcript: undefined,
              codeExamples: undefined,
              quiz: undefined
            };
          }
          
          // For other lectures, show limited info
          return {
            _id: lecture._id,
            title: lecture.title,
            description: lecture.description,
            duration: lecture.duration,
            order: lecture.order,
            isPreview: lecture.isPreview,
            locked: true
          };
        })
      }));
    }

    // Get related courses
    const relatedCourses = await Course.find({
      _id: { $ne: course._id },
      category: course.category,
      status: 'published'
    })
      .sort({ averageRating: -1, enrollmentCount: -1 })
      .limit(4)
      .select('title slug thumbnail shortDescription level pricing averageRating enrollmentCount totalDuration');

    res.json({
      success: true,
      data: {
        course: courseData,
        userProgress,
        isEnrolled,
        canAccess,
        relatedCourses
      }
    });

  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course'
    });
  }
});

// @route   POST /api/courses/:courseId/enroll
// @desc    Enroll in a course
// @access  Private
router.post('/:courseId/enroll', auth, authRateLimit(), validateEnrollment, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { courseId } = req.params;
    const { paymentIntentId } = req.body;

    // Find course
    const course = await Course.findById(courseId);
    if (!course || course.status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not available'
      });
    }

    // Check if already enrolled
    const existingProgress = await Progress.findOne({
      userId: req.user.userId,
      courseId
    });

    if (existingProgress) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }

    // Determine enrollment type
    let enrollmentType = 'free';
    if (course.pricing.type !== 'free') {
      if (paymentIntentId) {
        enrollmentType = 'paid';
        // TODO: Verify payment with Stripe
      } else {
        // Check subscription access
        const userSubscription = req.user.subscription;
        if (['premium', 'enterprise'].includes(userSubscription?.type) && 
            userSubscription?.status === 'active') {
          enrollmentType = 'subscription';
        } else {
          return res.status(403).json({
            success: false,
            message: 'Payment required for this course',
            requiresPayment: true,
            coursePrice: course.formattedPrice
          });
        }
      }
    }

    // Create progress record
    const progressData = {
      userId: req.user.userId,
      courseId,
      enrollmentType,
      paymentId: paymentIntentId || null,
      modules: course.modules.map(module => ({
        moduleId: module._id,
        title: module.title,
        lectures: module.lectures.map(lecture => ({
          lectureId: lecture._id,
          title: lecture.title,
          totalDuration: lecture.duration * 60, // Convert to seconds
          isCompleted: false,
          watchTime: 0,
          lastWatchedPosition: 0,
          quizAttempts: [],
          bestQuizScore: 0,
          notes: [],
          bookmarked: false
        }))
      }))
    };

    const progress = new Progress(progressData);
    await progress.save();

    // Update course enrollment count
    await course.incrementEnrollment();

    // Update user's enrolled courses
    await User.findByIdAndUpdate(req.user.userId, {
      $addToSet: { 'learning.enrolledCourses': courseId }
    });

    res.status(201).json({
      success: true,
      message: 'Successfully enrolled in course',
      data: {
        progress,
        course: {
          _id: course._id,
          title: course.title,
          slug: course.slug,
          thumbnail: course.thumbnail
        }
      }
    });

  } catch (error) {
    console.error('Course enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during course enrollment'
    });
  }
});

// @route   GET /api/courses/:courseId/content/:moduleId/:lectureId
// @desc    Get lecture content
// @access  Private (with course access check)
router.get('/:courseId/content/:moduleId/:lectureId', courseAccessAuth, async (req, res) => {
  try {
    const { courseId, moduleId, lectureId } = req.params;

    const course = req.course; // Set by courseAccessAuth middleware
    const userProgress = req.userProgress;

    // Find the specific lecture
    const module = course.modules.find(m => m._id.toString() === moduleId);
    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found'
      });
    }

    const lecture = module.lectures.find(l => l._id.toString() === lectureId);
    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: 'Lecture not found'
      });
    }

    // Get user's progress for this lecture
    let lectureProgress = null;
    if (userProgress) {
      const moduleProgress = userProgress.modules.find(m => m.moduleId.toString() === moduleId);
      if (moduleProgress) {
        lectureProgress = moduleProgress.lectures.find(l => l.lectureId.toString() === lectureId);
      }
    }

    // Get next and previous lectures
    const allLectures = [];
    course.modules.forEach(mod => {
      mod.lectures.forEach(lec => {
        allLectures.push({
          moduleId: mod._id,
          lectureId: lec._id,
          title: lec.title,
          moduleTitle: mod.title
        });
      });
    });

    const currentIndex = allLectures.findIndex(l => l.lectureId.toString() === lectureId);
    const nextLecture = currentIndex < allLectures.length - 1 ? allLectures[currentIndex + 1] : null;
    const previousLecture = currentIndex > 0 ? allLectures[currentIndex - 1] : null;

    res.json({
      success: true,
      data: {
        lecture,
        module: {
          _id: module._id,
          title: module.title,
          description: module.description
        },
        progress: lectureProgress,
        navigation: {
          next: nextLecture,
          previous: previousLecture,
          currentIndex: currentIndex + 1,
          totalLectures: allLectures.length
        }
      }
    });

  } catch (error) {
    console.error('Get lecture content error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching lecture content'
    });
  }
});

// @route   POST /api/courses/:courseId/reviews
// @desc    Add course review
// @access  Private
router.post('/:courseId/reviews', auth, authRateLimit(), validateReview, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { courseId } = req.params;
    const { rating, comment } = req.body;

    // Find course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user is enrolled
    const userProgress = await Progress.findOne({
      userId: req.user.userId,
      courseId
    });

    if (!userProgress) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in the course to leave a review'
      });
    }

    // Get user details
    const user = await User.findById(req.user.userId);

    // Add review to course
    await course.addReview(
      req.user.userId,
      `${user.firstName} ${user.lastName}`,
      user.profile.avatar,
      rating,
      comment,
      ['paid', 'gifted'].includes(userProgress.enrollmentType)
    );

    // Update user progress with course rating
    await userProgress.rateCourse(rating, comment);

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: {
        averageRating: course.averageRating,
        totalRatings: course.totalRatings
      }
    });

  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding review'
    });
  }
});

// @route   GET /api/courses/:courseId/reviews
// @desc    Get course reviews
// @access  Public
router.get('/:courseId/reviews', async (req, res) => {
  try {
    const { courseId } = req.params;
    const { page = 1, limit = 10, sort = 'newest' } = req.query;

    // Find course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Sort reviews
    let sortedReviews = [...course.reviews];
    switch (sort) {
      case 'newest':
        sortedReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'oldest':
        sortedReviews.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'highest':
        sortedReviews.sort((a, b) => b.rating - a.rating);
        break;
      case 'lowest':
        sortedReviews.sort((a, b) => a.rating - b.rating);
        break;
      case 'helpful':
        sortedReviews.sort((a, b) => b.helpfulVotes - a.helpfulVotes);
        break;
    }

    // Paginate
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginatedReviews = sortedReviews.slice(skip, skip + limitNum);

    // Calculate rating distribution
    const ratingDistribution = {
      5: course.reviews.filter(r => r.rating === 5).length,
      4: course.reviews.filter(r => r.rating === 4).length,
      3: course.reviews.filter(r => r.rating === 3).length,
      2: course.reviews.filter(r => r.rating === 2).length,
      1: course.reviews.filter(r => r.rating === 1).length
    };

    res.json({
      success: true,
      data: {
        reviews: paginatedReviews,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(course.reviews.length / limitNum),
          totalReviews: course.reviews.length,
          hasNextPage: skip + limitNum < course.reviews.length,
          hasPrevPage: pageNum > 1
        },
        summary: {
          averageRating: course.averageRating,
          totalRatings: course.totalRatings,
          ratingDistribution
        }
      }
    });

  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching reviews'
    });
  }
});

module.exports = router;