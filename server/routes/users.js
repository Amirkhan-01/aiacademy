const express = require('express');
const { body, query, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const { auth, authRateLimit } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateProfileUpdate = [
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters'),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters'),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('location').optional().trim().isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
  body('website').optional().isURL().withMessage('Invalid website URL'),
  body('linkedin').optional().isURL().withMessage('Invalid LinkedIn URL'),
  body('github').optional().isURL().withMessage('Invalid GitHub URL'),
  body('twitter').optional().isURL().withMessage('Invalid Twitter URL')
];

const validatePasswordChange = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
];

const validatePreferences = [
  body('emailNotifications.courseUpdates').optional().isBoolean(),
  body('emailNotifications.newCourses').optional().isBoolean(),
  body('emailNotifications.achievements').optional().isBoolean(),
  body('emailNotifications.weeklyProgress').optional().isBoolean(),
  body('emailNotifications.marketing').optional().isBoolean(),
  body('learningPreferences.dailyGoal').optional().isInt({ min: 15, max: 480 }).withMessage('Daily goal must be between 15 and 480 minutes'),
  body('learningPreferences.preferredDifficulty').optional().isIn(['beginner', 'intermediate', 'advanced', 'expert']),
  body('learningPreferences.interests').optional().isArray({ max: 10 }),
  body('learningPreferences.timezone').optional().isString()
];

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('-password -refreshTokens')
      .populate('learning.enrolledCourses', 'title slug thumbnail shortDescription level pricing');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get learning statistics
    const progressRecords = await Progress.find({ userId: req.user.userId });
    
    const learningStats = {
      totalCourses: progressRecords.length,
      completedCourses: progressRecords.filter(p => p.isCompleted).length,
      totalWatchTime: progressRecords.reduce((total, p) => total + p.totalWatchTime, 0),
      currentStreak: user.learning.currentStreak,
      longestStreak: user.learning.longestStreak,
      totalPoints: user.learning.totalPoints,
      averageProgress: progressRecords.length > 0 
        ? progressRecords.reduce((total, p) => total + p.overallProgress, 0) / progressRecords.length 
        : 0
    };

    // Get recent activity
    const recentProgress = await Progress.find({ userId: req.user.userId })
      .sort({ lastAccessedAt: -1 })
      .limit(5)
      .populate('courseId', 'title slug thumbnail');

    res.json({
      success: true,
      data: {
        user,
        learningStats,
        recentActivity: recentProgress
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, authRateLimit(), validateProfileUpdate, async (req, res) => {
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
      firstName,
      lastName,
      bio,
      location,
      website,
      linkedin,
      github,
      twitter
    } = req.body;

    // Build update object
    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (bio !== undefined) updateData['profile.bio'] = bio;
    if (location !== undefined) updateData['profile.location'] = location;
    if (website !== undefined) updateData['profile.website'] = website;
    if (linkedin !== undefined) updateData['profile.socialLinks.linkedin'] = linkedin;
    if (github !== undefined) updateData['profile.socialLinks.github'] = github;
    if (twitter !== undefined) updateData['profile.socialLinks.twitter'] = twitter;

    // Update profile completion
    updateData['profile.lastUpdated'] = new Date();

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password -refreshTokens');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
});

// @route   PUT /api/users/password
// @desc    Change user password
// @access  Private
router.put('/password', auth, authRateLimit(), validatePasswordChange, async (req, res) => {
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

    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    user.password = hashedPassword;
    user.security.passwordChangedAt = new Date();
    user.security.passwordChangeCount += 1;
    
    // Invalidate all refresh tokens for security
    user.refreshTokens = [];
    
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while changing password'
    });
  }
});

// @route   PUT /api/users/preferences
// @desc    Update user preferences
// @access  Private
router.put('/preferences', auth, authRateLimit(), validatePreferences, async (req, res) => {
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

    const { emailNotifications, learningPreferences } = req.body;

    // Build update object
    const updateData = {};
    
    if (emailNotifications) {
      Object.keys(emailNotifications).forEach(key => {
        updateData[`preferences.emailNotifications.${key}`] = emailNotifications[key];
      });
    }

    if (learningPreferences) {
      Object.keys(learningPreferences).forEach(key => {
        updateData[`preferences.learningPreferences.${key}`] = learningPreferences[key];
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password -refreshTokens');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Preferences updated successfully',
      data: { 
        preferences: user.preferences 
      }
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating preferences'
    });
  }
});

// @route   GET /api/users/dashboard
// @desc    Get user dashboard data
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -refreshTokens');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's course progress
    const progressRecords = await Progress.find({ userId: req.user.userId })
      .populate('courseId', 'title slug thumbnail shortDescription level pricing category instructor')
      .sort({ lastAccessedAt: -1 });

    // Separate active and completed courses
    const activeCourses = progressRecords.filter(p => !p.isCompleted);
    const completedCourses = progressRecords.filter(p => p.isCompleted);

    // Get learning statistics
    const totalWatchTime = progressRecords.reduce((total, p) => total + p.totalWatchTime, 0);
    const averageProgress = progressRecords.length > 0 
      ? progressRecords.reduce((total, p) => total + p.overallProgress, 0) / progressRecords.length 
      : 0;

    // Get upcoming deadlines (courses with target completion dates)
    const upcomingDeadlines = progressRecords
      .filter(p => p.targetCompletionDate && p.targetCompletionDate > new Date() && !p.isCompleted)
      .sort((a, b) => new Date(a.targetCompletionDate) - new Date(b.targetCompletionDate))
      .slice(0, 5);

    // Get recent achievements
    const recentAchievements = user.achievements
      .sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt))
      .slice(0, 5);

    // Get learning streak info
    const streakInfo = {
      current: user.learning.currentStreak,
      longest: user.learning.longestStreak,
      lastStudyDate: user.learning.lastStudyDate
    };

    // Get skill progress
    const skillProgress = user.learning.skillProgress || [];

    // Get recommended courses based on user's interests and progress
    const userInterests = user.preferences.learningPreferences.interests || [];
    const userLevel = user.preferences.learningPreferences.preferredDifficulty || 'beginner';
    
    const recommendedCourses = await Course.find({
      status: 'published',
      _id: { $nin: progressRecords.map(p => p.courseId) },
      $or: [
        { category: { $in: userInterests } },
        { level: userLevel },
        { isPopular: true }
      ]
    })
      .sort({ averageRating: -1, enrollmentCount: -1 })
      .limit(6)
      .select('title slug thumbnail shortDescription level pricing category averageRating enrollmentCount');

    // Calculate weekly progress
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const weeklyWatchTime = progressRecords.reduce((total, p) => {
      const recentSessions = p.studySessions.filter(s => s.date >= oneWeekAgo);
      return total + recentSessions.reduce((sessionTotal, s) => sessionTotal + s.duration, 0);
    }, 0);

    res.json({
      success: true,
      data: {
        user: {
          name: `${user.firstName} ${user.lastName}`,
          avatar: user.profile.avatar,
          level: user.learning.level,
          totalPoints: user.learning.totalPoints,
          subscription: user.subscription
        },
        statistics: {
          totalCourses: progressRecords.length,
          activeCourses: activeCourses.length,
          completedCourses: completedCourses.length,
          totalWatchTime,
          weeklyWatchTime,
          averageProgress: Math.round(averageProgress),
          currentStreak: user.learning.currentStreak,
          longestStreak: user.learning.longestStreak
        },
        activeCourses: activeCourses.slice(0, 6),
        completedCourses: completedCourses.slice(0, 6),
        upcomingDeadlines,
        recentAchievements,
        streakInfo,
        skillProgress,
        recommendedCourses
      }
    });

  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching dashboard data'
    });
  }
});

// @route   GET /api/users/achievements
// @desc    Get user achievements
// @access  Private
router.get('/achievements', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('achievements learning');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Define all possible achievements
    const allAchievements = [
      {
        id: 'first-course',
        title: 'First Steps',
        description: 'Complete your first course',
        icon: 'trophy',
        category: 'milestone',
        points: 100
      },
      {
        id: 'streak-7',
        title: 'Week Warrior',
        description: 'Study for 7 days in a row',
        icon: 'fire',
        category: 'streak',
        points: 150
      },
      {
        id: 'streak-30',
        title: 'Month Master',
        description: 'Study for 30 days in a row',
        icon: 'calendar',
        category: 'streak',
        points: 500
      },
      {
        id: 'courses-5',
        title: 'Knowledge Seeker',
        description: 'Complete 5 courses',
        icon: 'book',
        category: 'milestone',
        points: 300
      },
      {
        id: 'courses-10',
        title: 'Learning Expert',
        description: 'Complete 10 courses',
        icon: 'graduation-cap',
        category: 'milestone',
        points: 600
      },
      {
        id: 'hours-50',
        title: 'Dedicated Learner',
        description: 'Study for 50 hours total',
        icon: 'clock',
        category: 'time',
        points: 250
      },
      {
        id: 'hours-100',
        title: 'Study Champion',
        description: 'Study for 100 hours total',
        icon: 'star',
        category: 'time',
        points: 500
      },
      {
        id: 'perfect-quiz',
        title: 'Quiz Master',
        description: 'Get 100% on 10 quizzes',
        icon: 'target',
        category: 'performance',
        points: 200
      },
      {
        id: 'early-bird',
        title: 'Early Bird',
        description: 'Study before 8 AM for 5 days',
        icon: 'sunrise',
        category: 'habit',
        points: 150
      },
      {
        id: 'night-owl',
        title: 'Night Owl',
        description: 'Study after 10 PM for 5 days',
        icon: 'moon',
        category: 'habit',
        points: 150
      }
    ];

    // Mark which achievements are unlocked
    const achievementsWithStatus = allAchievements.map(achievement => {
      const userAchievement = user.achievements.find(a => a.achievementId === achievement.id);
      return {
        ...achievement,
        isUnlocked: !!userAchievement,
        unlockedAt: userAchievement?.unlockedAt || null,
        progress: userAchievement?.progress || 0
      };
    });

    // Group by category
    const groupedAchievements = achievementsWithStatus.reduce((groups, achievement) => {
      const category = achievement.category;
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(achievement);
      return groups;
    }, {});

    // Calculate statistics
    const totalAchievements = allAchievements.length;
    const unlockedAchievements = user.achievements.length;
    const totalPointsFromAchievements = user.achievements.reduce((total, a) => {
      const achievement = allAchievements.find(aa => aa.id === a.achievementId);
      return total + (achievement?.points || 0);
    }, 0);

    res.json({
      success: true,
      data: {
        achievements: groupedAchievements,
        statistics: {
          total: totalAchievements,
          unlocked: unlockedAchievements,
          percentage: Math.round((unlockedAchievements / totalAchievements) * 100),
          totalPoints: totalPointsFromAchievements
        },
        recentlyUnlocked: user.achievements
          .sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt))
          .slice(0, 3)
          .map(a => {
            const achievement = allAchievements.find(aa => aa.id === a.achievementId);
            return { ...achievement, unlockedAt: a.unlockedAt };
          })
      }
    });

  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching achievements'
    });
  }
});

// @route   GET /api/users/learning-stats
// @desc    Get detailed learning statistics
// @access  Private
router.get('/learning-stats', auth, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const periodDays = parseInt(period);
    
    const user = await User.findById(req.user.userId).select('learning');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get progress records
    const progressRecords = await Progress.find({ userId: req.user.userId })
      .populate('courseId', 'title category level');

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);

    // Get study sessions within the period
    const studySessions = [];
    progressRecords.forEach(progress => {
      progress.studySessions.forEach(session => {
        if (session.date >= startDate && session.date <= endDate) {
          studySessions.push({
            ...session.toObject(),
            courseTitle: progress.courseId.title,
            courseCategory: progress.courseId.category
          });
        }
      });
    });

    // Group sessions by date
    const dailyStats = {};
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dailyStats[dateStr] = {
        date: dateStr,
        totalTime: 0,
        sessionCount: 0,
        coursesStudied: new Set()
      };
    }

    studySessions.forEach(session => {
      const dateStr = session.date.toISOString().split('T')[0];
      if (dailyStats[dateStr]) {
        dailyStats[dateStr].totalTime += session.duration;
        dailyStats[dateStr].sessionCount += 1;
        dailyStats[dateStr].coursesStudied.add(session.courseTitle);
      }
    });

    // Convert sets to arrays and calculate averages
    const dailyStatsArray = Object.values(dailyStats).map(day => ({
      ...day,
      coursesStudied: day.coursesStudied.size
    }));

    // Calculate category breakdown
    const categoryStats = {};
    studySessions.forEach(session => {
      const category = session.courseCategory;
      if (!categoryStats[category]) {
        categoryStats[category] = {
          category,
          totalTime: 0,
          sessionCount: 0
        };
      }
      categoryStats[category].totalTime += session.duration;
      categoryStats[category].sessionCount += 1;
    });

    // Calculate weekly patterns
    const weeklyPattern = Array(7).fill(0).map((_, index) => ({
      day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][index],
      totalTime: 0,
      sessionCount: 0
    }));

    studySessions.forEach(session => {
      const dayOfWeek = session.date.getDay();
      weeklyPattern[dayOfWeek].totalTime += session.duration;
      weeklyPattern[dayOfWeek].sessionCount += 1;
    });

    // Calculate summary statistics
    const totalStudyTime = studySessions.reduce((total, session) => total + session.duration, 0);
    const averageDailyTime = totalStudyTime / periodDays;
    const studyDays = dailyStatsArray.filter(day => day.totalTime > 0).length;
    const longestSession = Math.max(...studySessions.map(s => s.duration), 0);
    const averageSessionLength = studySessions.length > 0 
      ? totalStudyTime / studySessions.length 
      : 0;

    res.json({
      success: true,
      data: {
        period: {
          days: periodDays,
          startDate,
          endDate
        },
        summary: {
          totalStudyTime: Math.round(totalStudyTime),
          averageDailyTime: Math.round(averageDailyTime),
          studyDays,
          studyDaysPercentage: Math.round((studyDays / periodDays) * 100),
          totalSessions: studySessions.length,
          averageSessionLength: Math.round(averageSessionLength),
          longestSession: Math.round(longestSession),
          currentStreak: user.learning.currentStreak,
          longestStreak: user.learning.longestStreak
        },
        dailyStats: dailyStatsArray,
        categoryBreakdown: Object.values(categoryStats),
        weeklyPattern,
        goals: {
          dailyGoal: user.preferences?.learningPreferences?.dailyGoal || 30,
          weeklyGoal: (user.preferences?.learningPreferences?.dailyGoal || 30) * 7,
          dailyGoalAchieved: averageDailyTime >= (user.preferences?.learningPreferences?.dailyGoal || 30)
        }
      }
    });

  } catch (error) {
    console.error('Get learning stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching learning statistics'
    });
  }
});

// @route   DELETE /api/users/account
// @desc    Delete user account
// @access  Private
router.delete('/account', auth, authRateLimit(), async (req, res) => {
  try {
    const { password } = req.body;

    // Get user with password
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Password is incorrect'
      });
    }

    // Delete user's progress records
    await Progress.deleteMany({ userId: req.user.userId });

    // Delete user account
    await User.findByIdAndDelete(req.user.userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting account'
    });
  }
});

module.exports = router;