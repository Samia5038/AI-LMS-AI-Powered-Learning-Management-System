# AI LMS: AI-Powered Learning Management System

A full-stack classroom platform for teachers and students, with AI quizzes, a course chatbot (RAG) and a study coach.

**Demo video:** [add-your-video-link](https://drive.google.com/file/d/1c7zeYEE8PBCaa8LreC0EZkoe1T8IegSi/view?usp=sharing)


## Features
**Both roles:** register and login, separate teacher and student dashboards, profile with photo, class discussion.

**Teacher:** create classes with join codes, post announcements and assignments, share PDFs, links and videos, grade submissions from one page, take attendance, manage students, export the gradebook (CSV), publish AI-generated quizzes, view class performance.

**Student:** join classes, submit text, links or PDFs, see deadlines and late status, attempt quizzes once, view progress graphs and badges.

**AI:** quiz generation, course tutor that answers from class material with sources, study coach with hints and a focus timer, 4 week learning roadmap.


## Tech stack
| Layer | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| AI | Google Gemini API, Gemini embeddings |
| Other | JWT, bcrypt, Multer, unpdf |

## How it works
- Passwords are hashed with bcrypt. Login returns a JWT, and middleware checks it on protected routes.
- Routes check the role and class membership before returning data.
- RAG: material is split into parts, each part gets an embedding, the closest parts to a question are found by cosine similarity, and the model answers from them.
- Quiz answers are checked on the server.

## Project structure
```
ai-lms/
  backend/   prisma/ (schema, migrations), src/ (routes, controllers, middleware)
  frontend/  src/ (pages, components, styles)
```

## Run locally
Requirements: Node.js (LTS) and PostgreSQL.

Create `backend/.env`:
```
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ai_lms"
JWT_SECRET="a-long-random-string"
GEMINI_API_KEY="your-key"
GEMINI_MODEL="gemini-3.5-flash-lite"
```
```bash
cd backend && npm install && npx prisma migrate dev && npm run dev
```
In a second terminal:
```bash
cd frontend && npm install && npm run dev
```
Open http://localhost:5173

## ER diagram
Editable file: [ER-diagram](ER-diagram.png)



## Future work
Online deployment, cloud file storage, notifications, automated tests.
