"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_1 = __importDefault(require("../models/user"));
const rental_1 = __importDefault(require("../models/rental"));
const validators_1 = require("../utils/validators");
const waiverStatus_1 = require("../utils/waiverStatus");
class AuthController {
    signup(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { error } = (0, validators_1.validateSignup)(req.body);
                if (error)
                    return res.status(400).json({ success: false, message: error.details[0].message });
                const existingUser = yield user_1.default.findOne({ email: req.body.email });
                if (existingUser) {
                    return res.status(400).json({ success: false, message: 'Email already registered' });
                }
                const hashedPassword = yield bcryptjs_1.default.hash(req.body.password, 10);
                const user = new user_1.default(Object.assign(Object.assign({}, req.body), { password: hashedPassword }));
                yield user.save();
                return res.status(201).json({ success: true, message: 'User registered successfully' });
            }
            catch (err) {
                res.status(500).json({ success: false, message: err.message || 'Signup failed' });
            }
        });
    }
    login(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { error } = (0, validators_1.validateLogin)(req.body);
                if (error)
                    return res.status(400).json({ success: false, message: error.details[0].message });
                const user = yield user_1.default.findOne({ email: req.body.email });
                if (!user) {
                    return res.status(401).json({ success: false, message: 'Invalid email or password' });
                }
                const isPasswordValid = yield bcryptjs_1.default.compare(req.body.password, user.password);
                if (!isPasswordValid) {
                    return res.status(401).json({ success: false, message: 'Invalid email or password' });
                }
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(user._id));
                const token = jsonwebtoken_1.default.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
                return res.status(200).json({
                    success: true,
                    message: 'Login successful',
                    token,
                    user: {
                        id: user._id,
                        email: user.email,
                        name: user.name,
                        waiverSigned: waiverState.signed,
                        waiverSignedAt: waiverState.signedAt,
                        waiverExpiresAt: waiverState.expiresAt,
                        isAdmin: user.isAdmin || false
                    }
                });
            }
            catch (err) {
                res.status(500).json({ success: false, message: err.message || 'Login failed' });
            }
        });
    }
    getProfile(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId;
                const user = yield user_1.default.findById(userId).select('-password');
                if (!user) {
                    return res.status(404).json({ success: false, message: 'User not found' });
                }
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(user._id));
                const rentalHistory = yield rental_1.default.find({ userId }).populate('kayakId').sort({ createdAt: -1 }).limit(10);
                res.status(200).json({
                    success: true,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                        name: user.name,
                        phone: user.phone,
                        waiverSigned: waiverState.signed,
                        waiverSignedAt: waiverState.signedAt,
                        waiverExpiresAt: waiverState.expiresAt,
                        isWaiverExpired: waiverState.isExpired,
                    },
                    rentalHistory
                });
            }
            catch (err) {
                res.status(500).json({ success: false, message: err.message || 'Failed to get profile' });
            }
        });
    }
    updateProfile(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId;
                const { name, phone, username, currentPassword, newPassword } = req.body;
                if (newPassword) {
                    if (!currentPassword) {
                        return res.status(400).json({ success: false, message: 'Current password is required to change your password' });
                    }
                    if (String(newPassword).length < 6) {
                        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
                    }
                }
                // Check if username is being changed and if it's already taken
                if (username) {
                    const existingUser = yield user_1.default.findOne({ username, _id: { $ne: userId } });
                    if (existingUser) {
                        return res.status(400).json({ success: false, message: 'Username already taken' });
                    }
                }
                const existingUser = yield user_1.default.findById(userId);
                if (!existingUser) {
                    return res.status(404).json({ success: false, message: 'User not found' });
                }
                if (newPassword) {
                    const isCurrentPasswordValid = yield bcryptjs_1.default.compare(String(currentPassword), existingUser.password);
                    if (!isCurrentPasswordValid) {
                        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
                    }
                }
                const updatePayload = {
                    name: name || undefined,
                    phone: phone || undefined,
                    username: username || undefined,
                };
                if (newPassword) {
                    updatePayload.password = yield bcryptjs_1.default.hash(String(newPassword), 10);
                }
                const user = yield user_1.default.findByIdAndUpdate(userId, updatePayload, { new: true, runValidators: true }).select('-password');
                if (!user) {
                    return res.status(404).json({ success: false, message: 'User not found' });
                }
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(user._id));
                res.status(200).json({
                    success: true,
                    message: 'Profile updated successfully',
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                        name: user.name,
                        phone: user.phone,
                        waiverSigned: waiverState.signed,
                        waiverSignedAt: waiverState.signedAt,
                        waiverExpiresAt: waiverState.expiresAt,
                        isWaiverExpired: waiverState.isExpired,
                    }
                });
            }
            catch (err) {
                res.status(500).json({ success: false, message: err.message || 'Failed to update profile' });
            }
        });
    }
}
exports.default = new AuthController();
