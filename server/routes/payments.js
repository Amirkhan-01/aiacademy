const express = require('express');
const { body, validationResult } = require('express-validator');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Progress = require('../models/Progress');
const { auth, authRateLimit } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validatePaymentIntent = [
  body('courseId').isMongoId().withMessage('Invalid course ID'),
  body('couponCode').optional().isString().withMessage('Invalid coupon code')
];

const validateSubscription = [
  body('priceId').isString().withMessage('Price ID is required'),
  body('couponCode').optional().isString().withMessage('Invalid coupon code')
];

// @route   POST /api/payments/create-payment-intent
// @desc    Create payment intent for course purchase
// @access  Private
router.post('/create-payment-intent', auth, authRateLimit(), validatePaymentIntent, async (req, res) => {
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

    const { courseId, couponCode } = req.body;

    // Find course
    const course = await Course.findById(courseId);
    if (!course || course.status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not available'
      });
    }

    // Check if course is free
    if (course.pricing.type === 'free') {
      return res.status(400).json({
        success: false,
        message: 'This course is free and does not require payment'
      });
    }

    // Check if user is already enrolled
    const existingProgress = await Progress.findOne({
      userId: req.user.userId,
      courseId
    });

    if (existingProgress) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course'
      });
    }

    // Get user details
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Calculate amount (in cents)
    let amount = Math.round(course.pricing.price * 100);
    let discountAmount = 0;
    let coupon = null;

    // Apply coupon if provided
    if (couponCode) {
      try {
        coupon = await stripe.coupons.retrieve(couponCode);
        if (coupon.valid) {
          if (coupon.percent_off) {
            discountAmount = Math.round((amount * coupon.percent_off) / 100);
          } else if (coupon.amount_off) {
            discountAmount = coupon.amount_off;
          }
          amount = Math.max(amount - discountAmount, 0);
        }
      } catch (error) {
        console.log('Invalid coupon code:', couponCode);
        // Continue without coupon
      }
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: course.pricing.currency.toLowerCase(),
      customer: user.stripeCustomerId || undefined,
      metadata: {
        courseId: course._id.toString(),
        userId: user._id.toString(),
        courseTitle: course.title,
        originalAmount: course.pricing.price * 100,
        discountAmount,
        couponCode: couponCode || ''
      },
      description: `Purchase of course: ${course.title}`,
      receipt_email: user.email,
      automatic_payment_methods: {
        enabled: true
      }
    });

    // Create payment record
    const payment = new Payment({
      userId: req.user.userId,
      courseId,
      stripePaymentIntentId: paymentIntent.id,
      amount: amount / 100,
      originalAmount: course.pricing.price,
      discountAmount: discountAmount / 100,
      currency: course.pricing.currency,
      status: 'pending',
      paymentMethod: 'stripe',
      couponCode,
      metadata: {
        courseTitle: course.title,
        userEmail: user.email
      }
    });

    await payment.save();

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: amount / 100,
        currency: course.pricing.currency,
        course: {
          _id: course._id,
          title: course.title,
          thumbnail: course.thumbnail,
          price: course.formattedPrice
        },
        discount: discountAmount > 0 ? {
          amount: discountAmount / 100,
          couponCode,
          type: coupon?.percent_off ? 'percentage' : 'fixed',
          value: coupon?.percent_off || coupon?.amount_off
        } : null
      }
    });

  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating payment intent'
    });
  }
});

// @route   POST /api/payments/create-subscription
// @desc    Create subscription for premium access
// @access  Private
router.post('/create-subscription', auth, authRateLimit(), validateSubscription, async (req, res) => {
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

    const { priceId, couponCode } = req.body;

    // Get user
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user already has an active subscription
    if (user.subscription?.status === 'active') {
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription'
      });
    }

    let customerId = user.stripeCustomerId;

    // Create Stripe customer if doesn't exist
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: {
          userId: user._id.toString()
        }
      });
      
      customerId = customer.id;
      user.stripeCustomerId = customerId;
      await user.save();
    }

    // Create subscription
    const subscriptionData = {
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
      metadata: {
        userId: user._id.toString()
      }
    };

    // Apply coupon if provided
    if (couponCode) {
      try {
        const coupon = await stripe.coupons.retrieve(couponCode);
        if (coupon.valid) {
          subscriptionData.coupon = couponCode;
        }
      } catch (error) {
        console.log('Invalid coupon code:', couponCode);
        // Continue without coupon
      }
    }

    const subscription = await stripe.subscriptions.create(subscriptionData);

    // Get price details
    const price = await stripe.prices.retrieve(priceId);
    const product = await stripe.products.retrieve(price.product);

    res.json({
      success: true,
      data: {
        subscriptionId: subscription.id,
        clientSecret: subscription.latest_invoice.payment_intent.client_secret,
        subscription: {
          id: subscription.id,
          status: subscription.status,
          current_period_start: subscription.current_period_start,
          current_period_end: subscription.current_period_end
        },
        plan: {
          name: product.name,
          price: price.unit_amount / 100,
          currency: price.currency,
          interval: price.recurring.interval
        }
      }
    });

  } catch (error) {
    console.error('Create subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating subscription'
    });
  }
});

// @route   POST /api/payments/webhook
// @desc    Handle Stripe webhooks
// @access  Public (but verified)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object);
        break;
      
      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object);
        break;
      
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object);
        break;
      
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;
      
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
      
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });

  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

// Webhook handlers
async function handlePaymentIntentSucceeded(paymentIntent) {
  try {
    // Find payment record
    const payment = await Payment.findOne({
      stripePaymentIntentId: paymentIntent.id
    });

    if (!payment) {
      console.error('Payment record not found for payment intent:', paymentIntent.id);
      return;
    }

    // Update payment status
    payment.status = 'completed';
    payment.paidAt = new Date();
    payment.stripeChargeId = paymentIntent.charges.data[0]?.id;
    await payment.save();

    // Create course enrollment
    const course = await Course.findById(payment.courseId);
    if (course) {
      // Check if progress already exists
      const existingProgress = await Progress.findOne({
        userId: payment.userId,
        courseId: payment.courseId
      });

      if (!existingProgress) {
        // Create progress record
        const progressData = {
          userId: payment.userId,
          courseId: payment.courseId,
          enrollmentType: 'paid',
          paymentId: payment._id,
          modules: course.modules.map(module => ({
            moduleId: module._id,
            title: module.title,
            lectures: module.lectures.map(lecture => ({
              lectureId: lecture._id,
              title: lecture.title,
              totalDuration: lecture.duration * 60,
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
        await User.findByIdAndUpdate(payment.userId, {
          $addToSet: { 'learning.enrolledCourses': payment.courseId }
        });
      }
    }

    console.log('Payment succeeded and enrollment created:', paymentIntent.id);

  } catch (error) {
    console.error('Error handling payment intent succeeded:', error);
  }
}

async function handlePaymentIntentFailed(paymentIntent) {
  try {
    // Update payment status
    await Payment.findOneAndUpdate(
      { stripePaymentIntentId: paymentIntent.id },
      { 
        status: 'failed',
        failureReason: paymentIntent.last_payment_error?.message || 'Payment failed'
      }
    );

    console.log('Payment failed:', paymentIntent.id);

  } catch (error) {
    console.error('Error handling payment intent failed:', error);
  }
}

async function handleInvoicePaymentSucceeded(invoice) {
  try {
    if (invoice.subscription) {
      // Update user subscription status
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
      const customer = await stripe.customers.retrieve(subscription.customer);
      
      const user = await User.findOne({ stripeCustomerId: customer.id });
      if (user) {
        // Get subscription plan details
        const price = await stripe.prices.retrieve(subscription.items.data[0].price.id);
        const product = await stripe.products.retrieve(price.product);
        
        let subscriptionType = 'premium';
        if (product.name.toLowerCase().includes('enterprise')) {
          subscriptionType = 'enterprise';
        }

        user.subscription = {
          type: subscriptionType,
          status: 'active',
          stripeSubscriptionId: subscription.id,
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          cancelAtPeriodEnd: subscription.cancel_at_period_end
        };

        await user.save();
        console.log('Subscription activated for user:', user.email);
      }
    }

  } catch (error) {
    console.error('Error handling invoice payment succeeded:', error);
  }
}

async function handleInvoicePaymentFailed(invoice) {
  try {
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
      const customer = await stripe.customers.retrieve(subscription.customer);
      
      const user = await User.findOne({ stripeCustomerId: customer.id });
      if (user && user.subscription) {
        user.subscription.status = 'past_due';
        await user.save();
        console.log('Subscription payment failed for user:', user.email);
      }
    }

  } catch (error) {
    console.error('Error handling invoice payment failed:', error);
  }
}

async function handleSubscriptionUpdated(subscription) {
  try {
    const customer = await stripe.customers.retrieve(subscription.customer);
    const user = await User.findOne({ stripeCustomerId: customer.id });
    
    if (user) {
      // Get subscription plan details
      const price = await stripe.prices.retrieve(subscription.items.data[0].price.id);
      const product = await stripe.products.retrieve(price.product);
      
      let subscriptionType = 'premium';
      if (product.name.toLowerCase().includes('enterprise')) {
        subscriptionType = 'enterprise';
      }

      user.subscription = {
        type: subscriptionType,
        status: subscription.status,
        stripeSubscriptionId: subscription.id,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end
      };

      await user.save();
      console.log('Subscription updated for user:', user.email);
    }

  } catch (error) {
    console.error('Error handling subscription updated:', error);
  }
}

async function handleSubscriptionDeleted(subscription) {
  try {
    const customer = await stripe.customers.retrieve(subscription.customer);
    const user = await User.findOne({ stripeCustomerId: customer.id });
    
    if (user) {
      user.subscription = {
        type: 'free',
        status: 'canceled',
        stripeSubscriptionId: null,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false
      };

      await user.save();
      console.log('Subscription canceled for user:', user.email);
    }

  } catch (error) {
    console.error('Error handling subscription deleted:', error);
  }
}

// @route   GET /api/payments/history
// @desc    Get user payment history
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const payments = await Payment.find({ userId: req.user.userId })
      .populate('courseId', 'title slug thumbnail')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const totalPayments = await Payment.countDocuments({ userId: req.user.userId });

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(totalPayments / limitNum),
          totalPayments,
          hasNextPage: skip + limitNum < totalPayments,
          hasPrevPage: pageNum > 1
        }
      }
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payment history'
    });
  }
});

// @route   POST /api/payments/cancel-subscription
// @desc    Cancel user subscription
// @access  Private
router.post('/cancel-subscription', auth, authRateLimit(), async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || !user.subscription?.stripeSubscriptionId) {
      return res.status(404).json({
        success: false,
        message: 'No active subscription found'
      });
    }

    // Cancel subscription at period end
    const subscription = await stripe.subscriptions.update(
      user.subscription.stripeSubscriptionId,
      { cancel_at_period_end: true }
    );

    // Update user record
    user.subscription.cancelAtPeriodEnd = true;
    await user.save();

    res.json({
      success: true,
      message: 'Subscription will be canceled at the end of the current period',
      data: {
        cancelAt: new Date(subscription.current_period_end * 1000)
      }
    });

  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while canceling subscription'
    });
  }
});

module.exports = router;