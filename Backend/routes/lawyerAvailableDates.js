import express from 'express';
import { authenticateToken, getAvailableDates, getAvailableDatesForUser, setAvailableDate, deleteAvailableDate } from '../controllers/availableDates.js';


const router = express.Router();

router.post('/setAvailableDate',authenticateToken, setAvailableDate);
router.get('/getAvailableDate',authenticateToken,  getAvailableDates);
router.get('/getAvailableDateForUser', getAvailableDatesForUser);
router.delete('/deleteAvailableDate/:id', authenticateToken, deleteAvailableDate);

// Add update route for completeness (though mobile app currently uses delete+create)
router.put('/updateAvailableDate', authenticateToken, (req, res) => {
  // For now, just return a not implemented response
  res.status(501).json({ message: 'Update functionality not implemented. Use delete and create instead.' });
});

export default router;
