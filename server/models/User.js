const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false
  },
  
  // Profile Information
  avatar: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    default: ''
  },
  location: {
    type: String,
    maxlength: [100, 'Location cannot exceed 100 characters'],
    default: ''
  },
  website: {
    type: String,
    maxlength: [200, 'Website URL cannot exceed 200 characters'],
    default: ''
  },
  
  // Learning Profile
  experienceLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'beginner'
  },
  interests: [{
    type: String,
    enum: [
      'machine-learning',
      'deep-learning',
      'computer-vision',
      'natural-language-processing',
      'robotics',
      'data-science',
      'ai-ethics',
      'reinforcement-learning'
    ]
  }],
  learningGoals: [{
    type: String,
    maxlength: [200, 'Learning goal cannot exceed 200 characters']
  }],
  
  // Subscription & Access
  subscriptionType: {
    type: String,
    enum: ['free', 'premium', 'pro', 'enterprise'],
    default: 'free'
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'inactive', 'cancelled', 'expired'],
    default: 'active'
  },
  subscriptionStartDate: {
    type: Date,
    default: Date.now
  },
  subscriptionEndDate: {
    type: Date,
    default: null
  },
  stripeCustomerId: {
    type: String,
    default: null
  },
  
  // Progress & Statistics
  totalPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  currentStreak: {
    type: Number,
    default: 0,
    min: 0
  },
  longestStreak: {
    type: Number,
    default: 0,
    min: 0
  },
  lastActiveDate: {
    type: Date,
    default: Date.now
  },
  totalLearningTime: {
    type: Number, // in minutes
    default: 0,
    min: 0
  },
  
  // Course Progress
  enrolledCourses: [{
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    enrollmentDate: {
      type: Date,
      default: Date.now
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    completedLectures: [{
      lectureId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      completedAt: {
        type: Date,
        default: Date.now
      },
      timeSpent: {
        type: Number, // in minutes
        default: 0
      }
    }],
    lastAccessedAt: {
      type: Date,
      default: Date.now
    },
    certificateEarned: {
      type: Boolean,
      default: false
    },
    certificateIssuedAt: {
      type: Date,
      default: null
    }
  }],
  
  // Achievements & Badges
  achievements: [{
    achievementId: {
      type: String,
      required: true
    },
    earnedAt: {
      type: Date,
      default: Date.now
    },
    progress: {
      type: Number,
      default: 100,
      min: 0,
      max: 100
    }
  }],
  
  // Account Settings
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    default: null
  },
  passwordResetToken: {
    type: String,
    default: null
  },
  passwordResetExpires: {
    type: Date,
    default: null
  },
  
  // Preferences
  preferences: {
    emailNotifications: {
      type: Boolean,
      default: true
    },
    pushNotifications: {
      type: Boolean,
      default: true
    },
    marketingEmails: {
      type: Boolean,
      default: false
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'dark'
    },
    language: {
      type: String,
      default: 'en'
    }
  },
  
  // Social Features
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  isBanned: {
    type: Boolean,
    default: false
  },
  banReason: {
    type: String,
    default: null
  },
  role: {
    type: String,
    enum: ['student', 'instructor', 'admin', 'moderator'],
    default: 'student'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ subscriptionType: 1, subscriptionStatus: 1 });
userSchema.index({ 'enrolledCourses.courseId': 1 });
userSchema.index({ totalPoints: -1 });
userSchema.index({ createdAt: -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for subscription active status
userSchema.virtual('isSubscriptionActive').get(function() {
  if (this.subscriptionType === 'free') return true;
  return this.subscriptionStatus === 'active' && 
         (!this.subscriptionEndDate || this.subscriptionEndDate > new Date());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to update learning streak
userSchema.methods.updateStreak = function() {
  const today = new Date();
  const lastActive = new Date(this.lastActiveDate);
  
  // Check if last active was yesterday
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (lastActive.toDateString() === yesterday.toDateString()) {
    // Continue streak
    this.currentStreak += 1;
    if (this.currentStreak > this.longestStreak) {
      this.longestStreak = this.currentStreak;
    }
  } else if (lastActive.toDateString() !== today.toDateString()) {
    // Reset streak if more than one day gap
    this.currentStreak = 1;
  }
  
  this.lastActiveDate = today;
};

// Method to add points
userSchema.methods.addPoints = function(points) {
  this.totalPoints += points;
  return this.totalPoints;
};

// Method to enroll in course
userSchema.methods.enrollInCourse = function(courseId) {
  const existingEnrollment = this.enrolledCourses.find(
    enrollment => enrollment.courseId.toString() === courseId.toString()
  );
  
  if (!existingEnrollment) {
    this.enrolledCourses.push({
      courseId: courseId,
      enrollmentDate: new Date(),
      progress: 0,
      completedLectures: [],
      lastAccessedAt: new Date()
    });
  }
  
  return this.save();
};

// Method to complete lecture
userSchema.methods.completeLecture = function(courseId, lectureId, timeSpent = 0) {
  const enrollment = this.enrolledCourses.find(
    enrollment => enrollment.courseId.toString() === courseId.toString()
  );
  
  if (enrollment) {
    const existingLecture = enrollment.completedLectures.find(
      lecture => lecture.lectureId.toString() === lectureId.toString()
    );
    
    if (!existingLecture) {
      enrollment.completedLectures.push({
        lectureId: lectureId,
        completedAt: new Date(),
        timeSpent: timeSpent
      });
      
      this.totalLearningTime += timeSpent;
      enrollment.lastAccessedAt = new Date();
    }
  }
  
  return this.save();
};

// Static method to find users by subscription type
userSchema.statics.findBySubscriptionType = function(subscriptionType) {
  return this.find({ subscriptionType, isActive: true });
};

// Static method to get top learners
userSchema.statics.getTopLearners = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ totalPoints: -1 })
    .limit(limit)
    .select('firstName lastName avatar totalPoints currentStreak');
};

module.exports = mongoose.model('User', userSchema);