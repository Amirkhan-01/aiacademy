export interface PlaygroundExecution {
  code: string
  language: string
  input?: string
  output?: string
  error?: string
  executionTime?: number
  memoryUsage?: number
  status: 'pending' | 'running' | 'completed' | 'error' | 'timeout'
  timestamp: string
}

export interface AIChat {
  _id: string
  user: string
  messages: ChatMessage[]
  context?: {
    code?: string
    language?: string
    error?: string
  }
  createdAt: string
  updatedAt: string
}

export interface ChatMessage {
  _id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  metadata?: {
    codeSnippets?: Array<{
      language: string
      code: string
    }>
    suggestions?: string[]
    references?: string[]
  }
}

export interface Template {
  _id: string
  title: string
  description: string
  language: string
  category: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  code: string
  tags: string[]
  author: {
    _id: string
    firstName: string
    lastName: string
    avatar?: string
  }
  isPublic: boolean
  likes: number
  downloads: number
  createdAt: string
  updatedAt: string
}

export interface ProgrammingLanguage {
  id: string
  name: string
  version: string
  extension: string
  syntax: string
  icon: string
  description: string
  features: string[]
  defaultCode: string
  isSupported: boolean
  executionTimeout: number
  memoryLimit: number
}

export interface CodeEditor {
  language: string
  code: string
  theme: 'light' | 'dark'
  fontSize: number
  tabSize: number
  wordWrap: boolean
  lineNumbers: boolean
  minimap: boolean
  autoComplete: boolean
  linting: boolean
}

export interface PlaygroundSession {
  _id: string
  user: string
  title: string
  language: string
  code: string
  executions: PlaygroundExecution[]
  aiChats: string[]
  isPublic: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
  lastAccessedAt: string
}