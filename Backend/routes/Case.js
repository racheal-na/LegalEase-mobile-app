import express from 'express'
import { authenticateLawyerToken, authenticateToken, createCase, getLawyerCase, getUserCase, verifyClient, getLawyerStats, getLawyerNotifications, markNotificationAsRead, getUnreadNotificationCount } from '../controllers/Case.js';


const router = express.Router();


router.post('/createCase', authenticateToken, createCase);
router.get('/verifyUser', authenticateToken, verifyClient);
router.get('/getUserCase', authenticateToken, getUserCase);
router.get('/getLawyerCase', authenticateLawyerToken, getLawyerCase);
router.get('/getLawyerStats', authenticateLawyerToken, getLawyerStats);

// Notification routes
router.get('/getLawyerNotifications', authenticateLawyerToken, getLawyerNotifications);
router.put('/markNotificationAsRead/:notificationId', authenticateLawyerToken, markNotificationAsRead);
router.get('/getUnreadNotificationCount', authenticateLawyerToken, getUnreadNotificationCount);

export default router;