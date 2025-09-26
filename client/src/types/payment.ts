export interface Payment {
  _id: string
  user: string
  type: 'course' | 'subscription'
  amount: number
  currency: string
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  paymentMethod: 'card' | 'paypal' | 'bank_transfer'
  stripePaymentIntentId?: string
  course?: {
    _id: string
    title: string
    thumbnail: string
  }
  subscription?: {
    type: 'premium' | 'enterprise'
    period: 'monthly' | 'yearly'
  }
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface Subscription {
  _id: string
  user: string
  type: 'premium' | 'enterprise'
  status: 'active' | 'canceled' | 'past_due' | 'unpaid'
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
  stripeSubscriptionId: string
  stripeCustomerId: string
  plan: {
    id: string
    name: string
    price: number
    currency: string
    interval: 'month' | 'year'
    features: string[]
  }
  paymentHistory: Payment[]
  createdAt: string
  updatedAt: string
}

export interface PaymentIntent {
  clientSecret: string
  amount: number
  currency: string
  metadata: {
    type: 'course' | 'subscription'
    courseId?: string
    subscriptionType?: string
  }
}

export interface PricingPlan {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  currency: string
  interval: 'month' | 'year'
  features: string[]
  limitations?: string[]
  isPopular?: boolean
  isEnterprise?: boolean
  stripePriceId: string
}

export interface PaymentMethod {
  id: string
  type: 'card' | 'paypal'
  card?: {
    brand: string
    last4: string
    expMonth: number
    expYear: number
  }
  isDefault: boolean
  createdAt: string
}

export interface Invoice {
  _id: string
  user: string
  subscription: string
  amount: number
  currency: string
  status: 'draft' | 'open' | 'paid' | 'void'
  dueDate: string
  paidAt?: string
  stripeInvoiceId: string
  downloadUrl: string
  items: Array<{
    description: string
    amount: number
    quantity: number
  }>
  createdAt: string
}