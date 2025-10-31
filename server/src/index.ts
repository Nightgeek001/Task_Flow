import express from 'express';
import cors from 'cors';

//--Import Routes--
import authRoutes from './routes/auth.js';
import boardRoutes from './routes/boards.js';
import columnRoutes from './routes/columns.js';
import authMiddleware from './middleware/auth.js';

const app = express();
const port = process.env.PORT || 5000;

//Middleware
app.use(cors());
app.use(express.json()); //To parse JSON bodies

//--Use Routes--
// Public routes (login/register)
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/boards', authMiddleware, boardRoutes);
app.use('/api/columns', authMiddleware, columnRoutes);

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});