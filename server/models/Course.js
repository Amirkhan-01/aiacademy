const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Lecture title is required'],
    trim: true,
    maxlength: [200, 'Lecture title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Lecture description is required'],
    maxlength: [1000, 'Lecture description cannot exceed 1000 characters']
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Lecture duration is required'],
    min: [1, 'Lecture duration must be at least 1 minute']
  },
  videoUrl: {
    type: String,
    required: [true, 'Video URL is required']
  },
  videoThumbnail: {
    type: String,
    default: null
  },
  transcript: {
    type: String,
    default: ''
  },
  resources: [{
    title: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['pdf', 'code', 'dataset', 'link', 'notebook'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    size: {
      type: String, // e.g., "2.5 MB"
      default: null
    }
  }],
  codeExamples: [{
    title: {
      type: String,
      required: true
    },
    language: {
      type: String,
      enum: ['python', 'javascript', 'r', 'sql', 'jupyter'],
      required: true
    },
    code: {
      type: String,
      required: true
    },
    explanation: {
      type: String,
      default: ''
    }
  }],
  quiz: {
    questions: [{
      question: {
        type: String,
        required: true
      },
      type: {
        type: String,
        enum: ['multiple-choice', 'true-false', 'code', 'short-answer'],
        required: true
      },
      options: [{
        text: String,
        isCorrect: Boolean
      }],
      correctAnswer: String,
      explanation: String,
      points: {
        type: Number,
        default: 10
      }
    }],
    passingScore: {
      type: Number,
      default: 70
    },
    timeLimit: {
      type: Number, // in minutes
      default: 30
    }
  },
  order: {
    type: Number,
    required: true
  },
  isPreview: {
    type: Boolean,
    default: false
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }]
}, {
  timestamps: true
});

const moduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Module title is required'],
    trim: true,
    maxlength: [200, 'Module title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Module description is required'],
    maxlength: [1000, 'Module description cannot exceed 1000 characters']
  },
  order: {
    type: Number,
    required: true
  },
  lectures: [lectureSchema],
  estimatedDuration: {
    type: Number, // in minutes
    default: 0
  }
}, {
  timestamps: true
});

const courseSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true,
    maxlength: [200, 'Course title cannot exceed 200 characters']
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Course description is required'],
    maxlength: [2000, 'Course description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    required: [true, 'Short description is required'],
    maxlength: [300, 'Short description cannot exceed 300 characters']
  },
  
  // Media
  thumbnail: {
    type: String,
    required: [true, 'Course thumbnail is required']
  },
  previewVideo: {
    type: String,
    default: null
  },
  images: [{
    url: String,
    caption: String,
    alt: String
  }],
  
  // Categorization
  category: {
    type: String,
    required: [true, 'Course category is required'],
    enum: [
      'machine-learning',
      'deep-learning',
      'computer-vision',
      'natural-language-processing',
      'data-science',
      'ai-fundamentals',
      'robotics',
      'ai-ethics',
      'reinforcement-learning',
      'generative-ai'
    ]
  },
  subcategory: {
    type: String,
    default: null
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  
  // Difficulty & Prerequisites
  level: {
    type: String,
    required: [true, 'Course level is required'],
    enum: ['beginner', 'intermediate', 'advanced', 'expert']
  },
  prerequisites: [{
    type: String,
    maxlength: [200, 'Prerequisite cannot exceed 200 characters']
  }],
  requiredSkills: [{
    skill: String,
    level: {
      type: String,
      enum: ['basic', 'intermediate', 'advanced']
    }
  }],
  
  // Pricing & Access
  pricing: {
    type: {
      type: String,
      enum: ['free', 'paid', 'premium', 'enterprise'],
      required: true,
      default: 'free'
    },
    price: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0
    },
    discountValidUntil: {
      type: Date,
      default: null
    }
  },
  
  // Content Structure
  modules: [moduleSchema],
  totalDuration: {
    type: Number, // in minutes
    default: 0
  },
  totalLectures: {
    type: Number,
    default: 0
  },
  
  // Instructor Information
  instructor: {
    id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    title: {
      type: String,
      required: true
    },
    bio: {
      type: String,
      maxlength: [1000, 'Instructor bio cannot exceed 1000 characters']
    },
    avatar: {
      type: String,
      default: null
    },
    credentials: [{
      type: String
    }],
    socialLinks: {
      linkedin: String,
      twitter: String,
      github: String,
      website: String
    }
  },
  
  // Learning Outcomes
  learningOutcomes: [{
    type: String,
    required: true,
    maxlength: [200, 'Learning outcome cannot exceed 200 characters']
  }],
  targetAudience: [{
    type: String,
    maxlength: [200, 'Target audience cannot exceed 200 characters']
  }],
  
  // Course Statistics
  enrollmentCount: {
    type: Number,
    default: 0,
    min: 0
  },
  completionCount: {
    type: Number,
    default: 0,
    min: 0
  },
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalRatings: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Reviews
  reviews: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    userName: {
      type: String,
      required: true
    },
    userAvatar: {
      type: String,
      default: null
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: [1000, 'Review comment cannot exceed 1000 characters']
    },
    isVerifiedPurchase: {
      type: Boolean,
      default: false
    },
    helpfulVotes: {
      type: Number,
      default: 0
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Course Status
  status: {
    type: String,
    enum: ['draft', 'published', 'archived', 'under-review'],
    default: 'draft'
  },
  publishedAt: {
    type: Date,
    default: null
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  
  // SEO & Marketing
  seo: {
    metaTitle: {
      type: String,
      maxlength: [60, 'Meta title cannot exceed 60 characters']
    },
    metaDescription: {
      type: String,
      maxlength: [160, 'Meta description cannot exceed 160 characters']
    },
    keywords: [{
      type: String,
      trim: true,
      lowercase: true
    }],
    ogImage: {
      type: String,
      default: null
    }
  },
  
  // Analytics
  analytics: {
    views: {
      type: Number,
      default: 0
    },
    uniqueViews: {
      type: Number,
      default: 0
    },
    conversionRate: {
      type: Number,
      default: 0
    },
    averageCompletionTime: {
      type: Number, // in days
      default: 0
    }
  },
  
  // Certificates
  certificate: {
    isEnabled: {
      type: Boolean,
      default: true
    },
    template: {
      type: String,
      default: 'default'
    },
    requirements: {
      completionPercentage: {
        type: Number,
        default: 100,
        min: 0,
        max: 100
      },
      minimumQuizScore: {
        type: Number,
        default: 70,
        min: 0,
        max: 100
      }
    }
  },
  
  // Featured & Promotion
  isFeatured: {
    type: Boolean,
    default: false
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  promotionBadge: {
    type: String,
    enum: ['new', 'bestseller', 'trending', 'updated', null],
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
courseSchema.index({ slug: 1 });
courseSchema.index({ category: 1, level: 1 });
courseSchema.index({ 'pricing.type': 1 });
courseSchema.index({ status: 1, publishedAt: -1 });
courseSchema.index({ averageRating: -1, enrollmentCount: -1 });
courseSchema.index({ tags: 1 });
courseSchema.index({ 'instructor.id': 1 });

// Virtual for completion rate
courseSchema.virtual('completionRate').get(function() {
  if (this.enrollmentCount === 0) return 0;
  return Math.round((this.completionCount / this.enrollmentCount) * 100);
});

// Virtual for formatted price
courseSchema.virtual('formattedPrice').get(function() {
  if (this.pricing.type === 'free') return 'Free';
  
  const price = this.pricing.discountPrice || this.pricing.price;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.pricing.currency
  }).format(price);
});

// Virtual for discount percentage
courseSchema.virtual('discountPercentage').get(function() {
  if (!this.pricing.discountPrice || this.pricing.price === 0) return 0;
  return Math.round(((this.pricing.price - this.pricing.discountPrice) / this.pricing.price) * 100);
});

// Pre-save middleware to calculate totals
courseSchema.pre('save', function(next) {
  // Calculate total duration and lectures
  let totalDuration = 0;
  let totalLectures = 0;
  
  this.modules.forEach(module => {
    module.lectures.forEach(lecture => {
      totalDuration += lecture.duration;
      totalLectures += 1;
    });
    module.estimatedDuration = module.lectures.reduce((sum, lecture) => sum + lecture.duration, 0);
  });
  
  this.totalDuration = totalDuration;
  this.totalLectures = totalLectures;
  
  // Update lastUpdated
  this.lastUpdated = new Date();
  
  next();
});

// Method to add review
courseSchema.methods.addReview = function(userId, userName, userAvatar, rating, comment, isVerifiedPurchase = false) {
  // Check if user already reviewed
  const existingReview = this.reviews.find(review => review.userId.toString() === userId.toString());
  
  if (existingReview) {
    // Update existing review
    existingReview.rating = rating;
    existingReview.comment = comment;
    existingReview.createdAt = new Date();
  } else {
    // Add new review
    this.reviews.push({
      userId,
      userName,
      userAvatar,
      rating,
      comment,
      isVerifiedPurchase,
      createdAt: new Date()
    });
  }
  
  // Recalculate average rating
  this.calculateAverageRating();
  
  return this.save();
};

// Method to calculate average rating
courseSchema.methods.calculateAverageRating = function() {
  if (this.reviews.length === 0) {
    this.averageRating = 0;
    this.totalRatings = 0;
    return;
  }
  
  const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
  this.averageRating = Math.round((totalRating / this.reviews.length) * 10) / 10;
  this.totalRatings = this.reviews.length;
};

// Method to increment enrollment
courseSchema.methods.incrementEnrollment = function() {
  this.enrollmentCount += 1;
  return this.save();
};

// Method to increment completion
courseSchema.methods.incrementCompletion = function() {
  this.completionCount += 1;
  return this.save();
};

// Static method to find published courses
courseSchema.statics.findPublished = function() {
  return this.find({ status: 'published' }).sort({ publishedAt: -1 });
};

// Static method to find free courses
courseSchema.statics.findFree = function() {
  return this.find({ 
    status: 'published', 
    'pricing.type': 'free' 
  }).sort({ enrollmentCount: -1 });
};

// Static method to find courses by category
courseSchema.statics.findByCategory = function(category, level = null) {
  const query = { status: 'published', category };
  if (level) query.level = level;
  
  return this.find(query).sort({ averageRating: -1, enrollmentCount: -1 });
};

// Static method to search courses
courseSchema.statics.searchCourses = function(searchTerm, filters = {}) {
  const query = {
    status: 'published',
    $or: [
      { title: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } },
      { tags: { $in: [new RegExp(searchTerm, 'i')] } }
    ]
  };
  
  // Apply filters
  if (filters.category) query.category = filters.category;
  if (filters.level) query.level = filters.level;
  if (filters.pricing) query['pricing.type'] = filters.pricing;
  if (filters.minRating) query.averageRating = { $gte: filters.minRating };
  
  return this.find(query).sort({ averageRating: -1, enrollmentCount: -1 });
};

module.exports = mongoose.model('Course', courseSchema);