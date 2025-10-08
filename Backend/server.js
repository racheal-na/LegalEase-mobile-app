import express from "express"
import dotenv from 'dotenv'
import cookieParser from "cookie-parser";
import { connectDB } from "./config/connectDB.js";
import cors from 'cors'
import LawyerAuthRouter from './routes/lawyerAuth.js'
import LawyerProfileRouter from './routes/lawyerProfile.js'
import ClientAuthRouter from './routes/clientAuth.js'
import AvailableDate from './routes/lawyerAvailableDates.js'
import CasesRouter from './routes/Case.js'
dotenv.config();
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:5173",
      "http://localhost:19006",
      "http://192.168.100.180:8081",
      "http://192.168.100.180:8082",
      "exp://192.168.100.180:8081",
      "exp://192.168.100.180:8082",
      "http://192.168.8.100:5001",
      "http://localhost:8081",
      "http://localhost:8082",
      "http://localhost:8080",
      "http://127.0.0.1:8081",
      "http://127.0.0.1:8082",
      "http://0.0.0.0:8081",
      "http://0.0.0.0:8082",
      "http://192.168.8.100:8081",
      "http://192.168.8.100:8082",
      "http://192.168.8.100:8080"
    ];

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With']
}));

// Serve static files for profile images
app.use('/uploads', express.static('uploads'));

// Handle 404 for uploads
app.use('/uploads', (req, res, next) => {
  // If the file doesn't exist, return 404
  if (req.method === 'GET') {
    res.status(404).json({ error: 'Image not found' });
  } else {
    next();
  }
});
app.use('/lawyerAuth', LawyerAuthRouter)
app.use('/lawyerProfile', LawyerProfileRouter)
app.use('/clientAuth', ClientAuthRouter)
app.use('/availableDate', AvailableDate)
app.use('/cases', CasesRouter)
const port = process.env.PORT || 5001;
const host = '0.0.0.0'; // Allow connections from any IP
connectDB().then(() => {
    app.listen(port, host, ()=>{
    console.log("Server started on port: ", port);
    console.log("Server accessible at: http://localhost:" + port);
    console.log("Server accessible at: http://192.168.8.100:" + port);
})}  )
