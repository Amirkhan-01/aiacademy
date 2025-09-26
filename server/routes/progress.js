const express = require('express');
const { body, validationResult } = require('express-validator');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const User = require('../models/User');
const { auth, courseAccessAuth, authRateLimit } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateProgressUpdate = [
  body('lectureId').isMongoId().withMessage('Invalid lecture ID'),
  body('watchTime').optional().isInt({ min: 0 }).withMessage('Watch time must be a positive integer'),
  body('lastWatchedPosition').optional().isInt({ min: 0 }).withMessage('Last watched position must be a positive integer'),
  body('isCompleted').optional().isBoolean().withMessage('isCompleted must be a boolean')
];

const validateQuizAttempt = [
  body('lectureId').isMongoId().withMessage('Invalid lecture ID'),
  body('answers').isArray().withMessage('Answers must be an array'),
  body('answers.*.questionId').isString().withMessage('Question ID is required'),
  body('answers.*.selectedAnswer').isString().withMessage('Selected answer is required'),
  body('timeSpent').optional().isInt({ min: 0 }).withMessage('Time spent must be a positive integer')
];

const validateNote = [
  body('lectureId').isMongoId().withMessage('Invalid lecture ID'),
  body('content').trim().isLength({ min: 1, max: 2000 }).withMessage('Note content must be 1-2000 characters'),
  body('timestamp').optional().isInt({ min: 0 }).withMessage('Timestamp must be a positive integer')
];

// @route   GET /api/progress/:courseId
// @desc    Get user progress for a specific course
// @access  Private
router.get('/:courseId', courseAccessAuth, async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const progress = req.userProgress; // Set by courseAccessAuth middleware
    const course = req.course;

    if (!progress) {
      return res.status(404).json({
        success: false,
        message: 'Progress not found for this course'
      });
    }

    // Calculate detailed statistics
    const totalLectures = progress.modules.reduce((total, module) => total + module.lectures.length, 0);
    const completedLectures = progress.modules.reduce((total, module) => 
      total + module.lectures.filter(lecture => lecture.isCompleted).length, 0
    );

    const totalDuration = progress.modules.reduce((total, module) => 
      total + module.lectures.reduce((moduleTotal, lecture) => moduleTotal + lecture.totalDuration, 0), 0
    );

    const watchedDuration = progress.modules.reduce((total, module) => 
      total + module.lectures.reduce((moduleTotal, lecture) => moduleTotal + lecture.watchTime, 0), 0
    );

    // Calculate module progress
    const moduleProgress = progress.modules.map(module => {
      const moduleLectures = module.lectures.length;
      const moduleCompleted = module.lectures.filter(l => l.isCompleted).length;
      const moduleWatchTime = module.lectures.reduce((total, l) => total + l.watchTime, 0);
      const moduleTotalTime = module.lectures.reduce((total, l) => total + l.totalDuration, 0);

      return {
        moduleId: module.moduleId,
        title: module.title,
        totalLectures: moduleLectures,
        completedLectures: moduleCompleted,
        progress: moduleLectures > 0 ? Math.round((moduleCompleted / moduleLectures) * 100) : 0,
        watchTime: moduleWatchTime,
        totalDuration: moduleTotalTime,
        isCompleted: moduleCompleted === moduleLectures && moduleLectures > 0
      };
    });

    // Get recent activity
    const recentActivity = progress.modules
      .flatMap(module => 
        module.lectures
          .filter(lecture => lecture.lastAccessedAt)
          .map(lecture => ({
            lectureId: lecture.lectureId,
            title: lecture.title,
            moduleTitle: module.title,
            lastAccessedAt: lecture.lastAccessedAt,
            watchTime: lecture.watchTime,
            isCompleted: lecture.isCompleted
          }))
      )
      .sort((a, b) => new Date(b.lastAccessedAt) - new Date(a.lastAccessedAt))
      .slice(0, 10);

    // Calculate quiz statistics
    const quizStats = {
      totalQuizzes: 0,
      completedQuizzes: 0,
      averageScore: 0,
      bestScore: 0
    };

    let totalQuizScore = 0;
    let quizCount = 0;

    progress.modules.forEach(module => {
      module.lectures.forEach(lecture => {
        if (lecture.quizAttempts.length > 0) {
          quizStats.totalQuizzes++;
          if (lecture.bestQuizScore > 0) {
            quizStats.completedQuizzes++;
            totalQuizScore += lecture.bestQuizScore;
            quizCount++;
            quizStats.bestScore = Math.max(quizStats.bestScore, lecture.bestQuizScore);
          }
        }
      });
    });

    if (quizCount > 0) {
      quizStats.averageScore = Math.round(totalQuizScore / quizCount);
    }

    res.json({
      success: true,
      data: {
        progress: {
          ...progress.toObject(),
          overallProgress: Math.round((completedLectures / totalLectures) * 100),
          watchTimeProgress: totalDuration > 0 ? Math.round((watchedDuration / totalDuration) * 100) : 0
        },
        statistics: {
          totalLectures,
          completedLectures,
          totalDuration: Math.round(totalDuration / 60), // Convert to minutes
          watchedDuration: Math.round(watchedDuration / 60), // Convert to minutes
          estimatedTimeRemaining: Math.round((totalDuration - watchedDuration) / 60),
          completionPercentage: Math.round((completedLectures / totalLectures) * 100),
          averageSessionTime: progress.studySessions.length > 0 
            ? Math.round(progress.studySessions.reduce((total, s) => total + s.duration, 0) / progress.studySessions.length)
            : 0
        },
        moduleProgress,
        recentActivity,
        quizStats,
        course: {
          _id: course._id,
          title: course.title,
          slug: course.slug,
          thumbnail: course.thumbnail,
          totalModules: course.modules.length,
          totalLectures: course.totalLectures,
          totalDuration: course.totalDuration
        }
      }
    });

  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching progress'
    });
  }
});

// @route   PUT /api/progress/:courseId/lecture
// @desc    Update lecture progress
// @access  Private
router.put('/:courseId/lecture', courseAccessAuth, authRateLimit(), validateProgressUpdate, async (req, res) => {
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
    const { lectureId, watchTime, lastWatchedPosition, isCompleted } = req.body;

    const progress = req.userProgress;
    const course = req.course;

    // Find the lecture in progress
    let lectureProgress = null;
    let moduleProgress = null;

    for (const module of progress.modules) {
      const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId);
      if (lecture) {
        lectureProgress = lecture;
        moduleProgress = module;
        break;
      }
    }

    if (!lectureProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lecture not found in progress'
      });
    }

    // Update lecture progress
    const wasCompleted = lectureProgress.isCompleted;
    
    if (watchTime !== undefined) {
      lectureProgress.watchTime = Math.max(lectureProgress.watchTime, watchTime);
    }
    
    if (lastWatchedPosition !== undefined) {
      lectureProgress.lastWatchedPosition = lastWatchedPosition;
    }
    
    if (isCompleted !== undefined) {
      lectureProgress.isCompleted = isCompleted;
    }

    lectureProgress.lastAccessedAt = new Date();

    // If lecture was just completed, award points and update user
    if (isCompleted && !wasCompleted) {
      const user = await User.findById(req.user.userId);
      if (user) {
        await user.addPoints(50); // Award 50 points for completing a lecture
        await user.updateStreak();
      }
    }

    // Update overall progress
    await progress.updateProgress();

    // Add study session
    const sessionDuration = watchTime ? Math.max(0, watchTime - (lectureProgress.previousWatchTime || 0)) : 0;
    if (sessionDuration > 0) {
      progress.studySessions.push({
        date: new Date(),
        duration: Math.round(sessionDuration / 60), // Convert to minutes
        lecturesStudied: [lectureId],
        totalWatchTime: sessionDuration
      });
      
      lectureProgress.previousWatchTime = watchTime;
    }

    await progress.save();

    // Check if course is completed
    const totalLectures = progress.modules.reduce((total, module) => total + module.lectures.length, 0);
    const completedLectures = progress.modules.reduce((total, module) => 
      total + module.lectures.filter(lecture => lecture.isCompleted).length, 0
    );

    const courseCompleted = completedLectures === totalLectures && !progress.isCompleted;

    if (courseCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
      
      // Award completion points
      const user = await User.findById(req.user.userId);
      if (user) {
        await user.addPoints(500); // Award 500 points for completing a course
        
        // Check for achievements
        const completedCourses = await Progress.countDocuments({
          userId: req.user.userId,
          isCompleted: true
        });

        // Award achievements
        if (completedCourses === 1) {
          user.achievements.push({
            achievementId: 'first-course',
            unlockedAt: new Date()
          });
        } else if (completedCourses === 5) {
          user.achievements.push({
            achievementId: 'courses-5',
            unlockedAt: new Date()
          });
        } else if (completedCourses === 10) {
          user.achievements.push({
            achievementId: 'courses-10',
            unlockedAt: new Date()
          });
        }

        await user.save();
      }

      // Update course completion count
      await Course.findByIdAndUpdate(courseId, {
        $inc: { completionCount: 1 }
      });

      await progress.save();
    }

    res.json({
      success: true,
      message: courseCompleted ? 'Congratulations! Course completed!' : 'Progress updated successfully',
      data: {
        lectureProgress,
        overallProgress: progress.overallProgress,
        isCompleted: progress.isCompleted,
        courseCompleted,
        pointsAwarded: isCompleted && !wasCompleted ? 50 : 0
      }
    });

  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating progress'
    });
  }
});

// @route   POST /api/progress/:courseId/quiz
// @desc    Submit quiz attempt
// @access  Private
router.post('/:courseId/quiz', courseAccessAuth, authRateLimit(), validateQuizAttempt, async (req, res) => {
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
    const { lectureId, answers, timeSpent = 0 } = req.body;

    const progress = req.userProgress;
    const course = req.course;

    // Find the lecture in course and progress
    let courseLecture = null;
    let lectureProgress = null;

    for (const module of course.modules) {
      const lecture = module.lectures.find(l => l._id.toString() === lectureId);
      if (lecture) {
        courseLecture = lecture;
        break;
      }
    }

    if (!courseLecture || !courseLecture.quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found for this lecture'
      });
    }

    // Find lecture progress
    for (const module of progress.modules) {
      const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId);
      if (lecture) {
        lectureProgress = lecture;
        break;
      }
    }

    if (!lectureProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lecture progress not found'
      });
    }

    // Calculate score
    const quiz = courseLecture.quiz;
    let correctAnswers = 0;
    const questionResults = [];

    quiz.questions.forEach((question, index) => {
      const userAnswer = answers.find(a => a.questionId === question._id.toString());
      const isCorrect = userAnswer && userAnswer.selectedAnswer === question.correctAnswer;
      
      if (isCorrect) {
        correctAnswers++;
      }

      questionResults.push({
        questionId: question._id,
        question: question.question,
        userAnswer: userAnswer?.selectedAnswer || null,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation
      });
    });

    const score = Math.round((correctAnswers / quiz.questions.length) * 100);
    const passed = score >= (quiz.passingScore || 70);

    // Create quiz attempt
    const quizAttempt = {
      attemptNumber: lectureProgress.quizAttempts.length + 1,
      score,
      passed,
      answers: answers.map(a => ({
        questionId: a.questionId,
        selectedAnswer: a.selectedAnswer
      })),
      timeSpent,
      completedAt: new Date()
    };

    lectureProgress.quizAttempts.push(quizAttempt);
    lectureProgress.bestQuizScore = Math.max(lectureProgress.bestQuizScore, score);

    // Award points for quiz completion
    let pointsAwarded = 0;
    if (passed) {
      pointsAwarded = 25; // Base points for passing
      if (score === 100) {
        pointsAwarded = 50; // Bonus for perfect score
      }

      const user = await User.findById(req.user.userId);
      if (user) {
        await user.addPoints(pointsAwarded);
        
        // Check for quiz master achievement
        const perfectQuizzes = await Progress.aggregate([
          { $match: { userId: req.user.userId } },
          { $unwind: '$modules' },
          { $unwind: '$modules.lectures' },
          { $match: { 'modules.lectures.bestQuizScore': 100 } },
          { $count: 'perfectQuizzes' }
        ]);

        if (perfectQuizzes[0]?.perfectQuizzes >= 10) {
          const hasAchievement = user.achievements.some(a => a.achievementId === 'perfect-quiz');
          if (!hasAchievement) {
            user.achievements.push({
              achievementId: 'perfect-quiz',
              unlockedAt: new Date()
            });
          }
        }

        await user.save();
      }
    }

    await progress.save();

    res.json({
      success: true,
      message: passed ? 'Quiz passed! Well done!' : 'Quiz completed. You can retake it to improve your score.',
      data: {
        attempt: quizAttempt,
        results: questionResults,
        score,
        passed,
        passingScore: quiz.passingScore || 70,
        bestScore: lectureProgress.bestQuizScore,
        totalAttempts: lectureProgress.quizAttempts.length,
        pointsAwarded,
        canRetake: !passed || score < 100
      }
    });

  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting quiz'
    });
  }
});

// @route   POST /api/progress/:courseId/note
// @desc    Add note to lecture
// @access  Private
router.post('/:courseId/note', courseAccessAuth, authRateLimit(), validateNote, async (req, res) => {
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
    const { lectureId, content, timestamp = 0 } = req.body;

    const progress = req.userProgress;

    // Find lecture progress
    let lectureProgress = null;
    for (const module of progress.modules) {
      const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId);
      if (lecture) {
        lectureProgress = lecture;
        break;
      }
    }

    if (!lectureProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lecture not found in progress'
      });
    }

    // Add note
    const note = {
      content,
      timestamp,
      createdAt: new Date()
    };

    lectureProgress.notes.push(note);
    await progress.save();

    res.status(201).json({
      success: true,
      message: 'Note added successfully',
      data: { note }
    });

  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding note'
    });
  }
});

// @route   DELETE /api/progress/:courseId/note/:noteId
// @desc    Delete note from lecture
// @access  Private
router.delete('/:courseId/note/:noteId', courseAccessAuth, authRateLimit(), async (req, res) => {
  try {
    const { courseId, noteId } = req.params;
    const progress = req.userProgress;

    // Find and remove note
    let noteFound = false;
    for (const module of progress.modules) {
      for (const lecture of module.lectures) {
        const noteIndex = lecture.notes.findIndex(n => n._id.toString() === noteId);
        if (noteIndex !== -1) {
          lecture.notes.splice(noteIndex, 1);
          noteFound = true;
          break;
        }
      }
      if (noteFound) break;
    }

    if (!noteFound) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    await progress.save();

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });

  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting note'
    });
  }
});

// @route   PUT /api/progress/:courseId/bookmark/:lectureId
// @desc    Toggle lecture bookmark
// @access  Private
router.put('/:courseId/bookmark/:lectureId', courseAccessAuth, authRateLimit(), async (req, res) => {
  try {
    const { courseId, lectureId } = req.params;
    const progress = req.userProgress;

    // Find lecture progress
    let lectureProgress = null;
    for (const module of progress.modules) {
      const lecture = module.lectures.find(l => l.lectureId.toString() === lectureId);
      if (lecture) {
        lectureProgress = lecture;
        break;
      }
    }

    if (!lectureProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lecture not found in progress'
      });
    }

    // Toggle bookmark
    lectureProgress.bookmarked = !lectureProgress.bookmarked;
    await progress.save();

    res.json({
      success: true,
      message: lectureProgress.bookmarked ? 'Lecture bookmarked' : 'Bookmark removed',
      data: {
        bookmarked: lectureProgress.bookmarked
      }
    });

  } catch (error) {
    console.error('Toggle bookmark error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while toggling bookmark'
    });
  }
});

// @route   GET /api/progress/:courseId/notes
// @desc    Get all notes for a course
// @access  Private
router.get('/:courseId/notes', courseAccessAuth, async (req, res) => {
  try {
    const progress = req.userProgress;
    const course = req.course;

    // Collect all notes with lecture context
    const allNotes = [];
    
    progress.modules.forEach(module => {
      const courseModule = course.modules.find(m => m._id.toString() === module.moduleId.toString());
      
      module.lectures.forEach(lecture => {
        const courseLecture = courseModule?.lectures.find(l => l._id.toString() === lecture.lectureId.toString());
        
        lecture.notes.forEach(note => {
          allNotes.push({
            ...note.toObject(),
            lectureId: lecture.lectureId,
            lectureTitle: lecture.title || courseLecture?.title,
            moduleTitle: module.title,
            moduleId: module.moduleId
          });
        });
      });
    });

    // Sort by creation date (newest first)
    allNotes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: {
        notes: allNotes,
        totalNotes: allNotes.length
      }
    });

  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching notes'
    });
  }
});

// @route   GET /api/progress/:courseId/bookmarks
// @desc    Get all bookmarked lectures for a course
// @access  Private
router.get('/:courseId/bookmarks', courseAccessAuth, async (req, res) => {
  try {
    const progress = req.userProgress;
    const course = req.course;

    // Collect all bookmarked lectures
    const bookmarkedLectures = [];
    
    progress.modules.forEach(module => {
      const courseModule = course.modules.find(m => m._id.toString() === module.moduleId.toString());
      
      module.lectures.forEach(lecture => {
        if (lecture.bookmarked) {
          const courseLecture = courseModule?.lectures.find(l => l._id.toString() === lecture.lectureId.toString());
          
          bookmarkedLectures.push({
            lectureId: lecture.lectureId,
            title: lecture.title || courseLecture?.title,
            moduleTitle: module.title,
            moduleId: module.moduleId,
            isCompleted: lecture.isCompleted,
            watchTime: lecture.watchTime,
            totalDuration: lecture.totalDuration,
            lastAccessedAt: lecture.lastAccessedAt
          });
        }
      });
    });

    res.json({
      success: true,
      data: {
        bookmarks: bookmarkedLectures,
        totalBookmarks: bookmarkedLectures.length
      }
    });

  } catch (error) {
    console.error('Get bookmarks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookmarks'
    });
  }
});

module.exports = router;