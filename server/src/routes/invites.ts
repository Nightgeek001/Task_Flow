import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import prisma from '../db.js';

const router = Router();

// Accept an invite using a token
router.post('/accept', async (req: AuthRequest, res) => {
  try {
    const { token } = req.body;
    const userId = req.user!.userId;

    if (!token) return res.status(400).json({ message: 'Token is required' });

    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite || invite.status !== 'pending') return res.status(404).json({ message: 'Invite not found or already used' });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Ensure the invite email matches the accepting user's email
    if (user.email !== invite.email) return res.status(403).json({ message: 'Invite email does not match authenticated user' });

    // Create membership
    await prisma.boardMember.create({
      data: {
        boardId: invite.boardId,
        userId: user.id,
        role: invite.role,
      },
    });

    // Mark invite as accepted
    await prisma.invite.update({ where: { id: invite.id }, data: { status: 'accepted' } });

    res.json({ message: 'Invite accepted' });
  } catch (error) {
    console.error('Accept invite error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
