const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, optionalAuth, authRateLimit } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateCodeExecution = [
  body('code').trim().isLength({ min: 1, max: 50000 }).withMessage('Code must be 1-50000 characters'),
  body('language').isIn(['python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'go', 'rust', 'r']).withMessage('Invalid programming language'),
  body('input').optional().isString().withMessage('Input must be a string'),
  body('timeout').optional().isInt({ min: 1, max: 30 }).withMessage('Timeout must be between 1 and 30 seconds')
];

const validateAIChat = [
  body('message').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1-2000 characters'),
  body('context').optional().isObject().withMessage('Context must be an object'),
  body('model').optional().isIn(['gpt-3.5-turbo', 'gpt-4', 'claude-3-sonnet', 'claude-3-haiku']).withMessage('Invalid AI model')
];

const validateTemplate = [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Template name must be 1-100 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('code').trim().isLength({ min: 1, max: 50000 }).withMessage('Code must be 1-50000 characters'),
  body('language').isIn(['python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'go', 'rust', 'r']).withMessage('Invalid programming language'),
  body('category').isIn(['neural-networks', 'computer-vision', 'nlp', 'data-science', 'machine-learning', 'deep-learning', 'other']).withMessage('Invalid category'),
  body('tags').optional().isArray({ max: 10 }).withMessage('Tags must be an array with max 10 items'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be a boolean')
];

// Mock code execution function (replace with actual sandboxed execution)
async function executeCode(code, language, input = '', timeout = 10) {
  // This is a mock implementation
  // In production, you would use a sandboxed environment like Docker
  // or a service like Judge0, CodeX, or similar
  
  try {
    // Simulate execution delay
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
    
    // Mock different outputs based on language and code content
    if (code.includes('print') || code.includes('console.log') || code.includes('cout')) {
      if (language === 'python') {
        if (code.includes('import numpy') || code.includes('import pandas')) {
          return {
            success: true,
            output: 'Array([1, 2, 3, 4, 5])\nDataFrame successfully created\nShape: (100, 5)',
            error: null,
            executionTime: Math.random() * 2000 + 100,
            memoryUsage: Math.random() * 50 + 10
          };
        }
        return {
          success: true,
          output: 'Hello, World!\nCode executed successfully',
          error: null,
          executionTime: Math.random() * 1000 + 50,
          memoryUsage: Math.random() * 20 + 5
        };
      } else if (language === 'javascript') {
        return {
          success: true,
          output: 'Hello, World!\nundefined',
          error: null,
          executionTime: Math.random() * 800 + 30,
          memoryUsage: Math.random() * 15 + 3
        };
      }
    }
    
    if (code.includes('error') || code.includes('throw')) {
      return {
        success: false,
        output: '',
        error: 'SyntaxError: Unexpected token in line 3',
        executionTime: Math.random() * 200 + 10,
        memoryUsage: Math.random() * 5 + 1
      };
    }
    
    return {
      success: true,
      output: 'Code executed successfully',
      error: null,
      executionTime: Math.random() * 1500 + 100,
      memoryUsage: Math.random() * 30 + 5
    };
    
  } catch (error) {
    return {
      success: false,
      output: '',
      error: error.message,
      executionTime: 0,
      memoryUsage: 0
    };
  }
}

// Mock AI chat function (replace with actual AI service)
async function chatWithAI(message, context = {}, model = 'gpt-3.5-turbo') {
  // This is a mock implementation
  // In production, you would integrate with OpenAI, Anthropic, or similar
  
  try {
    // Simulate AI response delay
    await new Promise(resolve => setTimeout(resolve, Math.random() * 2000 + 1000));
    
    // Mock responses based on message content
    if (message.toLowerCase().includes('error') || message.toLowerCase().includes('debug')) {
      return {
        success: true,
        response: "I can help you debug this code! Looking at the error, it seems like there's a syntax issue. Here are a few things to check:\n\n1. Make sure all parentheses and brackets are properly closed\n2. Check for missing semicolons (if required by the language)\n3. Verify variable names are spelled correctly\n\nCould you share the specific error message you're seeing?",
        model,
        tokensUsed: 85
      };
    }
    
    if (message.toLowerCase().includes('explain') || message.toLowerCase().includes('how')) {
      return {
        success: true,
        response: "I'd be happy to explain! This code demonstrates a fundamental concept in programming. Let me break it down step by step:\n\n1. **Variable Declaration**: We're creating variables to store data\n2. **Function Definition**: The function encapsulates logic for reuse\n3. **Control Flow**: We use conditionals to make decisions\n\nWould you like me to explain any specific part in more detail?",
        model,
        tokensUsed: 92
      };
    }
    
    if (message.toLowerCase().includes('optimize') || message.toLowerCase().includes('improve')) {
      return {
        success: true,
        response: "Great question about optimization! Here are some suggestions to improve your code:\n\n```python\n# Instead of this:\nfor i in range(len(items)):\n    print(items[i])\n\n# Use this:\nfor item in items:\n    print(item)\n```\n\nThis approach is more Pythonic and efficient. Other optimizations include:\n- Using list comprehensions when appropriate\n- Avoiding unnecessary loops\n- Leveraging built-in functions",
        model,
        tokensUsed: 108
      };
    }
    
    return {
      success: true,
      response: "I'm here to help with your coding questions! I can assist with:\n\n• **Code Review**: Analyze your code for improvements\n• **Debugging**: Help identify and fix errors\n• **Explanations**: Break down complex concepts\n• **Best Practices**: Suggest better approaches\n• **Learning**: Provide examples and tutorials\n\nWhat would you like to work on today?",
      model,
      tokensUsed: 67
    };
    
  } catch (error) {
    return {
      success: false,
      response: 'Sorry, I encountered an error while processing your request. Please try again.',
      model,
      tokensUsed: 0
    };
  }
}

// @route   POST /api/playground/execute
// @desc    Execute code in playground
// @access  Public (with rate limiting)
router.post('/execute', optionalAuth, authRateLimit(), validateCodeExecution, async (req, res) => {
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

    const { code, language, input, timeout = 10 } = req.body;

    // Rate limiting for non-authenticated users
    if (!req.user) {
      // Implement stricter rate limiting for anonymous users
      // This would be handled by the authRateLimit middleware
    }

    // Execute code
    const result = await executeCode(code, language, input, timeout);

    // Log execution for analytics (if user is authenticated)
    if (req.user) {
      // In production, you might want to log this to analytics
      console.log(`Code execution by user ${req.user.userId}: ${language}`);
    }

    res.json({
      success: true,
      data: {
        result,
        language,
        executedAt: new Date(),
        codeLength: code.length
      }
    });

  } catch (error) {
    console.error('Code execution error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during code execution'
    });
  }
});

// @route   POST /api/playground/ai-chat
// @desc    Chat with AI assistant
// @access  Private
router.post('/ai-chat', auth, authRateLimit(), validateAIChat, async (req, res) => {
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

    const { message, context, model = 'gpt-3.5-turbo' } = req.body;

    // Check user's subscription for AI access
    // Premium features might include access to better models
    const user = req.user;
    let allowedModel = model;
    
    if (!['premium', 'enterprise'].includes(user.subscription?.type)) {
      // Free users get basic model
      allowedModel = 'gpt-3.5-turbo';
    }

    // Chat with AI
    const result = await chatWithAI(message, context, allowedModel);

    res.json({
      success: true,
      data: {
        ...result,
        timestamp: new Date(),
        messageLength: message.length
      }
    });

  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during AI chat'
    });
  }
});

// @route   GET /api/playground/templates
// @desc    Get code templates
// @access  Public
router.get('/templates', async (req, res) => {
  try {
    const { category, language, search, page = 1, limit = 20 } = req.query;

    // Mock templates data
    const allTemplates = [
      {
        _id: '1',
        name: 'Neural Network Basics',
        description: 'Simple neural network implementation using TensorFlow',
        code: `import tensorflow as tf
import numpy as np

# Create a simple neural network
model = tf.keras.Sequential([
    tf.keras.layers.Dense(128, activation='relu', input_shape=(784,)),
    tf.keras.layers.Dropout(0.2),
    tf.keras.layers.Dense(10, activation='softmax')
])

# Compile the model
model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

print("Neural network created successfully!")
print(f"Model has {model.count_params()} parameters")`,
        language: 'python',
        category: 'neural-networks',
        tags: ['tensorflow', 'deep-learning', 'beginner'],
        author: 'AI Academy',
        isPublic: true,
        usageCount: 1250,
        rating: 4.8,
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15')
      },
      {
        _id: '2',
        name: 'Image Classification CNN',
        description: 'Convolutional Neural Network for image classification',
        code: `import tensorflow as tf
from tensorflow.keras import layers

# Build CNN model
model = tf.keras.Sequential([
    layers.Conv2D(32, (3, 3), activation='relu', input_shape=(28, 28, 1)),
    layers.MaxPooling2D((2, 2)),
    layers.Conv2D(64, (3, 3), activation='relu'),
    layers.MaxPooling2D((2, 2)),
    layers.Conv2D(64, (3, 3), activation='relu'),
    layers.Flatten(),
    layers.Dense(64, activation='relu'),
    layers.Dense(10, activation='softmax')
])

model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

print("CNN model created for image classification!")
model.summary()`,
        language: 'python',
        category: 'computer-vision',
        tags: ['cnn', 'tensorflow', 'image-classification'],
        author: 'AI Academy',
        isPublic: true,
        usageCount: 890,
        rating: 4.9,
        createdAt: new Date('2024-01-20'),
        updatedAt: new Date('2024-01-20')
      },
      {
        _id: '3',
        name: 'Text Sentiment Analysis',
        description: 'Natural Language Processing for sentiment analysis',
        code: `import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Create a simple sentiment analysis pipeline
pipeline = Pipeline([
    ('tfidf', TfidfVectorizer(max_features=10000, stop_words='english')),
    ('classifier', LogisticRegression())
])

# Sample data
texts = [
    "I love this product!",
    "This is terrible.",
    "Amazing quality and service.",
    "Not worth the money."
]
labels = [1, 0, 1, 0]  # 1 = positive, 0 = negative

# Train the model
pipeline.fit(texts, labels)

# Test prediction
test_text = "This is fantastic!"
prediction = pipeline.predict([test_text])[0]
probability = pipeline.predict_proba([test_text])[0]

print(f"Text: {test_text}")
print(f"Sentiment: {'Positive' if prediction == 1 else 'Negative'}")
print(f"Confidence: {max(probability):.2f}")`,
        language: 'python',
        category: 'nlp',
        tags: ['sentiment-analysis', 'sklearn', 'text-processing'],
        author: 'AI Academy',
        isPublic: true,
        usageCount: 675,
        rating: 4.7,
        createdAt: new Date('2024-01-25'),
        updatedAt: new Date('2024-01-25')
      },
      {
        _id: '4',
        name: 'Data Visualization Dashboard',
        description: 'Interactive data visualization with Plotly',
        code: `import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots

# Generate sample data
import numpy as np
np.random.seed(42)

data = {
    'date': pd.date_range('2024-01-01', periods=100),
    'sales': np.random.normal(1000, 200, 100),
    'profit': np.random.normal(150, 50, 100),
    'category': np.random.choice(['A', 'B', 'C'], 100)
}
df = pd.DataFrame(data)

# Create subplots
fig = make_subplots(
    rows=2, cols=2,
    subplot_titles=('Sales Over Time', 'Profit Distribution', 
                   'Category Breakdown', 'Sales vs Profit'),
    specs=[[{"secondary_y": False}, {"secondary_y": False}],
           [{"type": "pie"}, {"secondary_y": False}]]
)

# Add traces
fig.add_trace(go.Scatter(x=df['date'], y=df['sales'], name='Sales'), row=1, col=1)
fig.add_trace(go.Histogram(x=df['profit'], name='Profit'), row=1, col=2)
fig.add_trace(go.Pie(labels=df['category'].value_counts().index, 
                     values=df['category'].value_counts().values, name="Category"), row=2, col=1)
fig.add_trace(go.Scatter(x=df['sales'], y=df['profit'], mode='markers', name='Sales vs Profit'), row=2, col=2)

fig.update_layout(height=600, showlegend=True, title_text="Business Analytics Dashboard")
fig.show()

print("Dashboard created successfully!")`,
        language: 'python',
        category: 'data-science',
        tags: ['plotly', 'visualization', 'dashboard', 'pandas'],
        author: 'AI Academy',
        isPublic: true,
        usageCount: 445,
        rating: 4.6,
        createdAt: new Date('2024-02-01'),
        updatedAt: new Date('2024-02-01')
      },
      {
        _id: '5',
        name: 'React AI Chat Component',
        description: 'React component for AI chat interface',
        code: `import React, { useState, useRef, useEffect } from 'react';

const AIChatComponent = () => {
  const [messages, setMessages] = useState([
    { id: 1, text: "Hello! I'm your AI assistant. How can I help you today?", sender: 'ai' }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputText,
      sender: 'user'
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = {
        id: Date.now() + 1,
        text: "I understand your question. Let me help you with that...",
        sender: 'ai'
      };
      setMessages(prev => [...prev, aiResponse]);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="chat-container" style={{ height: '400px', border: '1px solid #ccc', borderRadius: '8px' }}>
      <div className="messages" style={{ height: '320px', overflowY: 'auto', padding: '10px' }}>
        {messages.map(message => (
          <div key={message.id} className={\`message \${message.sender}\`}>
            <strong>{message.sender === 'ai' ? 'AI: ' : 'You: '}</strong>
            {message.text}
          </div>
        ))}
        {isLoading && <div className="loading">AI is typing...</div>}
        <div ref={messagesEndRef} />
      </div>
      <div className="input-area" style={{ padding: '10px', borderTop: '1px solid #ccc' }}>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type your message..."
          style={{ width: '70%', padding: '8px' }}
        />
        <button onClick={sendMessage} style={{ width: '25%', padding: '8px', marginLeft: '5%' }}>
          Send
        </button>
      </div>
    </div>
  );
};

export default AIChatComponent;`,
        language: 'javascript',
        category: 'other',
        tags: ['react', 'chat', 'ui', 'frontend'],
        author: 'AI Academy',
        isPublic: true,
        usageCount: 320,
        rating: 4.5,
        createdAt: new Date('2024-02-05'),
        updatedAt: new Date('2024-02-05')
      }
    ];

    // Filter templates
    let filteredTemplates = allTemplates;

    if (category) {
      filteredTemplates = filteredTemplates.filter(t => t.category === category);
    }

    if (language) {
      filteredTemplates = filteredTemplates.filter(t => t.language === language);
    }

    if (search) {
      const searchLower = search.toLowerCase();
      filteredTemplates = filteredTemplates.filter(t => 
        t.name.toLowerCase().includes(searchLower) ||
        t.description.toLowerCase().includes(searchLower) ||
        t.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    // Paginate
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const paginatedTemplates = filteredTemplates.slice(skip, skip + limitNum);

    // Get categories and languages for filters
    const categories = [...new Set(allTemplates.map(t => t.category))];
    const languages = [...new Set(allTemplates.map(t => t.language))];

    res.json({
      success: true,
      data: {
        templates: paginatedTemplates,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(filteredTemplates.length / limitNum),
          totalTemplates: filteredTemplates.length,
          hasNextPage: skip + limitNum < filteredTemplates.length,
          hasPrevPage: pageNum > 1
        },
        filters: {
          categories,
          languages,
          currentCategory: category,
          currentLanguage: language,
          currentSearch: search
        }
      }
    });

  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching templates'
    });
  }
});

// @route   GET /api/playground/templates/:id
// @desc    Get specific template
// @access  Public
router.get('/templates/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Mock template data (in production, fetch from database)
    const template = {
      _id: id,
      name: 'Neural Network Basics',
      description: 'Simple neural network implementation using TensorFlow',
      code: `import tensorflow as tf
import numpy as np

# Create a simple neural network
model = tf.keras.Sequential([
    tf.keras.layers.Dense(128, activation='relu', input_shape=(784,)),
    tf.keras.layers.Dropout(0.2),
    tf.keras.layers.Dense(10, activation='softmax')
])

# Compile the model
model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

print("Neural network created successfully!")
print(f"Model has {model.count_params()} parameters")`,
      language: 'python',
      category: 'neural-networks',
      tags: ['tensorflow', 'deep-learning', 'beginner'],
      author: 'AI Academy',
      isPublic: true,
      usageCount: 1250,
      rating: 4.8,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15')
    };

    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }

    res.json({
      success: true,
      data: { template }
    });

  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching template'
    });
  }
});

// @route   POST /api/playground/templates
// @desc    Create new template
// @access  Private
router.post('/templates', auth, authRateLimit(), validateTemplate, async (req, res) => {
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

    const { name, description, code, language, category, tags, isPublic = false } = req.body;

    // Create template (mock implementation)
    const template = {
      _id: Date.now().toString(),
      name,
      description,
      code,
      language,
      category,
      tags: tags || [],
      author: req.user.userId,
      isPublic,
      usageCount: 0,
      rating: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    res.status(201).json({
      success: true,
      message: 'Template created successfully',
      data: { template }
    });

  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating template'
    });
  }
});

// @route   GET /api/playground/languages
// @desc    Get supported programming languages
// @access  Public
router.get('/languages', async (req, res) => {
  try {
    const languages = [
      {
        id: 'python',
        name: 'Python',
        version: '3.11',
        description: 'Popular language for AI, ML, and data science',
        icon: '🐍',
        extensions: ['.py'],
        defaultCode: `# Python playground
print("Hello, World!")

# Try some AI/ML code
import numpy as np
arr = np.array([1, 2, 3, 4, 5])
print(f"Array: {arr}")
print(f"Mean: {np.mean(arr)}")`,
        packages: ['numpy', 'pandas', 'scikit-learn', 'tensorflow', 'pytorch', 'matplotlib', 'seaborn']
      },
      {
        id: 'javascript',
        name: 'JavaScript',
        version: 'ES2023',
        description: 'Dynamic language for web development and Node.js',
        icon: '🟨',
        extensions: ['.js'],
        defaultCode: `// JavaScript playground
console.log("Hello, World!");

// Try some modern JavaScript
const data = [1, 2, 3, 4, 5];
const doubled = data.map(x => x * 2);
console.log("Original:", data);
console.log("Doubled:", doubled);

// Async example
async function fetchData() {
    return new Promise(resolve => {
        setTimeout(() => resolve("Data loaded!"), 1000);
    });
}

fetchData().then(console.log);`,
        packages: ['lodash', 'axios', 'moment', 'chart.js']
      },
      {
        id: 'typescript',
        name: 'TypeScript',
        version: '5.0',
        description: 'Typed superset of JavaScript',
        icon: '🔷',
        extensions: ['.ts'],
        defaultCode: `// TypeScript playground
interface User {
    name: string;
    age: number;
    email?: string;
}

const user: User = {
    name: "Alice",
    age: 30,
    email: "alice@example.com"
};

function greetUser(user: User): string {
    return \`Hello, \${user.name}! You are \${user.age} years old.\`;
}

console.log(greetUser(user));

// Generic function example
function identity<T>(arg: T): T {
    return arg;
}

console.log(identity<string>("TypeScript"));
console.log(identity<number>(42));`,
        packages: ['@types/node', 'axios', 'lodash']
      },
      {
        id: 'java',
        name: 'Java',
        version: '17',
        description: 'Object-oriented programming language',
        icon: '☕',
        extensions: ['.java'],
        defaultCode: `// Java playground
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        
        // Array example
        int[] numbers = {1, 2, 3, 4, 5};
        int sum = 0;
        
        for (int num : numbers) {
            sum += num;
        }
        
        System.out.println("Sum: " + sum);
        System.out.println("Average: " + (double)sum / numbers.length);
    }
}`,
        packages: ['commons-lang3', 'gson', 'junit']
      },
      {
        id: 'cpp',
        name: 'C++',
        version: '20',
        description: 'High-performance systems programming language',
        icon: '⚡',
        extensions: ['.cpp', '.cc', '.cxx'],
        defaultCode: `// C++ playground
#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::cout << "Hello, World!" << std::endl;
    
    // Vector example
    std::vector<int> numbers = {1, 2, 3, 4, 5};
    
    // Using STL algorithms
    auto sum = std::accumulate(numbers.begin(), numbers.end(), 0);
    std::cout << "Sum: " << sum << std::endl;
    
    // Lambda function
    std::for_each(numbers.begin(), numbers.end(), [](int& n) {
        n *= 2;
    });
    
    std::cout << "Doubled: ";
    for (const auto& num : numbers) {
        std::cout << num << " ";
    }
    std::cout << std::endl;
    
    return 0;
}`,
        packages: ['boost', 'eigen', 'opencv']
      }
    ];

    res.json({
      success: true,
      data: { languages }
    });

  } catch (error) {
    console.error('Get languages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching languages'
    });
  }
});

module.exports = router;