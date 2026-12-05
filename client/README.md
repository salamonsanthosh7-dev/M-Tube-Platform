# 🎬 M-Tube — Movie Discovery & Community Platform

Discover movies. Build your watchlist. Share your reviews.

M-Tube is a community-driven movie discovery platform designed to help users explore films, organize their movie collections, share opinions, and discover nearby theatres.

## ✨ Features

- **Movie Discovery** — Explore movies and discover films using TMDB.
- **Favorites** — Save and manage your favorite movies.
- **Watchlist** — Keep track of movies you want to watch.
- **Movie Reviews** — Share ratings and written reviews.
- **User Authentication** — Register and log in securely.
- **JWT Security** — Token-based authentication and protected user actions.
- **Nearby Theatres** — Discover nearby theatres using Google Places.
- **Indian Movies** — Explore currently playing Indian movies.
- **Responsive Interface** — Browse the platform through a modern React interface.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Java 21, Spring Boot |
| Database | MySQL |
| Authentication | JWT, Spring Security, BCrypt |
| Movie Data | TMDB API |
| Location Services | Google Places API |
| Additional Server | Node.js, Express |

## 📁 Project Structure

```text
M-Tube-Platform/
│
├── client/                 # React frontend
│   ├── src/
│   ├── public/
│   └── package.json
│
├── server-java/            # Java Spring Boot backend
│   ├── src/
│   ├── pom.xml
│   └── mvnw
│
├── server/                 # Node.js server
│   ├── src/
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Java JDK 21
- MySQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/salamonsanthosh7-dev/M-Tube-Platform.git
```

```bash
cd M-Tube-Platform
```

### 2. Set up the frontend

```bash
cd client
npm install
npm run dev
```

Open the frontend in your browser:

http://localhost:5173

### 3. Set up the Java backend

Open another terminal:

```bash
cd server-java
```

Configure your local `src/main/resources/application.properties` with your MySQL connection details and required API configuration.

Set the JWT signing secret in your environment:

```text
MTUBE_JWT_SECRET=your-secure-secret
```

Do not commit real passwords, API keys, or JWT secrets.

Run the backend:

```bash
.\mvnw.cmd spring-boot:run
```

The backend runs at:

http://localhost:8080

### 4. Database Configuration

Create a MySQL database and configure the database connection in your local `application.properties` file according to the backend configuration.

## 🔐 Security

M-Tube includes:

- Password hashing with BCrypt.
- JWT-based authentication.
- Protected user-specific favorites and watchlists.
- Ownership checks for review operations.
- Login attempt limiting.
- Environment-based JWT secret configuration.

**Security note:** Keep database credentials, API keys, and JWT secrets out of public repositories.

## 🚀 Future Improvements

Potential enhancements include:

- Streaming platform availability.
- Movie recommendations.
- Social features and community interactions.
- Upcoming movie notifications.
- Deployment and production infrastructure improvements.

## 👨‍💻 Author

**M-Tube Platform**

A community-driven project built to make movie discovery and sharing more engaging.

## 📄 License

No license has been specified yet. All rights reserved unless a license is added to this repository.

## 📸 Application Screenshots

### Home Page
![M-Tube Home](screenshots/home.png)

### Movie Details
![Movie Details](screenshots/movie-details.png)

### Favorites
![Favorites](screenshots/favorites.png)

### Watchlist
![Watchlist](screenshots/watchlist.png)

### Nearby Theatres
![Nearby Theatres](screenshots/theatres.png)

### Reviews
![Reviews](screenshots/reviews.png)