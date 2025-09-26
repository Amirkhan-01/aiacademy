const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'No token provided, authorization denied'
      });
    }

    // Check if token starts with 'Bearer '
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token format'
      });
    }

    // Extract token
    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided, authorization denied'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Get user from database
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is not valid - user not found'
      });
    }

    // Check if user account is active
    if (user.accountStatus !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Account is suspended or deactivated'
      });
    }

    // Add user to request object
    req.user = {
      userId: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      subscription: user.subscription
    };

    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Middleware to check if user is admin
const adminAuth = async (req, res, next) => {
  try {
    // First run the regular auth middleware
    await new Promise((resolve, reject) => {
      auth(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    next();

  } catch (error) {
    console.error('Admin auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in admin authentication'
    });
  }
};

// Middleware to check if user is instructor or admin
const instructorAuth = async (req, res, next) => {
  try {
    // First run the regular auth middleware
    await new Promise((resolve, reject) => {
      auth(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Check if user is instructor or admin
    if (!['instructor', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Instructor or admin privileges required.'
      });
    }

    next();

  } catch (error) {
    console.error('Instructor auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in instructor authentication'
    });
  }
};

// Middleware to check subscription access
const subscriptionAuth = (requiredTier = 'free') => {
  return async (req, res, next) => {
    try {
      // First run the regular auth middleware
      await new Promise((resolve, reject) => {
        auth(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const userSubscription = req.user.subscription;
      
      // Define subscription hierarchy
      const subscriptionHierarchy = {
        'free': 0,
        'basic': 1,
        'premium': 2,
        'enterprise': 3
      };

      const userTier = subscriptionHierarchy[userSubscription.type] || 0;
      const requiredTierLevel = subscriptionHierarchy[requiredTier] || 0;

      // Check if user has required subscription level
      if (userTier < requiredTierLevel) {
        return res.status(403).json({
          success: false,
          message: `This content requires a ${requiredTier} subscription or higher.`,
          requiredSubscription: requiredTier,
          currentSubscription: userSubscription.type
        });
      }

      // Check if subscription is active (for paid subscriptions)
      if (userSubscription.type !== 'free') {
        const now = new Date();
        if (userSubscription.expiresAt && userSubscription.expiresAt < now) {
          return res.status(403).json({
            success: false,
            message: 'Your subscription has expired. Please renew to access this content.',
            subscriptionExpired: true
          });
        }

        if (userSubscription.status !== 'active') {
          return res.status(403).json({
            success: false,
            message: 'Your subscription is not active. Please check your payment status.',
            subscriptionStatus: userSubscription.status
          });
        }
      }

      next();

    } catch (error) {
      console.error('Subscription auth middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error in subscription authentication'
      });
    }
  };
};

// Middleware to check course access (free vs paid)
const courseAccessAuth = async (req, res, next) => {
  try {
    // First run the regular auth middleware
    await new Promise((resolve, reject) => {
      auth(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const courseId = req.params.courseId || req.body.courseId;
    
    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'Course ID is required'
      });
    }

    // Get course information
    const Course = require('../models/Course');
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // If course is free, allow access
    if (course.pricing.type === 'free') {
      req.course = course;
      return next();
    }

    // For paid courses, check if user has purchased or has valid subscription
    const Progress = require('../models/Progress');
    const userProgress = await Progress.findOne({
      userId: req.user.userId,
      courseId: courseId
    });

    // Check if user has purchased the course
    if (userProgress && ['paid', 'gifted'].includes(userProgress.enrollmentType)) {
      req.course = course;
      req.userProgress = userProgress;
      return next();
    }

    // Check subscription access for premium courses
    if (course.pricing.type === 'premium') {
      const userSubscription = req.user.subscription;
      
      if (['premium', 'enterprise'].includes(userSubscription.type) && 
          userSubscription.status === 'active') {
        req.course = course;
        return next();
      }
    }

    // Access denied
    return res.status(403).json({
      success: false,
      message: 'You do not have access to this course. Please purchase the course or upgrade your subscription.',
      courseType: course.pricing.type,
      coursePrice: course.formattedPrice,
      requiresPurchase: true
    });

  } catch (error) {
    console.error('Course access auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in course access authentication'
    });
  }
};

// Optional auth middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without user info
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      req.user = null;
      return next();
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Get user from database
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || user.accountStatus !== 'active') {
      req.user = null;
      return next();
    }

    // Add user to request object
    req.user = {
      userId: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      subscription: user.subscription
    };

    next();

  } catch (error) {
    // If token is invalid, continue without user info
    req.user = null;
    next();
  }
};

// Rate limiting middleware for authenticated users
const authRateLimit = (windowMs = 15 * 60 * 1000, max = 100) => {
  const rateLimit = require('express-rate-limit');
  
  return rateLimit({
    windowMs,
    max,
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise use IP
      return req.user ? req.user.userId.toString() : req.ip;
    },
    message: {
      success: false,
      message: 'Too many requests, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

module.exports = {
  auth,
  adminAuth,
  instructorAuth,
  subscriptionAuth,
  courseAccessAuth,
  optionalAuth,
  authRateLimit
};