# TaskFlow — Client

This is the Next.js client for TaskFlow. It expects the backend server to run on http://localhost:5000.

Quick start:

```bash
cd client
npm install
npm run dev
```

Notes:
- Login endpoint: POST http://localhost:5000/api/auth/login
- Boards: GET http://localhost:5000/api/boards
- Board detail: GET http://localhost:5000/api/boards/:boardId
- Movement endpoint: PUT http://localhost:5000/api/columns/cards/move
