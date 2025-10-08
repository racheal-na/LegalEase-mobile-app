import express from 'express'
import { authenticateToken, handleLogin, handleLogout, handleSignup, verifyClient } from '../controllers/clientAuth.js';
const router = express.Router();


router.post('/signup', handleSignup);
router.post('/signin', handleLogin); // Changed from /login to /signin
router.post('/login', handleLogin); // Keep both for compatibility
router.get('/verifyUser', authenticateToken, verifyClient);
router.post('/logout', handleLogout); // Changed from GET to POST
export default router;