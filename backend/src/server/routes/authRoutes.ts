import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import { readDB, writeDB, addAuditLog, User } from '../db.js';
import { generateToken, authenticateToken, AuthenticatedRequest } from '../auth.js';

export const authRouter = express.Router();

// POST /api/auth/login
authRouter.post('/login', async (req, res): Promise<void> => {
  try {
    const { phoneNumber, password } = req.body;

    if (!phoneNumber || !password) {
      res.status(400).json({ error: 'Phone number and password are required.' });
      return;
    }

    const cleanPhone = String(phoneNumber).trim();
    const db = readDB();
    const user = db.users.find((u) => u.phoneNumber === cleanPhone);

    if (!user) {
      res.status(401).json({ error: 'Invalid phone number or password.' });
      return;
    }

    if (user.status !== 'ACTIVE') {
      res.status(403).json({
        error: 'This account has been deactivated. Please contact a club administrator.',
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid phone number or password.' });
      return;
    }

    const token = generateToken(user);

    addAuditLog('LOGIN', { id: user.id, name: user.fullName, role: user.role }, `User logged in from phone ${user.phoneNumber}`);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        fullName: user.fullName,
        role: user.role,
        status: user.status,
        memberId: user.memberId,
        joinDate: user.joinDate,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// GET /api/auth/me
authRouter.get('/me', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  const db = readDB();
  const user = db.users.find((u) => u.id === req.user?.userId);

  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      phoneNumber: user.phoneNumber,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      memberId: user.memberId,
      joinDate: user.joinDate,
      createdAt: user.createdAt,
    },
  });
});

// POST /api/auth/change-password
authRouter.post('/change-password', authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current password and new password are required.' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters long.' });
      return;
    }

    const db = readDB();
    const userIndex = db.users.findIndex((u) => u.id === req.user?.userId);

    if (userIndex === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const user = db.users[userIndex];
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ error: 'Incorrect current password.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(newPassword, salt);

    db.users[userIndex].passwordHash = newHash;
    db.users[userIndex].updatedAt = new Date().toISOString();

    writeDB(db);

    addAuditLog(
      'PASSWORD_CHANGED',
      { id: user.id, name: user.fullName, role: user.role },
      `Password was updated by user`
    );

    res.json({ message: 'Password updated successfully.' });
  } catch (err: any) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});
