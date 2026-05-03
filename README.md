# Unfiltered Forum Chat

A simple open forum chat app built with React (Vite) and Express + MongoDB. It supports create, read, and delete for messages.

## Features
- Create, read, delete chat messages
- Register/login with username + password
- Open forum style with no content filtering

## Tech Stack
- Frontend: React + Vite
- Backend: Express + MongoDB (Atlas)

## Setup

### 1) Backend

```bash
cd server
npm install
```

Create a `.env` file in `server/` based on `.env.example` and set your MongoDB Atlas URI.
Also set `JWT_SECRET` to a long random value.

Run the server:

```bash
npm run dev
```

### 2) Frontend

```bash
cd client
npm install
```

Create a `.env` file in `client/` based on `.env.example` if you want to change the API URL.

Run the client:

```bash
npm run dev
```

Open the app at the Vite dev URL (usually http://localhost:5173).

## Deploy on Vercel (Frontend + Backend)

You will create two Vercel projects from the same repository.

### Backend (Vercel Serverless)

1) Create a new Vercel project and set the Root Directory to `server`.
2) Set environment variables in Vercel:
	- `MONGODB_URI` (your MongoDB Atlas URI)
	- `CLIENT_ORIGIN` (your frontend Vercel URL)
3) Deploy. Your API base URL will be `https://<backend-project>.vercel.app`.

### Frontend (Vercel React)

1) Create a new Vercel project and set the Root Directory to `client`.
2) Set environment variable:
	- `VITE_API_URL` = `https://<backend-project>.vercel.app`
3) Deploy.
