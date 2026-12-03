# Intervia – AI Mock Interview Platform

Intervia is an AI-powered mock interview platform designed to help candidates practice interviews, improve their communication skills, and evaluate their technical knowledge through interactive AI-driven interview sessions.

## 🚀 Features

- **AI-Powered Interviews:** Generate interview questions based on role, experience, and interview type.
- **Voice-Based Interaction:** Interact with the AI interviewer using speech recognition and text-to-speech.
- **AI Answer Evaluation:** Receive AI-generated feedback and performance analysis.
- **Interview Reports:** View performance scores, question-wise feedback, strengths, and improvement areas.
- **Interview History:** Access previously completed interview sessions.
- **Resume Analysis:** Upload your resume to support personalized interview preparation.
- **Male and Female AI Interviewers:** Choose between available interviewer experiences.
- **Light and Dark Mode:** Switch between the original green-and-white theme and a black-and-white dark theme.
- **PDF Reports:** Download interview performance reports.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Redux Toolkit
- React Router
- Framer Motion
- Recharts
- Firebase Authentication

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Google Gemini API
- Firebase Admin SDK

## 📁 Project Structure

```text
Intervia/
├── client/
│   ├── src/
│   │   ├── Components/
│   │   ├── Pages/
│   │   ├── Utils/
│   │   └── redux/
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── index.js
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/shivansh4565/Intervia.git
cd Intervia
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

Create a `client/.env` file and configure your Firebase client credentials:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Start the frontend:

```bash
npm run dev
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd server
npm install
```

Create a `server/.env` file:

```env
PORT=5000
MONGODB_URL=
FIREBASE_SERVICE_ACCOUNT_BASE64=
GEMINI_API_KEY=
```

Add your actual credentials locally. Never commit secrets to GitHub.

Start the backend:

```bash
npm run dev
```

## 🔐 Environment Variables

Configure the following environment variables before running the application:

| Variable | Purpose |
|---|---|
| `MONGODB_URL` | MongoDB database connection |
| `FIREBASE_SERVICE_ACCOUNT_BASE64` | Firebase Admin service account |
| `GEMINI_API_KEY` | Google Gemini API access |
| `VITE_FIREBASE_API_KEY` | Firebase client configuration |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase application ID |

## 🎯 Project Objective

The objective of Intervia is to make interview preparation more accessible through AI-powered question generation, voice-based practice, automated feedback, and performance tracking.

## 👨‍💻 Developer

**Shivansh Saxena**

- GitHub: https://github.com/shivansh4565
- LinkedIn: https://www.linkedin.com/in/s4565/
- Portfolio: https://shivansh-ai-dev.vercel.app/

---

*Built to make interview preparation smarter with AI.*
