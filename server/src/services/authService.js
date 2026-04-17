const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createToken = (user) => jwt.sign({ id: user._id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'supersecret', { expiresIn: '7d' });

exports.registerUser = async ({ name, email, password, role }) => {
  if (!name || !email || !password) {
    throw { status: 400, message: 'Name, email, and password are required.' };
  }

  const existing = await User.findOne({ email });
  if (existing) throw { status: 409, message: 'Email already exists.' };

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, role: role || 'student' });
  const token = createToken(user);

  return { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token };
};

exports.loginUser = async ({ email, password }) => {
  if (!email || !password) throw { status: 400, message: 'Email and password required.' };

  const user = await User.findOne({ email });
  if (!user) throw { status: 401, message: 'Invalid credentials.' };

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw { status: 401, message: 'Invalid credentials.' };

  const token = createToken(user);
  return { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token };
};
