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
const crypto_1 = __importDefault(require("crypto"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const user_1 = __importDefault(require("../models/user"));
const emailService_1 = __importDefault(require("../services/emailService"));
class PasswordResetController {
    // Request password reset - sends email with reset link
    requestReset(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { email } = req.body;
                if (!email) {
                    res.status(400).json({ success: false, message: 'Email is required' });
                    return;
                }
                // Find user by email
                const user = yield user_1.default.findOne({ email: email.toLowerCase() });
                if (!user) {
                    // Don't reveal if email exists or not for security
                    res.status(200).json({
                        success: true,
                        message: 'If that email exists, a password reset link has been sent.'
                    });
                    return;
                }
                // Generate reset token
                const resetToken = crypto_1.default.randomBytes(32).toString('hex');
                const hashedToken = crypto_1.default.createHash('sha256').update(resetToken).digest('hex');
                // Save hashed token and expiration (1 hour from now)
                user.resetPasswordToken = hashedToken;
                user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour
                yield user.save();
                // Create reset URL
                const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
                // Send email
                try {
                    yield emailService_1.default.sendPasswordResetEmail(user.email, user.name || user.username || 'User', resetUrl);
                    console.log(`📧 Password reset email sent to ${user.email}`);
                    res.status(200).json({
                        success: true,
                        message: 'If that email exists, a password reset link has been sent.'
                    });
                }
                catch (emailError) {
                    console.error('Error sending password reset email:', emailError);
                    // Clear the reset token if email fails
                    user.resetPasswordToken = undefined;
                    user.resetPasswordExpires = undefined;
                    yield user.save();
                    res.status(500).json({
                        success: false,
                        message: 'Error sending password reset email. Please try again.'
                    });
                }
            }
            catch (error) {
                console.error('Error in requestReset:', error);
                res.status(500).json({ success: false, message: 'Server error. Please try again.' });
            }
        });
    }
    // Verify reset token
    verifyResetToken(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { token } = req.params;
                if (!token) {
                    res.status(400).json({ success: false, message: 'Invalid reset token' });
                    return;
                }
                // Hash the token to compare with stored hash
                const hashedToken = crypto_1.default.createHash('sha256').update(token).digest('hex');
                // Find user with valid token
                const user = yield user_1.default.findOne({
                    resetPasswordToken: hashedToken,
                    resetPasswordExpires: { $gt: Date.now() }
                });
                if (!user) {
                    res.status(400).json({
                        success: false,
                        message: 'Invalid or expired reset token'
                    });
                    return;
                }
                res.status(200).json({
                    success: true,
                    message: 'Valid reset token',
                    email: user.email
                });
            }
            catch (error) {
                console.error('Error in verifyResetToken:', error);
                res.status(500).json({ success: false, message: 'Server error. Please try again.' });
            }
        });
    }
    // Reset password with token
    resetPassword(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { token } = req.params;
                const { password } = req.body;
                if (!token || !password) {
                    res.status(400).json({
                        success: false,
                        message: 'Token and new password are required'
                    });
                    return;
                }
                if (password.length < 6) {
                    res.status(400).json({
                        success: false,
                        message: 'Password must be at least 6 characters'
                    });
                    return;
                }
                // Hash the token to compare with stored hash
                const hashedToken = crypto_1.default.createHash('sha256').update(token).digest('hex');
                // Find user with valid token
                const user = yield user_1.default.findOne({
                    resetPasswordToken: hashedToken,
                    resetPasswordExpires: { $gt: Date.now() }
                });
                if (!user) {
                    res.status(400).json({
                        success: false,
                        message: 'Invalid or expired reset token'
                    });
                    return;
                }
                // Hash new password
                const hashedPassword = yield bcrypt_1.default.hash(password, 10);
                // Update password and clear reset token
                user.password = hashedPassword;
                user.resetPasswordToken = undefined;
                user.resetPasswordExpires = undefined;
                yield user.save();
                console.log(`🔐 Password reset successful for ${user.email}`);
                res.status(200).json({
                    success: true,
                    message: 'Password has been reset successfully. You can now log in with your new password.'
                });
            }
            catch (error) {
                console.error('Error in resetPassword:', error);
                res.status(500).json({ success: false, message: 'Server error. Please try again.' });
            }
        });
    }
}
exports.default = new PasswordResetController();
