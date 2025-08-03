// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const bcrypt = require('bcrypt');
// const jwt = require('jsonwebtoken');

// require('dotenv').config();

// const app = express();
// //const PORT = 5000;
// //const JWT_SECRET = 'your_jwt_secret_key';

// app.use(express.json());
// app.use(cors());

// // Connect to MongoDB/
// // mongoose.connect('mongodb://localhost:27017/mern_auth', {
// //   useNewUrlParser: true,
// //   useUnifiedTopology: true,
// // });
// const PORT = process.env.PORT || 5000;
// const JWT_SECRET = process.env.JWT_SECRET;
// mongoose.connect(process.env.MONGO_URI, {
//   useNewUrlParser: true,
//   useUnifiedTopology: true,
// });


// // User Schema
// const userSchema = new mongoose.Schema({
//   email: String,
//   password: String,
// });

// const User = mongoose.model('User', userSchema);

// // Register API
// app.post('/api/register', async (req, res) => {
//   const { email, password } = req.body;
//   const userExist = await User.findOne({ email });

//   if (userExist) return res.status(400).json({ error: 'User already exists' });

//   const hashedPassword = await bcrypt.hash(password, 10);
//   const user = new User({ email, password: hashedPassword });
//   await user.save();

//   res.status(201).json({ message: 'User registered successfully' });
// });

// // Login API
// app.post('/api/login', async (req, res) => {
//   const { email, password } = req.body;
//   const user = await User.findOne({ email });

//   if (!user) return res.status(401).json({ error: 'Invalid email or password' });

//   const isMatch = await bcrypt.compare(password, user.password);
//   if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });

//   const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, {
//     expiresIn: '1d',
//   });

//   res.json({ token, email: user.email });
// });

// // Protected route example
// app.get('/api/profile', async (req, res) => {
//   const auth = req.headers.authorization;
//   if (!auth) return res.status(401).json({ error: 'No token' });

//   try {
//     const decoded = jwt.verify(auth.split(' ')[1], JWT_SECRET);
//     res.json({ message: 'Protected content', user: decoded });
//   } catch (err) {
//     res.status(401).json({ error: 'Invalid token' });
//   }
// });

// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
// });
// index.js (or server.js)
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const MONGO_URI = process.env.MONGO_URI;

// Middlewares
app.use(cors());
app.use(express.json());

// --------- MONGOOSE MODELS -------------

// User Model
const userSchema = new mongoose.Schema({
  userFirstname: String,
  userLastname: String,
  email: { type: String, unique: true, required: true },
  password: String,
});
const User = mongoose.model('User', userSchema);

// Purchase Order Model
const purchaseSchema = new mongoose.Schema({
  email: { type: String, required: true },
  items: [{
    itemname: String,
    prices: Number,
    quantity: Number,
    subtotal: Number,
  }],
  totalAmount: Number,
  createdDate: { type: Date, default: Date.now },
});
const PurchaseOrder = mongoose.model('Purchase', purchaseSchema);

// Add other models (e.g., for orders) as needed

// --------- AUTH MIDDLEWARE -------------

const blacklistedTokens = new Set();

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Token missing' });
  if (blacklistedTokens.has(token)) return res.status(401).json({ message: 'Token revoked' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
}

// --------- ROUTES -------------

// Register
app.post('/api/register', async (req, res) => {
  const { userFirstname, userLastname, email, password } = req.body;
  if (!userFirstname || !userLastname || !email || !password)
    return res.status(400).json({ message: 'All fields required' });

  const userExist = await User.findOne({ email });
  if (userExist) return res.status(409).json({ message: 'Email already registered.' });

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = new User({ userFirstname, userLastname, email, password: hashedPassword });
  await user.save();

  res.status(201).json({ message: 'User registered successfully' });
});

// Login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: 'Incorrect email or password.' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ message: 'Incorrect email or password.' });

  const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
  res.status(200).json({
    message: 'Login successful',
    token,
    user: { id: user._id, email: user.email, userFirstname: user.userFirstname, userLastname: user.userLastname },
  });
});

// Example Protected Route
app.get('/api/profile', authenticateToken, (req, res) => {
  res.json({ message: 'Protected content', user: req.user });
});

// Purchase Order Endpoint (PROTECTED)
app.post('/api/purchaseorders', authenticateToken, async (req, res) => {
  const email = req.user.email;
  const { items, totalAmount } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0 || !totalAmount)
    return res.status(400).json({ message: 'Invalid order data.' });

  const newOrder = new PurchaseOrder({ email, items, totalAmount, createdDate: new Date() });
  await newOrder.save();

  res.status(201).json(newOrder);
});

// List All Purchase Orders (optionally protected)
app.get('/api/purchaseorders', authenticateToken, async (req, res) => {
  const orders = await PurchaseOrder.find({ email: req.user.email });
  res.json(orders);
});

// Logout (JWT token blacklist)
app.post('/api/logout', authenticateToken, (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token) blacklistedTokens.add(token);
  res.json({ message: 'Logged out successfully' });
});

// ... add any more endpoints as needed ...

// --------- DB CONNECTION & BOOTSTRAP ----------

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
