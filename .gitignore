# Climate Risk Alert System

## Overview
The Climate Risk Alert System is a web application that monitors environmental conditions and provides early warnings for climate-related risks. The system collects weather data in real time, analyzes it, and alerts users about possible dangers such as floods, heatwaves, cyclones, droughts, and wildfires.

The platform includes a dashboard, interactive maps, and an AI chatbot that helps users understand climate conditions and risks in their selected locations.

---

## Key Features

### User Authentication
- Secure user registration and login
- JWT-based authentication system
- Protected routes for user dashboards

### Weather Monitoring
The system retrieves real-time weather data and displays:

- Temperature
- Humidity
- Wind speed
- Air quality information

This data helps determine potential climate risks.

### Climate Risk Detection
The application analyzes environmental data to detect possible risks:

- Flood detection based on heavy rainfall
- Heatwave alerts for extreme temperatures
- Drought detection for prolonged dry periods
- Cyclone alerts based on high wind speeds
- Wildfire risk detection

### Alert System
Users are notified about climate risks through:

- Dashboard notifications
- Email alerts
- SMS alerts

### Interactive Maps
The application provides map-based visualization using Leaflet:

- Global weather data visualization
- Temperature heatmaps
- Location-based climate information

### AI Chatbot
An AI-powered chatbot allows users to ask climate-related questions.

Capabilities include:

- Explaining climate risks
- Providing weather-related guidance
- Answering environmental questions

The chatbot is powered by the Groq AI API.

### Location Management
Users can save and monitor multiple locations.

This allows users to:

- Track weather conditions in different regions
- Receive alerts for multiple locations
- Manage locations directly from the dashboard

---

## Technology Stack

### Frontend
The frontend interface is built using:

- React
- Redux
- Tailwind CSS
- Leaflet for map visualization

### Backend
The backend server is built using:

- Node.js
- Express.js
- MongoDB for database storage

### External APIs

The system integrates with external APIs for data and AI features:

- Open-Meteo API for weather data
- Groq API for AI chatbot responses

---

## Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/climate-risk-alert-system.git
cd climate-risk-alert-system
```

---

### Step 2: Backend Setup

Navigate to the backend folder and install dependencies.

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/climate-risk-system
JWT_SECRET=your_secret_key
GROQ_API_KEY=your_groq_api_key
```

---

### Step 3: Frontend Setup

Navigate to the frontend folder and install dependencies.

```bash
cd ../frontend
npm install
```

Create a `.env` file inside the frontend folder.

```
REACT_APP_API_URL=http://localhost:5000/api/v1
```

---

### Step 4: Start MongoDB

Run the MongoDB server.

```bash
mongod
```

---

### Step 5: Seed the Database (Optional)

You can populate the database with sample data.

```bash
cd backend
npm run seed
```

---

### Step 6: Run the Application

Start the backend server.

```bash
cd backend
npm run dev
```

Start the frontend application in another terminal.

```bash
cd frontend
npm start
```

Open the application in your browser:

```
http://localhost:3000
```
---

## Project Structure

```
climate-risk-alert-system
│
├── backend
│   ├── controllers
│   ├── models
│   ├── routes
│   └── services
│
├── frontend
│   └── src
│       ├── components
│       ├── store
│       └── services
│
└── README.md
```

---

## Alert Levels

The system categorizes climate risks into different alert levels.

| Level | Description |
|------|-------------|
| Low | Conditions should be monitored |
| Moderate | Possible risk detected |
| High | Precautionary action recommended |
| Critical | Immediate action required |