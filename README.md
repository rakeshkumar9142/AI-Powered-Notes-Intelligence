# 🚀 AI-Powered Contact Management SaaS (MERN)

A production-grade MERN stack application designed with **real-world SaaS architecture**, featuring AI-driven insights, team collaboration, and automated reminders.

🔗 **Live Demo:** <YOUR_DEPLOYED_LINK>
📦 **Postman Collection:** Included in repo

---

## 🧠 Why This Project Stands Out

This is not a basic CRUD app.

It demonstrates:

* Backend architecture & system design thinking
* AI integration in real workflows
* Multi-user collaboration logic
* Background job processing (cron)
* Production-ready practices (validation, rate limiting, error handling)

---

## ⚙️ Tech Stack

* **Frontend:** React (Vite)
* **Backend:** Node.js + Express
* **Database:** MongoDB Atlas
* **Auth:** JWT + Role-based access
* **AI Integration:** OpenAI API
* **Scheduler:** node-cron

---

## 🏗️ System Architecture

* RESTful API with modular MVC structure
* Stateless authentication using JWT
* MongoDB for flexible schema design
* Background jobs for reminders (cron-based polling)

### Key Design Decisions:

* **Separation of concerns** → controllers/services/utils
* **Derived data (priorityScore)** instead of storing redundant values
* **Permission-based access control** for shared resources
* **Async error handling wrapper** to avoid repetitive try/catch

---

## 🔐 Authentication & Authorization

* Secure JWT-based authentication
* Password hashing using bcrypt
* Role system (`user`, `admin`)
* Route-level protection middleware

---

## 📇 Contact Management

Each user can:

* Create, update, delete contacts
* Assign tags & notes
* Set reminders
* Share contacts with permissions (read/write)

### Collaboration Rules:

* Only owner can delete
* Shared users have restricted access based on permission level

---

## 🧠 AI-Powered Intelligence

Endpoint:

```
POST /api/ai/analyze-contact
```

Generates:

* Notes summary
* Suggested tags
* Priority hint

Use cases:

* Auto-tagging contacts
* Reducing manual effort
* Enhancing UX with intelligent suggestions

---

## ⏰ Reminder System (Background Jobs)

* Implemented using `node-cron`
* Runs every hour
* Identifies due reminders

Endpoints:

* `POST /api/contacts/:id/reminder`
* `GET /api/reminders/today`

---

## 📊 Insights & Analytics

Endpoints:

* `/api/contacts/insights`
* `/api/contacts/top-priority`
* `/api/contacts/stale`
* `/api/contacts/stats`

Dashboard includes:

* Total contacts
* Stale contacts (inactive > 30 days)
* High-priority contacts
* Tag distribution

---

## 🧪 Production-Grade Engineering

* Zod validation for request safety
* Global error handling middleware
* Async handler abstraction
* Rate limiting (anti-abuse)
* Environment variable validation
* Clean folder structure

---

## 📁 Project Structure

### Backend

```
config/
controllers/
models/
routes/
middleware/
services/
utils/
```

### Frontend

```
components/
pages/
context/
services/
hooks/
```

---

## ⚡ Local Setup

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

cd backend && npm install
cd ../frontend && npm install
```

Run:

```bash
cd backend && npm run dev
cd frontend && npm run dev
```

---

## 🌐 Deployment

### Backend (Render / Railway)

* Set env variables:

  * MONGO_URI
  * JWT_SECRET
  * CORS_ORIGIN
  * OPENAI_API_KEY

### Frontend (Vercel)

* Build: `npm run build`
* Optional: `VITE_API_BASE_URL`

---

## 📬 API Overview

* Auth: `/api/auth/*`
* Contacts: `/api/contacts`
* Sharing: `/api/contacts/:id/share`
* AI: `/api/ai/analyze-contact`
* Reminders: `/api/reminders/*`
* Insights: `/api/contacts/*`

All protected routes require:

```
Authorization: Bearer <JWT>
```

---

## 🎯 What This Project Demonstrates

* Building scalable backend systems
* Designing secure APIs
* Integrating AI into real workflows
* Managing asynchronous processes (cron jobs)
* Handling multi-user data consistency

---

## 🚧 Future Improvements

* WebSocket-based real-time notifications
* Email/SMS reminders
* Full test coverage (Jest + Supertest)
* Role-based admin dashboard

---

## 👨‍💻 Author

Rakesh Kumar
Backend-focused Engineer | MERN | Systems Thinking

---
