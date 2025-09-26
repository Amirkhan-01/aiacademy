# AI Academy Frontend

A modern React application for an AI learning platform built with TypeScript, Tailwind CSS, and Vite.

## Features

- 🎨 Modern UI with Tailwind CSS
- 🔐 Authentication system with JWT
- 📱 Responsive design
- 🎭 Smooth animations with Framer Motion
- 🚀 Fast development with Vite
- 📊 Course management and progress tracking
- 🤖 AI-powered coding playground
- 💳 Payment integration
- 📈 Analytics dashboard

## Prerequisites

Before running this project, make sure you have the following installed:

- [Node.js](https://nodejs.org/) (version 16 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

## Installation

1. **Install Node.js**
   - Download and install Node.js from [https://nodejs.org/](https://nodejs.org/)
   - This will also install npm automatically

2. **Verify installation**
   ```bash
   node --version
   npm --version
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

## Development

To start the development server:

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run type-check` - Run TypeScript type checking

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── auth/           # Authentication components
│   ├── layout/         # Layout components (Navbar, Footer, etc.)
│   └── ui/             # Basic UI components
├── contexts/           # React contexts
├── pages/              # Page components
├── services/           # API services
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── styles/             # CSS files
```

## Technologies Used

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Routing
- **React Query** - Data fetching
- **Framer Motion** - Animations
- **Axios** - HTTP client
- **React Hook Form** - Form handling
- **React Hot Toast** - Notifications

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=AI Academy
```

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

This project is licensed under the MIT License.