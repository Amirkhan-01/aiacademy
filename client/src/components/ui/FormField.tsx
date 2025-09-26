import React, { useState, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  EyeIcon, 
  EyeSlashIcon, 
  ExclamationCircleIcon,
  CheckCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'

interface FormFieldProps {
  label: string
  type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'number' | 'textarea' | 'select'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  error?: string
  success?: string
  hint?: string
  className?: string
  rows?: number
  options?: { value: string; label: string }[]
  validation?: {
    minLength?: number
    maxLength?: number
    pattern?: RegExp
    custom?: (value: string) => string | null
  }
  showPasswordToggle?: boolean
  icon?: React.ReactNode
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  error,
  success,
  hint,
  className = '',
  rows = 3,
  options = [],
  validation,
  showPasswordToggle = true,
  icon
}) => {
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const id = useId()

  const validateField = (val: string) => {
    if (!validation) return null

    if (validation.minLength && val.length < validation.minLength) {
      return `Minimum ${validation.minLength} characters required`
    }

    if (validation.maxLength && val.length > validation.maxLength) {
      return `Maximum ${validation.maxLength} characters allowed`
    }

    if (validation.pattern && !validation.pattern.test(val)) {
      return 'Invalid format'
    }

    if (validation.custom) {
      return validation.custom(val)
    }

    return null
  }

  const handleChange = (val: string) => {
    onChange(val)
    if (validation) {
      const validationError = validateField(val)
      setLocalError(validationError)
    }
  }

  const handleBlur = () => {
    if (validation && value) {
      const validationError = validateField(value)
      setLocalError(validationError)
    }
  }

  const displayError = error || localError
  const hasError = Boolean(displayError)
  const hasSuccess = Boolean(success && !hasError)

  const inputClasses = `
    w-full px-4 py-3 border rounded-lg transition-all duration-200 
    ${icon ? 'pl-12' : ''}
    ${type === 'password' && showPasswordToggle ? 'pr-12' : ''}
    ${hasError 
      ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
      : hasSuccess 
        ? 'border-green-300 focus:border-green-500 focus:ring-green-500'
        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
    }
    ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}
    focus:outline-none focus:ring-2 focus:ring-opacity-50
    placeholder-gray-400
  `.trim()

  const renderInput = () => {
    const commonProps = {
      id,
      value,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => 
        handleChange(e.target.value),
      onFocus: () => {},
      onBlur: handleBlur,
      placeholder,
      required,
      disabled,
      className: inputClasses
    }

    switch (type) {
      case 'textarea':
        return (
          <textarea
            {...commonProps}
            rows={rows}
          />
        )
      
      case 'select':
        return (
          <select {...commonProps}>
            <option value="">{placeholder || 'Select an option'}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )
      
      default:
        return (
          <input
            {...commonProps}
            type={type === 'password' && showPassword ? 'text' : type}
          />
        )
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label */}
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {/* Input Container */}
      <div className="relative">
        {/* Icon */}
        {icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}

        {/* Input Field */}
        {renderInput()}

        {/* Password Toggle */}
        {type === 'password' && showPasswordToggle && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showPassword ? (
              <EyeSlashIcon className="w-5 h-5" />
            ) : (
              <EyeIcon className="w-5 h-5" />
            )}
          </button>
        )}

        {/* Status Icon */}
        {(hasError || hasSuccess) && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            {hasError ? (
              <ExclamationCircleIcon className="w-5 h-5 text-red-500" />
            ) : (
              <CheckCircleIcon className="w-5 h-5 text-green-500" />
            )}
          </div>
        )}
      </div>

      {/* Messages */}
      <AnimatePresence mode="wait">
        {displayError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center text-sm text-red-600"
          >
            <ExclamationCircleIcon className="w-4 h-4 mr-1 flex-shrink-0" />
            {displayError}
          </motion.div>
        )}
        
        {success && !hasError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center text-sm text-green-600"
          >
            <CheckCircleIcon className="w-4 h-4 mr-1 flex-shrink-0" />
            {success}
          </motion.div>
        )}
        
        {hint && !hasError && !success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center text-sm text-gray-500"
          >
            <InformationCircleIcon className="w-4 h-4 mr-1 flex-shrink-0" />
            {hint}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Character Count */}
      {validation?.maxLength && type === 'textarea' && (
        <div className="text-right text-xs text-gray-500">
          {value.length}/{validation.maxLength}
        </div>
      )}
    </div>
  )
}

// Password strength indicator
interface PasswordStrengthProps {
  password: string
  className?: string
}

export const PasswordStrength: React.FC<PasswordStrengthProps> = ({
  password,
  className = ''
}) => {
  const getStrength = (pwd: string) => {
    let score = 0
    if (pwd.length >= 8) score++
    if (/[a-z]/.test(pwd)) score++
    if (/[A-Z]/.test(pwd)) score++
    if (/[0-9]/.test(pwd)) score++
    if (/[^A-Za-z0-9]/.test(pwd)) score++
    return score
  }

  const strength = getStrength(password)
  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500']

  if (!password) return null

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            className={`h-2 flex-1 rounded-full transition-colors duration-200 ${
              level <= strength ? strengthColors[strength - 1] : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-600">
        Password strength: <span className="font-medium">{strengthLabels[strength - 1] || 'Very Weak'}</span>
      </p>
    </div>
  )
}

export default FormField