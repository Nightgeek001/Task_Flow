import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import prisma from '../db.js';
import { Prisma } from '@prisma/client';

const router = Router();

// --- 1. LIST CRUD OPERATIONS ---

// POST /api/columns/:boardId
// Creates a new List on a specific Board.
router.post('/:boardId', async (req: AuthRequest, res) => {
  try {
    const { boardId } = req.params;
    const { title } = req.body;
    const userId = req.user!.userId;

    // 1. Validate the user owns the board (by fetching it)
    const board = await prisma.board.findUnique({
      where: { id: boardId, ownerId: userId },
    });
    if (!board) {
      return res.status(404).json({ message: 'Board not found or unauthorized' });
    }

    // 2. Determine the order (The new list goes to the end)
    const lastList = await prisma.list.findFirst({
      where: { boardId },
      orderBy: { order: 'desc' },
    });
    const newOrder = lastList ? lastList.order + 1 : 0;

    // 3. Create the list
    const newList = await prisma.list.create({
      data: {
        title,
        boardId,
        order: newOrder,
      },
    });

    res.status(201).json(newList);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/columns/:listId
// Updates a List's title.
router.put('/:listId', async (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;
    const { title } = req.body;
    const userId = req.user!.userId;

    const updatedList = await prisma.list.update({
      where: {
        id: listId,
        // Ensure user owns the list's board before updating
        board: { ownerId: userId },
      },
      data: { title },
    });

    res.json(updatedList);
  } catch (error) {
    res.status(404).json({ message: 'List not found or user not authorized' });
  }
});

// DELETE /api/columns/:listId
// Deletes a List and all its Cards (due to schema cascade).
router.delete('/:listId', async (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user!.userId;

    await prisma.list.delete({
      where: {
        id: listId,
        board: { ownerId: userId },
      },
    });

    res.status(204).send();
  } catch (error) {
    res.status(404).json({ message: 'List not found or user not authorized' });
  }
});

// --- 2. CARD CRUD OPERATIONS ---

// POST /api/columns/:listId/cards
// Creates a new Card in a specific List.
router.post('/:listId/cards', async (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;
    const { title, description } = req.body;
    const userId = req.user!.userId;

    // 1. Verify access (user owns the list's board)
    const list = await prisma.list.findUnique({
      where: { id: listId, board: { ownerId: userId } },
    });
    if (!list) {
      return res.status(404).json({ message: 'List not found or unauthorized' });
    }

    // 2. Determine the order (New card goes to the end)
    const lastCard = await prisma.card.findFirst({
      where: { listId },
      orderBy: { order: 'desc' },
    });
    const newOrder = lastCard ? lastCard.order + 1 : 0;

    // 3. Create the card
    const newCard = await prisma.card.create({
      data: {
        title,
        description,
        listId,
        order: newOrder,
      },
    });

    res.status(201).json(newCard);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/columns/cards/:cardId
// Updates a Card's title or description.
router.put('/cards/:cardId', async (req: AuthRequest, res) => {
  try {
    const { cardId } = req.params;
    const { title, description } = req.body;
    const userId = req.user!.userId;

    const updatedCard = await prisma.card.update({
      where: {
        id: cardId,
        list: { board: { ownerId: userId } }, // Check ownership through List -> Board
      },
      data: {
        title,
        description,
      },
    });

    res.json(updatedCard);
  } catch (error) {
    res.status(404).json({ message: 'Card not found or user not authorized' });
  }
});

// DELETE /api/columns/cards/:cardId
// Deletes a Card.
router.delete('/cards/:cardId', async (req: AuthRequest, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user!.userId;

    await prisma.card.delete({
      where: {
        id: cardId,
        list: { board: { ownerId: userId } },
      },
    });

    res.status(204).send();
  } catch (error) {
    res.status(404).json({ message: 'Card not found or user not authorized' });
  }
});

// --- 3. DRAG AND DROP / MOVEMENT API ---

// PUT /api/columns/cards/move
// Handles movement between lists OR reordering within a single list.
router.put('/cards/move', async (req: AuthRequest, res) => {
    try {
        const userId = req.user!.userId;
        const { cardId, sourceListId, destinationListId, newOrder } = req.body;

        // Basic validation
        if (!cardId || !sourceListId || !destinationListId || newOrder === undefined) {
            return res.status(400).json({ message: 'Missing movement parameters' });
        }

        // 1. Verify card and list ownership (check against a single card)
        const card = await prisma.card.findUnique({
            where: {
                id: cardId,
                list: { board: { ownerId: userId } },
            },
        });
        if (!card) {
            return res.status(404).json({ message: 'Card not found or unauthorized' });
        }
        
        const oldOrder = card.order;
        const isSameList = sourceListId === destinationListId;

        // Start a Prisma transaction to ensure atomicity
        await prisma.$transaction(async (tx) => {
            if (isSameList) {
                // Case A: Moving within the same list (Re-ordering)
                
                // 1. Shift all cards between the old and new order
                if (newOrder < oldOrder) {
                    // Moving card UP (Decrement order for cards between newOrder and oldOrder)
                    await tx.card.updateMany({
                        where: {
                            listId: sourceListId,
                            order: { gte: newOrder, lt: oldOrder },
                            id: { not: cardId },
                        },
                        data: { order: { increment: 1 } },
                    });
                } else if (newOrder > oldOrder) {
                    // Moving card DOWN (Increment order for cards between oldOrder and newOrder)
                    await tx.card.updateMany({
                        where: {
                            listId: sourceListId,
                            order: { gt: oldOrder, lte: newOrder },
                            id: { not: cardId },
                        },
                        data: { order: { decrement: 1 } },
                    });
                }
            } else {
                // Case B: Moving to a different list

                // 1. Close the gap in the source list (decrement order for cards below the old card)
                await tx.card.updateMany({
                    where: {
                        listId: sourceListId,
                        order: { gt: oldOrder },
                    },
                    data: { order: { decrement: 1 } },
                });

                // 2. Open a gap in the destination list (increment order for cards at or below newOrder)
                await tx.card.updateMany({
                    where: {
                        listId: destinationListId,
                        order: { gte: newOrder },
                    },
                    data: { order: { increment: 1 } },
                });
            }

            // 3. Update the moved card's listId and final order
            const updatedCard = await tx.card.update({
                where: { id: cardId },
                data: {
                    listId: destinationListId,
                    order: newOrder,
                },
            });

            res.json(updatedCard);
        });
    } catch (error) {
        // P2025 is Prisma's "Not Found" error, often happens if one of the sub-queries fails.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            return res.status(404).json({ message: 'Movement failed: Card, source, or destination list not found.' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error during card movement' });
    }
});

export default router;