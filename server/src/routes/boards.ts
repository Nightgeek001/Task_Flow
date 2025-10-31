import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js'// Import our custom type
import prisma from '../db.js';

const router = Router();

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
    const { title } = req.body;
    const userId = req.user!.userId;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const newBoard = await prisma.board.create({
      data: {
        title,
        ownerId: userId,
      },
    });

    res.status(201).json(newBoard);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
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