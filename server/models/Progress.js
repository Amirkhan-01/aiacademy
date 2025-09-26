const mongoose = require('mongoose');

const lectureProgressSchema = new mongoose.Schema({
  lectureId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  watchTime: {
    type: Number, // in seconds
    default: 0
  },
  totalDuration: {
    type: Number, // in seconds
    required: true
  },
  lastWatchedPosition: {
    type: Number, // in seconds
    default: 0
  },
  quizAttempts: [{
    attemptNumber: {
      type: Number,
      required: true
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    totalQuestions: {
      type: Number,
      required: true
    },
    correctAnswers: {
      type: Number,
      required: true
    },
    timeSpent: {
      type: Number, // in minutes
      required: true
    },
    answers: [{
      questionId: String,
      userAnswer: mongoose.Schema.Types.Mixed,
      isCorrect: Boolean,
      timeSpent: Number // in seconds
    }],
    completedAt: {
      type: Date,
      default: Date.now
    },
    passed: {
      type: Boolean,
      required: true
    }
  }],
  bestQuizScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  notes: [{
    content: {
      type: String,
      required: true,
      maxlength: [1000, 'Note cannot exceed 1000 characters']
    },
    timestamp: {
      type: Number, // video timestamp in seconds
      default: 0
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  bookmarked: {
    type: Boolean,
    default: false
  },
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    comment: {
      type: String,
      maxlength: [500, 'Rating comment cannot exceed 500 characters'],
      default: ''
    },
    ratedAt: {
      type: Date,
      default: null
    }
  }
}, {
  timestamps: true
});

const moduleProgressSchema = new mongoose.Schema({
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  startedAt: {
    type: Date,
    default: null
  },
  lectures: [lectureProgressSchema],
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  }
}, {
  timestamps: true
});

const progressSchema = new mongoose.Schema({
  // User and Course Reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  
  // Enrollment Information
  enrolledAt: {
    type: Date,
    default: Date.now
  },
  enrollmentType: {
    type: String,
    enum: ['free', 'paid', 'trial', 'gifted'],
    required: true
  },
  paymentId: {
    type: String,
    default: null
  },
  
  // Progress Tracking
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Module and Lecture Progress
  modules: [moduleProgressSchema],
  currentLecture: {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    lectureId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    title: {
      type: String,
      default: ''
    }
  },
  
  // Time Tracking
  totalTimeSpent: {
    type: Number, // in minutes
    default: 0
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  studyStreak: {
    current: {
      type: Number,
      default: 0
    },
    longest: {
      type: Number,
      default: 0
    },
    lastStudyDate: {
      type: Date,
      default: null
    }
  },
  
  // Performance Metrics
  averageQuizScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  totalQuizAttempts: {
    type: Number,
    default: 0
  },
  totalQuizzesPassed: {
    type: Number,
    default: 0
  },
  
  // Course Rating
  courseRating: {
    score: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    comment: {
      type: String,
      maxlength: [1000, 'Course rating comment cannot exceed 1000 characters'],
      default: ''
    },
    ratedAt: {
      type: Date,
      default: null
    }
  },
  
  // Certificate
  certificate: {
    isEarned: {
      type: Boolean,
      default: false
    },
    earnedAt: {
      type: Date,
      default: null
    },
    certificateId: {
      type: String,
      default: null
    },
    downloadUrl: {
      type: String,
      default: null
    },
    verificationCode: {
      type: String,
      default: null
    }
  },
  
  // Learning Path
  learningPath: {
    isPartOfPath: {
      type: Boolean,
      default: false
    },
    pathId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    pathPosition: {
      type: Number,
      default: 0
    }
  },
  
  // Preferences
  preferences: {
    playbackSpeed: {
      type: Number,
      default: 1.0,
      min: 0.5,
      max: 2.0
    },
    autoplay: {
      type: Boolean,
      default: true
    },
    subtitles: {
      type: Boolean,
      default: false
    },
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      newLectures: {
        type: Boolean,
        default: true
      },
      reminders: {
        type: Boolean,
        default: true
      },
      achievements: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Analytics
  analytics: {
    sessionCount: {
      type: Number,
      default: 0
    },
    averageSessionDuration: {
      type: Number, // in minutes
      default: 0
    },
    deviceTypes: [{
      type: String,
      enum: ['desktop', 'mobile', 'tablet']
    }],
    completionPrediction: {
      likelihood: {
        type: Number, // percentage
        default: 0
      },
      estimatedCompletionDate: {
        type: Date,
        default: null
      },
      lastCalculated: {
        type: Date,
        default: Date.now
      }
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
progressSchema.index({ userId: 1, courseId: 1 }, { unique: true });
progressSchema.index({ userId: 1, isCompleted: 1 });
progressSchema.index({ courseId: 1, completionPercentage: -1 });
progressSchema.index({ enrolledAt: -1 });
progressSchema.index({ lastAccessedAt: -1 });

// Virtual for progress status
progressSchema.virtual('status').get(function() {
  if (this.isCompleted) return 'completed';
  if (this.completionPercentage > 0) return 'in-progress';
  return 'not-started';
});

// Virtual for estimated completion time
progressSchema.virtual('estimatedTimeToComplete').get(function() {
  if (this.isCompleted) return 0;
  
  const remainingPercentage = 100 - this.completionPercentage;
  const averageTimePerPercent = this.totalTimeSpent / this.completionPercentage || 0;
  
  return Math.round(remainingPercentage * averageTimePerPercent);
});

// Pre-save middleware to calculate completion percentage
progressSchema.pre('save', function(next) {
  if (this.modules.length === 0) {
    this.completionPercentage = 0;
    return next();
  }
  
  let totalLectures = 0;
  let completedLectures = 0;
  
  this.modules.forEach(module => {
    totalLectures += module.lectures.length;
    completedLectures += module.lectures.filter(lecture => lecture.isCompleted).length;
    
    // Calculate module completion percentage
    if (module.lectures.length > 0) {
      const moduleCompletedLectures = module.lectures.filter(lecture => lecture.isCompleted).length;
      module.completionPercentage = Math.round((moduleCompletedLectures / module.lectures.length) * 100);
      module.isCompleted = module.completionPercentage === 100;
      
      if (module.isCompleted && !module.completedAt) {
        module.completedAt = new Date();
      }
    }
  });
  
  // Calculate overall completion percentage
  if (totalLectures > 0) {
    this.completionPercentage = Math.round((completedLectures / totalLectures) * 100);
  }
  
  // Check if course is completed
  if (this.completionPercentage === 100 && !this.isCompleted) {
    this.isCompleted = true;
    this.completedAt = new Date();
  }
  
  // Calculate average quiz score
  let totalQuizScore = 0;
  let quizCount = 0;
  
  this.modules.forEach(module => {
    module.lectures.forEach(lecture => {
      if (lecture.bestQuizScore > 0) {
        totalQuizScore += lecture.bestQuizScore;
        quizCount++;
      }
    });
  });
  
  if (quizCount > 0) {
    this.averageQuizScore = Math.round(totalQuizScore / quizCount);
  }
  
  next();
});

// Method to mark lecture as completed
progressSchema.methods.completeLecture = function(moduleId, lectureId, watchTime = 0) {
  const module = this.modules.find(m => m.moduleId.toString() === moduleId.toString());
  if (!module) return false;
  
  const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId.toString());
  if (!lecture) return false;
  
  if (!lecture.isCompleted) {
    lecture.isCompleted = true;
    lecture.completedAt = new Date();
    lecture.watchTime = Math.max(lecture.watchTime, watchTime);
    
    // Update study streak
    this.updateStudyStreak();
  }
  
  return this.save();
};

// Method to update watch progress
progressSchema.methods.updateWatchProgress = function(moduleId, lectureId, currentTime, totalDuration) {
  const module = this.modules.find(m => m.moduleId.toString() === moduleId.toString());
  if (!module) return false;
  
  const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId.toString());
  if (!lecture) return false;
  
  lecture.lastWatchedPosition = currentTime;
  lecture.watchTime = Math.max(lecture.watchTime, currentTime);
  lecture.totalDuration = totalDuration;
  
  // Auto-complete if watched 90% or more
  const watchPercentage = (currentTime / totalDuration) * 100;
  if (watchPercentage >= 90 && !lecture.isCompleted) {
    lecture.isCompleted = true;
    lecture.completedAt = new Date();
    this.updateStudyStreak();
  }
  
  this.lastAccessedAt = new Date();
  
  return this.save();
};

// Method to add quiz attempt
progressSchema.methods.addQuizAttempt = function(moduleId, lectureId, quizData) {
  const module = this.modules.find(m => m.moduleId.toString() === moduleId.toString());
  if (!module) return false;
  
  const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId.toString());
  if (!lecture) return false;
  
  const attemptNumber = lecture.quizAttempts.length + 1;
  const quizAttempt = {
    attemptNumber,
    score: quizData.score,
    totalQuestions: quizData.totalQuestions,
    correctAnswers: quizData.correctAnswers,
    timeSpent: quizData.timeSpent,
    answers: quizData.answers,
    passed: quizData.score >= (quizData.passingScore || 70),
    completedAt: new Date()
  };
  
  lecture.quizAttempts.push(quizAttempt);
  lecture.bestQuizScore = Math.max(lecture.bestQuizScore, quizData.score);
  
  this.totalQuizAttempts += 1;
  if (quizAttempt.passed) {
    this.totalQuizzesPassed += 1;
  }
  
  return this.save();
};

// Method to add note
progressSchema.methods.addNote = function(moduleId, lectureId, content, timestamp = 0) {
  const module = this.modules.find(m => m.moduleId.toString() === moduleId.toString());
  if (!module) return false;
  
  const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId.toString());
  if (!lecture) return false;
  
  lecture.notes.push({
    content,
    timestamp,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  return this.save();
};

// Method to update study streak
progressSchema.methods.updateStudyStreak = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const lastStudyDate = this.studyStreak.lastStudyDate;
  
  if (!lastStudyDate) {
    // First study session
    this.studyStreak.current = 1;
    this.studyStreak.longest = 1;
    this.studyStreak.lastStudyDate = today;
  } else {
    const lastStudyDateOnly = new Date(lastStudyDate);
    lastStudyDateOnly.setHours(0, 0, 0, 0);
    
    const daysDifference = Math.floor((today - lastStudyDateOnly) / (1000 * 60 * 60 * 24));
    
    if (daysDifference === 0) {
      // Same day, no change to streak
      return;
    } else if (daysDifference === 1) {
      // Consecutive day
      this.studyStreak.current += 1;
      this.studyStreak.longest = Math.max(this.studyStreak.longest, this.studyStreak.current);
      this.studyStreak.lastStudyDate = today;
    } else {
      // Streak broken
      this.studyStreak.current = 1;
      this.studyStreak.lastStudyDate = today;
    }
  }
};

// Method to rate course
progressSchema.methods.rateCourse = function(score, comment = '') {
  this.courseRating = {
    score,
    comment,
    ratedAt: new Date()
  };
  
  return this.save();
};

// Static method to get user's active courses
progressSchema.statics.getActiveCourses = function(userId) {
  return this.find({
    userId,
    isCompleted: false,
    completionPercentage: { $gt: 0 }
  }).populate('courseId').sort({ lastAccessedAt: -1 });
};

// Static method to get user's completed courses
progressSchema.statics.getCompletedCourses = function(userId) {
  return this.find({
    userId,
    isCompleted: true
  }).populate('courseId').sort({ completedAt: -1 });
};

// Static method to get course analytics
progressSchema.statics.getCourseAnalytics = function(courseId) {
  return this.aggregate([
    { $match: { courseId: mongoose.Types.ObjectId(courseId) } },
    {
      $group: {
        _id: null,
        totalEnrollments: { $sum: 1 },
        completedCount: { $sum: { $cond: ['$isCompleted', 1, 0] } },
        averageProgress: { $avg: '$completionPercentage' },
        averageTimeSpent: { $avg: '$totalTimeSpent' },
        averageQuizScore: { $avg: '$averageQuizScore' }
      }
    }
  ]);
};

module.exports = mongoose.model('Progress', progressSchema);