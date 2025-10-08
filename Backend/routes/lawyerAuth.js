import express from "express";
import { handleSignup, handleLogin, handleLogout, verifyLawyer , authenticateToken} from "../controllers/lawyerAuth.js";

const router = express.Router();

console.log('LawyerAuth router loaded successfully');

router.post('/signup', handleSignup);
router.post('/signin', handleLogin);
router.post('/login', handleLogin);
router.post('/logout', handleLogout);
router.get('/verifyUser', authenticateToken, verifyLawyer);
router.get('/verifyLawyer', authenticateToken, verifyLawyer);

export default router;