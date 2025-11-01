import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js'// Import our custom type
import prisma from '../db.js';
import crypto from 'crypto';

const router = Router();

// Test database connection
router.get('/test-db', async (req, res) => {
  try {
    await prisma.$connect();
    console.log('Database connection successful');
    res.json({ message: 'Database connection successful' });
  } catch (error) {
    console.error('Database connection failed:', error);
    res.status(500).json({ 
      message: 'Database connection failed',
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// --- (READ) GET /api/boards ---
// Gets all boards for the logged-in user
router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;

    const boards = await prisma.board.findMany({
      where: {
        ownerId: userId,
      },
      orderBy: {
        title: 'asc', // Order boards alphabetically
      },
    });

    res.json(boards);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- (CREATE) POST /api/boards ---
// Creates a new board
router.post('/', async (req: AuthRequest, res) => {
  try {
    // 1. Log initial request details
    console.log('=== Creating New Board ===');
    console.log('Request body:', req.body);
    console.log('Auth headers:', req.headers.authorization ? 'Present' : 'Missing');
    console.log('Auth user:', req.user);

    // 2. Authentication check
    if (!req.user) {
      console.log('Authentication failed: No user in request');
      return res.status(401).json({ 
        message: 'Not authenticated',
        details: 'No user found in request. Please log in again.'
      });
    }

    // 3. Input validation
    const { title, color } = req.body;
    const userId = req.user.userId;

    console.log('Parsed input:', { title, color, userId });

    if (!title) {
      console.log('Validation failed: Missing title');
      return res.status(400).json({ 
        message: 'Title is required',
        details: 'Board title cannot be empty'
      });
    }

    // 4. Database operations
    try {
      // Test database connection first
      await prisma.$connect();
      console.log('Database connection successful');

      // 4a. Verify user exists
      console.log('Checking user exists:', userId);
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true } // Only select needed fields
      });

      if (!user) {
        console.log('User not found:', userId);
        return res.status(400).json({ 
          message: 'Invalid user',
          details: 'User does not exist in the database'
        });
      }

      console.log('User found:', user.email);

      // 4b. Create board
      console.log('Creating board with data:', {
        title,
        color: color || 'blue', // Ensure we have a default color
        ownerId: userId
      });

      const newBoard = await prisma.board.create({
        data: {
          title: title.trim(),
          color: color || 'blue',
          ownerId: userId,
        },
        select: {
          id: true,
          title: true,
          color: true,
          ownerId: true
        }
      });

      console.log('Board created successfully:', newBoard);
      return res.status(201).json(newBoard);

    } catch (dbError) {
      console.error('Database operation failed:', dbError);
      console.error('Error stack:', dbError instanceof Error ? dbError.stack : 'No stack trace');
      return res.status(500).json({ 
        message: 'Database operation failed',
        error: dbError instanceof Error ? dbError.message : String(dbError)
      });
    }

  } catch (error) {
    console.error('=== Board Creation Failed ===');
    console.error('Error details:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    
    return res.status(500).json({ 
      message: 'Server error',
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// --- (READ) GET /api/boards/:boardId ---
// Gets a single, complete board (with lists and cards)
// This is the main endpoint for loading your board UI
router.get('/:boardId', async (req: AuthRequest, res) => {
  try {
    const { boardId } = req.params;
    const userId = req.user!.userId;

    const board = await prisma.board.findUnique({
      where: {
        id: boardId,
        ownerId: userId, // Security: Ensures user owns this board
      },
      include: {
        lists: {
          // Include all lists for this board
          orderBy: {
            order: 'asc', // Order lists by their 'order' field
          },
          include: {
            cards: {
              // Include all cards for each list
              orderBy: {
                order: 'asc', // Order cards by their 'order' field
              },
            },
          },
        },
      },
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    res.json(board);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- (UPDATE) PUT /api/boards/:boardId ---
// Updates a board's title
router.put('/:boardId', async (req: AuthRequest, res) => {
  try {
    const { boardId } = req.params;
    const { title } = req.body;
    const userId = req.user!.userId;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    // Try to update the board.
    // The 'where' clause ensures two things:
    // 1. The board 'id' exists.
    // 2. The 'ownerId' matches the logged-in user.
    // This prevents a user from updating another user's board.
    const updatedBoard = await prisma.board.update({
      where: {
        id: boardId,
        ownerId: userId,
      },
      data: {
        title,
      },
    });

    res.json(updatedBoard);
  } catch (error) {
    // If Prisma can't find the record, it throws an error.
    // This handles the "not found" or "not authorized" case.
    res
      .status(404)
      .json({ message: 'Board not found or user not authorized' });
  }
});

// --- (DELETE) DELETE /api/boards/:boardId ---
// Deletes a board
router.delete('/:boardId', async (req: AuthRequest, res) => {
  try {
    const { boardId } = req.params;
    const userId = req.user!.userId;

    // Same security check as UPDATE.
    // Ensures a user can only delete their own boards.
    await prisma.board.delete({
      where: {
        id: boardId,
        ownerId: userId,
      },
    });

    // When a board is deleted, Prisma (based on our schema)
    // will 'Cascade' the delete,
    // automatically deleting all its Lists and Cards.

    res.status(204).send(); // 204 No Content - standard for successful delete
  } catch (error) {
    // If Prisma can't find the record, it throws an error.
    res
      .status(404)
      .json({ message: 'Board not found or user not authorized' });
  }
});

export default router;

// --- Collaborator & Invite Endpoints ---

// Invite a user to a board (only owner can invite)
router.post('/:boardId/invite', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { boardId } = req.params;
    const { email, role } = req.body;

    if (!email) return res.status(400).json({ message: 'Email is required' });

    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) return res.status(404).json({ message: 'Board not found' });
    if (board.ownerId !== userId) return res.status(403).json({ message: 'Not authorized' });

    // create token
    const token = crypto.randomBytes(16).toString('hex');

    const invite = await prisma.invite.create({
      data: {
        boardId,
        email,
        token,
        role: role || 'member',
      },
    });

    // NOTE: send email with token in production. Here we just return token for testing.
    res.status(201).json({ invite });
  } catch (error) {
    console.error('Invite error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get collaborators and pending invites for a board
router.get('/:boardId/collaborators', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { boardId } = req.params;

    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) return res.status(404).json({ message: 'Board not found' });
    // allow owner or members to view
    const isOwner = board.ownerId === userId;
    const isMember = await prisma.boardMember.findFirst({ where: { boardId, userId } });
    if (!isOwner && !isMember) return res.status(403).json({ message: 'Not authorized' });

    const owner = await prisma.user.findUnique({ where: { id: board.ownerId }, select: { id: true, email: true, username: true } });
    const members = await prisma.boardMember.findMany({ where: { boardId }, include: { user: { select: { id: true, email: true, username: true } } } });
    const invites = await prisma.invite.findMany({ where: { boardId, status: 'pending' }, select: { id: true, email: true, role: true, createdAt: true } });

    res.json({ owner, members, invites });
  } catch (error) {
    console.error('Get collaborators error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});