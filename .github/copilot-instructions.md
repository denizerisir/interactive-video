# Copilot Instructions for AI Agents

## Project Overview
- **Purpose:** Interactive video experiment platform with role-based access, dynamic surveys, and progress tracking.
- **Stack:** React 18 (JSX), Vite, Firebase (Auth + Firestore), TailwindCSS, Material Design 3, React Router v6.

## Architecture & Key Patterns
- **Component Structure:**
  - `src/components/`: UI building blocks (e.g., `VideoPlayer.jsx`, `SurveyForm.jsx`, `ProtectedRoute.jsx`).
  - `src/pages/`: Route-level views (e.g., `LoginPage.jsx`, `Dashboard.jsx`, `AdminPanel.jsx`).
  - `src/contexts/AuthContext.jsx`: Centralized authentication and user role context.
  - `src/services/`: Firebase integration (`auth.service.js`, `database.service.js`).
  - `src/hooks/useSessionTimeout.js`: Handles auto-logout after inactivity.
- **Routing:** All navigation is managed via React Router v6 (`src/routes/index.jsx`).
- **State & Auth:**
  - Use `AuthContext` for user/session state and role checks.
  - Admin features are protected by `ProtectedRoute` and role checks.
- **Survey Logic:**
  - Surveys are defined, triggered, and tracked via Firestore and managed in the Admin Panel.
  - Survey trigger modes: Test (time-based), Progress (video %), None (end).
- **Video Flow:**
  - Video files are mapped to user choices and stages (see `public/videos/README.md`).
  - Progress and completion are tracked per user.

## Developer Workflows
- **Setup:**
  - Copy `.env.example` to `.env` and fill in Firebase credentials.
  - Place required video files in `public/videos/` as documented.
- **Run Locally:**
  - `npm install` — install dependencies
  - `npm run dev` — start dev server (Vite, default port 5173)
- **Build/Deploy:**
  - `npm run build` — production build (output: `dist/`)
  - `npm run preview` — preview production build
  - Deploy to Netlify (see `SETUP.md` for details)
- **Linting:**
  - `npm run lint` (if configured)

## Project Conventions
- **Role Management:**
  - User roles: Admin, Student, Staff. Admin approval required for new users.
- **Session Timeout:**
  - 15-minute inactivity auto-logout via custom hook.
- **Keyboard Shortcuts:**
  - Space: Play/Pause video
  - M: Mute/Unmute
- **Styling:**
  - TailwindCSS for layout, Material Symbols for icons.
- **Environment Variables:**
  - All Firebase config via `VITE_`-prefixed vars in `.env`.

## Integration Points
- **Firebase:**
  - Auth: Email/Password, role-based access, session management.
  - Firestore: Survey definitions, user progress, admin data.
- **Video Assets:**
  - Must match naming in `public/videos/README.md`.

## References
- See `README.md` and `SETUP.md` for full setup, deployment, and architecture notes.
- For video file requirements, see `public/videos/README.md`.
- For survey and admin logic, see `src/pages/AdminPanel.jsx` and `src/components/SurveyForm.jsx`.

---
**AI agents:** Follow these conventions and reference the above files for project-specific logic. When in doubt, prefer existing patterns and check for role/auth context before introducing new flows.
