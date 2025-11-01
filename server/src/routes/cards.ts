import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import prisma from '../db.js';

// Type imports from Prisma
import { Card, User, List, Board, BoardMember } from '@prisma/client';

const router = Router();

// Extended types for Prisma includes
type CardWithRelations = Card & {
  list: List & {
    board: Board & {
      members: BoardMember[];
      owner: User;
    };
  };
  assignees: User[];
};

// --- Public-ish routes (literal paths first) ---
// Get all cards assigned to the current user
router.get('/assigned', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;

    const assignedCards = await prisma.card.findMany({
      where: {
        assignees: {
          some: {
            id: userId
          }
        }
      },
      include: {
        list: {
          select: {
            title: true,
            board: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      },
      orderBy: [
        {
          dueDate: 'asc'
        },
        {
          createdAt: 'desc'
        }
      ]
    });

    res.json(assignedCards);
  } catch (error) {
    console.error('Error fetching assigned cards:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get assignees for a card
router.get('/:cardId/assignees', async (req: AuthRequest, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user!.userId;

    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        list: {
          include: {
            board: {
              include: {
                members: true,
                owner: true
              }
            }
          }
        },
        assignees: {
          select: {
            id: true,
            email: true,
            username: true
          }
        }
      }
    });

    if (!card) return res.status(404).json({ message: 'Card not found' });

    // Check if user has access to this card's board
    const board = card.list.board;
    const isMember = board.members.some((m: { userId: string }) => m.userId === userId);
    const isOwner = board.owner.id === userId;
    if (!isOwner && !isMember) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(card.assignees);
  } catch (error) {
    console.error('Error getting card assignees:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update card assignees
router.post('/:cardId/assignees', async (req: AuthRequest, res) => {
  try {
    const { cardId } = req.params;
    const { userIds } = req.body;
    const userId = req.user!.userId;

    // Input validation
    if (!Array.isArray(userIds)) {
      return res.status(400).json({ 
        message: 'Invalid input format',
        error: 'userIds must be an array of user IDs',
        received: typeof userIds
      });
    }

    if (userIds.some(id => typeof id !== 'string')) {
      return res.status(400).json({
        message: 'Invalid user ID format',
        error: 'All userIds must be strings',
        received: userIds.map(id => typeof id)
      });
    }

    // First verify user has access to this card's board
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        list: {
          include: {
            board: {
              include: {
                members: true,
                owner: {
                  select: {
                    id: true,
                    email: true,
                    username: true
                  }
                }
              }
            }
          }
        },
        assignees: {
          select: {
            id: true,
            email: true,
            username: true
          }
        }
      }
    });

    if (!card) return res.status(404).json({ message: 'Card not found' });

    const board = (card as CardWithRelations).list.board;
    const isMember = board.members.some((m: BoardMember) => m.userId === userId);
    const isOwner = board.owner.id === userId;
    if (!isOwner && !isMember) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Verify all assigned users are board members
    const boardMemberIds = [
      board.owner.id,
      ...board.members.map((m: { userId: string }) => m.userId)
    ];
    const invalidUserIds = userIds.filter((id: string) => !boardMemberIds.includes(id));
    if (invalidUserIds.length > 0) {
      return res.status(400).json({ 
        message: 'Some users are not board members',
        invalidUserIds 
      });
    }

    // Update assignees (replace with provided set)
    const updatedCard = await prisma.card.update({
      where: { id: cardId },
      data: {
        assignees: {
          set: userIds.map(id => ({ id }))
        }
      },
      include: {
        assignees: {
          select: {
            id: true,
            email: true,
            username: true
          }
        }
      }
    });

    res.json(updatedCard.assignees);
  } catch (error) {
    console.error('Error updating card assignees:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Update card status
// Remove a single assignee from a card
router.delete('/:cardId/assignees/:userId', async (req: AuthRequest, res) => {
  try {
    const { cardId, userId: assigneeId } = req.params;
    const userId = req.user!.userId;

    // First verify user has access to this card's board
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        list: {
          include: {
            board: {
              include: {
                members: true,
                owner: true
              }
            }
          }
        },
        assignees: true
      }
    });

    if (!card) return res.status(404).json({ message: 'Card not found' });

    // Check authorization
    const board = card.list.board;
    const isMember = board.members.some((m: { userId: string }) => m.userId === userId);
    const isOwner = board.owner.id === userId;
    if (!isOwner && !isMember) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Verify user is assigned to the card
    const isAssigned = card.assignees.some(a => a.id === assigneeId);
    if (!isAssigned) {
      return res.status(400).json({ message: 'User is not assigned to this card' });
    }

    // Remove the assignee
    const updatedCard = await prisma.card.update({
      where: { id: cardId },
      data: {
        assignees: {
          disconnect: [{ id: assigneeId }]
        }
      },
      include: {
        assignees: {
          select: {
            id: true,
            email: true,
            username: true
          }
        }
      }
    });

    res.json(updatedCard.assignees);
  } catch (error) {
    console.error('Error removing card assignee:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:cardId/status', async (req: AuthRequest, res) => {
  try {
    const { cardId } = req.params;
    const { status } = req.body as { status: string };
    const userId = req.user!.userId;

    // Validate status value
    const validStatuses = ['todo', 'in-progress', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        message: 'Invalid status value', 
        validValues: validStatuses 
      });
    }

    // Verify user is assigned to the card
    const card = await prisma.card.findFirst({
      where: {
        id: cardId,
        assignees: {
          some: {
            id: userId
          }
        }
      }
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found or not assigned to user' });
    }

    // Update the status
    const updatedCard = await prisma.card.update({
      where: { id: cardId },
      data: { status },
      include: {
        list: {
          select: {
            title: true,
            board: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      }
    });

    res.json(updatedCard);
  } catch (error) {
    console.error('Error updating card status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;