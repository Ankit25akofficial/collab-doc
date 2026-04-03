# CollabSpace

CollabSpace is a real-time collaborative workspace and document editing platform. Built with the MERN stack and Socket.io, it allows users to work together on documents, manage tasks, and communicate in real-time.

## 🚀 Features

* **Real-time Document Editing:** Co-author documents instantly with other users using Quill editor and WebSockets.
* **Workspaces & Collaboration:** Create workspaces to organize your projects and invite team members.
* **Authentication:** Secure user authentication using JWT and bcrypt.
* **Interactive UI:** Smooth drag-and-drop features and modern, responsive design built with React, Vite, and Tailwind CSS.
* **Real-time Synchronization:** Instant updates across all connected clients powered by Socket.io.

## 🛠️ Tech Stack

**Frontend:**
* React 19
* Vite
* Tailwind CSS
* Socket.io-client
* Quill (Rich Text Editor)
* Zustand (State Management)
* React-DnD (Drag and Drop)
* Framer Motion (Animations)

**Backend:**
* Node.js
* Express.js
* MongoDB Server & Mongoose
* Socket.io (WebSockets)
* JSON Web Tokens (JWT) for Auth

## ⚙️ Prerequisites

Before running the project locally, ensure you have the following installed:
* [Node.js](https://nodejs.org/) (v16+ recommended)
* [MongoDB](https://www.mongodb.com/) (Local or Atlas URI)

## 💻 Running Locally

To run the application, you need to start both the client and the server independently.

### 1. Clone the repository
```bash
git clone https://github.com/your-username/collabspace.git
cd collabspace
```

### 2. Setup the Server
```bash
cd server
npm install
```
Create a `.env` file in the server directory and configure your environment variables:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the server:
```bash
npm run dev
```

### 3. Setup the Client
Open a new terminal window / tab, and navigate to the client folder.
```bash
cd client
npm install
```

Start the Vite development server:
```bash
npm run dev
```

The client application should now be accessible at `http://localhost:5173`. Any API calls will be proxied or sent to your backend server running on `http://localhost:5000`.

## 📁 Directory Structure

```text
collabspace/
├── client/          # Frontend React/Vite application
│   ├── src/         # UI components, pages, context, and utilities
│   └── package.json
└── server/          # Backend Node.js/Express application
    ├── routes/      # API endpoints (Auth, Workspaces, Documents)
    ├── models/      # Mongoose DB schemas
    ├── controllers/ # Request handlers
    └── package.json
```

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 📝 License

This project is open-source and free to use.
