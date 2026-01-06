# Interactive Video React

Professional React + Vite application for interactive video experiments with Firebase authentication.

## Features

- 🎬 Interactive video player with choice-based navigation
- 🔐 Firebase authentication (Email/Password)
- 👥 User role management (Admin, Student, Staff)
- 📊 Admin panel for user management and reports
- ⏱️ Session timeout (15 minutes inactivity)
- 📱 Responsive design with mobile detection
- 🎨 Modern UI with TailwindCSS and Material Design 3

## Tech Stack

- React 18 + TypeScript
- Vite
- React Router v6
- Firebase SDK v10+
- TailwindCSS
- Zustand (State Management)

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and configure your Firebase credentials

3. Run development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Project Structure

```
src/
├── components/       # Reusable components
├── pages/           # Page components
├── contexts/        # React contexts
├── hooks/           # Custom hooks
├── services/        # Firebase services
├── config/          # Configuration files
├── utils/           # Utility functions
├── types/           # TypeScript types
└── assets/          # Static assets (videos, images)
```

## License

MIT
