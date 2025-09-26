import React, { Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'

// Layout Components
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import LoadingSpinner from './components/layout/LoadingSpinner'

// Auth Context
import { AuthProvider } from './contexts/AuthContext'

// Lazy load pages for better performance
const HomePage = React.lazy(() => import('./pages/Home'))
const CoursesPage = React.lazy(() => import('./pages/Courses'))
const CourseDetailPage = React.lazy(() => import('./pages/CourseDetail'))
const PlaygroundPage = React.lazy(() => import('./pages/Playground'))
const LoginPage = React.lazy(() => import('./pages/auth/Login'))
const RegisterPage = React.lazy(() => import('./pages/auth/Register'))
const DashboardPage = React.lazy(() => import('./pages/Dashboard'))
const NotFoundPage = React.lazy(() => import('./pages/NotFound'))

// Protected Route Component
import ProtectedRoute from './components/auth/ProtectedRoute'

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <Suspense fallback={
              <div className="flex items-center justify-center min-h-[60vh]">
                <LoadingSpinner size="lg" />
              </div>
            }>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:slug" element={<CourseDetailPage />} />
                <Route path="/playground" element={<PlaygroundPage />} />
                
                {/* Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                
                {/* Protected Routes */}
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                } />
                
                {/* 404 Page */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </AnimatePresence>
        </main>
        
        <Footer />
      </div>
    </AuthProvider>
  )
}

export default App