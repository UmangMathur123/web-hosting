import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

dotenv.config();

// --- Initialize Firebase Admin SDK ---
if (process.env.FIREBASE_PROJECT_ID) {
  try {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace literal \n with actual newline characters
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
    console.log('Firebase Admin Initialized Successfully');
  } catch (error) {
    console.error('Firebase initialization error:', error);
  }
} else {
  console.warn('⚠️ FIREBASE_PROJECT_ID is missing. Firestore will not work until configured in .env');
}

const db = getApps().length > 0 ? getFirestore() : null;

const app = express();
app.use(cors());
app.use(express.json());

// --- Health Endpoint for cron-job.org ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Configure Cloudinary ---
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: { folder: 'apexio_uploads', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'] }
});
const upload = multer({ storage: storage });

// --- EmailJS Helper Function ---
async function sendEmailJS(templateId, templateParams) {
  const { EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !templateId || !EMAILJS_PUBLIC_KEY) {
    console.warn('⚠️ EmailJS not configured in .env. Skipping email send.');
    return false;
  }

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: templateId,
        user_id: EMAILJS_PUBLIC_KEY,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: templateParams
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`EmailJS Error: ${errorText}`);
    }
    return true;
  } catch (error) {
    console.error('EmailJS request failed:', error);
    return false;
  }
}

// --- OTP Endpoints ---
app.post('/api/auth/send-otp', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  // 5 minutes from now
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  try {
    // Save to Firestore
    await db.collection('otps').doc(email).set({
      otp,
      expiresAt
    });

    // Send via EmailJS
    const emailSent = await sendEmailJS(process.env.EMAILJS_TEMPLATE_ID_OTP, {
      email: email,
      otp_code: otp
    });

    if (emailSent) {
      res.json({ success: true, message: 'OTP sent to email' });
    } else {
      res.status(500).json({ error: 'Failed to send email. Check EmailJS configuration.' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'Email and OTP required' });

  try {
    const doc = await db.collection('otps').doc(email).get();
    if (!doc.exists) return res.status(400).json({ error: 'No OTP found for this email' });

    const data = doc.data();
    if (data.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    if (data.expiresAt.toDate() < new Date()) {
      await db.collection('otps').doc(email).delete(); // Clean up expired
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Success! Clean up used OTP
    await db.collection('otps').doc(email).delete();
    res.json({ success: true, message: 'OTP verified successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Auth Endpoints ---
app.post('/api/auth/signup', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });

  try {
    // Check if email already exists
    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('email', '==', email).get();
    if (!snapshot.empty) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const newUser = {
      name,
      email,
      password, // In a production app, we would hash this!
      role: 'user',
      createdAt: FieldValue.serverTimestamp()
    };
    
    const docRef = await usersRef.add(newUser);
    res.json({ success: true, user: { id: docRef.id, name, email, role: 'user' } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { email, password } = req.body;
  
  try {
    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('email', '==', email).where('password', '==', password).get();
    
    if (snapshot.empty) {
      // Hardcode admin logic if not in DB yet (for testing)
      if (email === 'admin@webhosting.com' && password === 'admin123') {
        return res.json({ success: true, user: { id: 'admin_id', name: 'Admin', email, role: 'admin' } });
      }
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const doc = snapshot.docs[0];
    res.json({ success: true, user: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/:userId', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  try {
    const doc = await db.collection('users').doc(req.params.userId).get();
    if (!doc.exists) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user: { id: doc.id, ...doc.data() } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Cloudinary Upload Endpoints ---
app.post('/api/upload-image', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  res.json({ success: true, url: req.file.path });
});

app.post('/api/users/:userId/profile-pic', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { userId } = req.params;
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'Missing image URL' });
  
  try {
    await db.collection('users').doc(userId).update({ profilePic: url });
    res.json({ success: true, url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Plans Endpoints ---
app.post('/api/plans/submit', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { userId, planName, price } = req.body;
  if (!userId || !planName || !price) return res.status(400).json({ error: 'Missing required fields' });
  
  try {
    const plansRef = db.collection('plans');
    const snapshot = await plansRef.where('userId', '==', userId).get();
    
    if (!snapshot.empty) {
      const docId = snapshot.docs[0].id;
      await plansRef.doc(docId).update({ planName, price, status: 'pending' });
    } else {
      await plansRef.add({
        userId,
        planName,
        price,
        status: 'pending',
        createdAt: FieldValue.serverTimestamp()
      });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/:userId/plan', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  try {
    const snapshot = await db.collection('plans').where('userId', '==', req.params.userId).get();
    if (snapshot.empty) return res.json({ success: true, plan: null });
    res.json({ success: true, plan: { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Queries (Contact Us) Endpoints ---
app.post('/api/queries/submit', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, Email, and Message are required' });
  
  try {
    await db.collection('queries').add({
      name, email, subject, message,
      createdAt: FieldValue.serverTimestamp()
    });

    // Send Auto-reply via EmailJS (doesn't block the response)
    sendEmailJS(process.env.EMAILJS_TEMPLATE_ID_REPLY, {
      to_name: name,
      to_email: email,
      subject: subject || 'Contact Form Submission',
      message: message
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Admin Endpoints ---
app.get('/api/admin/users', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  try {
    // To do SQL LEFT JOIN in Firestore, we fetch both and merge them in Node
    const usersSnap = await db.collection('users').where('role', '!=', 'admin').get();
    const plansSnap = await db.collection('plans').get();
    
    const plansByUserId = {};
    plansSnap.forEach(doc => {
      plansByUserId[doc.data().userId] = { id: doc.id, ...doc.data() };
    });

    const users = [];
    usersSnap.forEach(doc => {
      const u = doc.data();
      const p = plansByUserId[doc.id] || {};
      users.push({
        id: doc.id,
        name: u.name,
        email: u.email,
        password: u.password,
        planName: p.planName || null,
        price: p.price || null,
        status: p.status || null,
        planId: p.id || null
      });
    });

    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/queries', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  try {
    const snapshot = await db.collection('queries').orderBy('createdAt', 'desc').get();
    const queries = [];
    snapshot.forEach(doc => {
      queries.push({ id: doc.id, ...doc.data() });
    });
    res.json({ queries });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/approve', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { planId } = req.body;
  try {
    await db.collection('plans').doc(planId).update({ status: 'active' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/reject', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not connected' });
  const { planId } = req.body;
  try {
    await db.collection('plans').doc(planId).update({ status: 'rejected' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on port ${PORT}`);
});

// Force event loop to stay alive (useful for local Windows testing)
setInterval(() => {}, 1000 * 60 * 60);
