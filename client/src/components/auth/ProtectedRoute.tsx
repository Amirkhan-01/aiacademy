import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import LoadingSpinner from '../layout/LoadingSpinner'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireAuth?: boolean
  requireRole?: 'student' | 'instructor' | 'admin'
  requireSubscription?: boolean
  redirectTo?: string
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = true,
  requireRole,
  requireSubscription = false,
  redirectTo = '/login'
}) => {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  // Show loading spinner while checking authentication
  if (isLoading) {
    return <LoadingSpinner fullScreen text="Checking authentication..." />
  }

  // If authentication is required but user is not logged in
  if (requireAuth && !user) {
    return (
      <Navigate 
        to={redirectTo} 
        state={{ from: location.pathname }} 
        replace 
      />
    )
  }

  // If user is logged in but route doesn't require auth (like login/register pages)
  if (!requireAuth && user) {
    return <Navigate to="/dashboard" replace />
  }

  // Check role requirements
  if (requireRole && user && user.role !== requireRole) {
    return (
      <Navigate 
        to="/unauthorized" 
        state={{ requiredRole: requireRole, userRole: user.role }} 
        replace 
      />
    )
  }

  // Check subscription requirements
  if (requireSubscription && user) {
    const hasActiveSubscription = user.subscription?.status === 'active' && 
      (user.subscription?.type === 'premium' || user.subscription?.type === 'enterprise')
    
    if (!hasActiveSubscription) {
      return (
        <Navigate 
          to="/pricing" 
          state={{ 
            from: location.pathname,
            message: 'This feature requires a premium subscription'
          }} 
          replace 
        />
      )
    }
  }

  return <>{children}</>
}

export default ProtectedRoute