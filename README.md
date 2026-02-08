# Mohs WhatsApp

A real-time chat application built with React and Python WebSocket.

## Features
- Real-time messaging with WebSocket
- Username-based chat
- Message timestamps
- Clean and responsive UI

## Setup Instructions

### 1. Install Server Dependencies (Python)
```bash
cd server
pip install -r requirements.txt
```

### 2. Install Client Dependencies
```bash
cd client
npm install
```

### 3. Start the Server
```bash
cd server
python server.py
```
Server will run on ws://localhost:8080

### 4. Start the Client (in a new terminal)
```bash
cd client
npm start
```
Client will run on http://localhost:3000

## Usage
1. Open http://localhost:3000 in your browser
2. Enter a username and click "Join Chat"
3. Start sending messages
4. Open multiple browser tabs to test real-time messaging between users

## Requirements
- Python 3.7+
- Node.js 14+
