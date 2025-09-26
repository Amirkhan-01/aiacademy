import React, { createContext, useContext, useReducer, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import toast from 'react-hot-toast'
import Cookies from 'js-cookie'

import { authAPI } from '../services/api'
import type { User, LoginCredentials, RegisterData } from '../types/auth'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'CLEAR_ERROR' }

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  clearError: () => void
  refetchUser: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      }
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      }
    case 'AUTH_ERROR':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      }
    case 'AUTH_LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      }
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      }
    default:
      return state
  }
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState)
  const queryClient = useQueryClient()

  // Check if user is authenticated on app load
  const { refetch: refetchUser } = useQuery(
    'user',
    authAPI.getProfile,
    {
      enabled: !!Cookies.get('token'),
      retry: false,
      onSuccess: (user) => {
        dispatch({ type: 'AUTH_SUCCESS', payload: user })
      },
      onError: () => {
        dispatch({ type: 'AUTH_LOGOUT' })
        Cookies.remove('token')
      },
      onSettled: () => {
        if (state.isLoading) {
          dispatch({ type: 'AUTH_START' })
        }
      },
    }
  )

  // Login mutation
  const loginMutation = useMutation(authAPI.login, {
    onSuccess: (data) => {
      Cookies.set('token', data.token, { expires: 7 }) // 7 days
      dispatch({ type: 'AUTH_SUCCESS', payload: data.user })
      queryClient.setQueryData('user', data.user)
      toast.success('Welcome back!')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Login failed'
      dispatch({ type: 'AUTH_ERROR', payload: message })
      toast.error(message)
    },
  })

  // Register mutation
  const registerMutation = useMutation(authAPI.register, {
    onSuccess: (data) => {
      Cookies.set('token', data.token, { expires: 7 }) // 7 days
      dispatch({ type: 'AUTH_SUCCESS', payload: data.user })
      queryClient.setQueryData('user', data.user)
      toast.success('Account created successfully!')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Registration failed'
      dispatch({ type: 'AUTH_ERROR', payload: message })
      toast.error(message)
    },
  })

  const login = async (credentials: LoginCredentials) => {
    dispatch({ type: 'AUTH_START' })
    await loginMutation.mutateAsync(credentials)
  }

  const register = async (data: RegisterData) => {
    dispatch({ type: 'AUTH_START' })
    await registerMutation.mutateAsync(data)
  }

  const logout = () => {
    Cookies.remove('token')
    dispatch({ type: 'AUTH_LOGOUT' })
    queryClient.clear()
    toast.success('Logged out successfully')
  }

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' })
  }

  // Set loading to false after initial check
  useEffect(() => {
    if (!Cookies.get('token')) {
      dispatch({ type: 'AUTH_LOGOUT' })
    }
  }, [])

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    clearError,
    refetchUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}