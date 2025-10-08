import express from 'express'
import { authenticateToken, handleCreateProfile, getProfileById , getProfile, updateProfile} from '../controllers/lawyerProfile.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Configure multer for image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profiles';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

router.post('/createProfile',authenticateToken, handleCreateProfile);
router.get('/getProfileById/:id', getProfileById);
router.get('/getProfile', getProfile);
router.put('/updateProfile', authenticateToken, updateProfile);

// Image upload endpoint (traditional FormData)
router.post('/uploadProfileImage', authenticateToken, upload.single('profileImage'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: false, message: 'No file uploaded' });
    }

    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/profiles/${req.file.filename}`;

    res.json({
      status: true,
      message: 'Profile image uploaded successfully',
      imageUrl: imageUrl,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ status: false, message: 'Failed to upload image' });
  }
});

// Base64 image upload endpoint (for web compatibility)
router.post('/uploadProfileImageBase64', authenticateToken, (req, res) => {
  try {
    const { imageData, fileName, fileType, fileSize } = req.body;

    if (!imageData || !fileName) {
      return res.status(400).json({ status: false, message: 'Missing image data or filename' });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(fileType)) {
      return res.status(400).json({ status: false, message: 'Invalid file type. Only JPEG, PNG, and GIF are allowed.' });
    }

    // Validate file size (5MB limit)
    if (fileSize && fileSize > 5 * 1024 * 1024) {
      return res.status(400).json({ status: false, message: 'File too large. Maximum size is 5MB.' });
    }

    // Extract base64 data (remove data:image/jpeg;base64, prefix)
    const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, '');

    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = fileType.split('/')[1]; // Extract extension from mime type
    const filename = `profile-${uniqueSuffix}.${extension}`;

    // Ensure upload directory exists
    const uploadDir = 'uploads/profiles';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Convert base64 to buffer and save file
    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/profiles/${filename}`;

    console.log('✅ Base64 image uploaded successfully:', filename);

    res.json({
      status: true,
      message: 'Profile image uploaded successfully',
      imageUrl: imageUrl,
      filename: filename
    });
  } catch (error) {
    console.error('Base64 image upload error:', error);
    res.status(500).json({ status: false, message: 'Failed to upload image' });
  }
});

export default router;