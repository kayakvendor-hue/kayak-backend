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
const user_1 = __importDefault(require("../models/user"));
const waiver_1 = __importDefault(require("../models/waiver"));
const emailService_1 = __importDefault(require("../services/emailService"));
const waiverStatus_1 = require("../utils/waiverStatus");
class WaiverController {
    signWaiver(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId; // From auth middleware
                const { signature } = req.body;
                if (!signature || !String(signature).trim()) {
                    return res.status(400).json({ success: false, message: 'Signature is required' });
                }
                if (!userId) {
                    return res.status(401).json({ success: false, message: 'Not authenticated' });
                }
                const user = yield user_1.default.findByIdAndUpdate(userId, { waiverSigned: true }, { new: true });
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                yield waiver_1.default.findOneAndUpdate({ userId }, {
                    userId,
                    signature: String(signature).trim(),
                    dateSigned: new Date(),
                }, { upsert: true, new: true, runValidators: true });
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(userId));
                // Send waiver confirmation email
                yield emailService_1.default.sendWaiverConfirmation(user.email, user.name || user.username || 'User');
                res.status(200).json({
                    success: true,
                    message: 'Waiver signed successfully',
                    waiverSigned: waiverState.signed,
                    waiverSignedAt: waiverState.signedAt,
                    waiverExpiresAt: waiverState.expiresAt
                });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error signing waiver', error });
            }
        });
    }
    getWaiverStatus(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId;
                if (!userId) {
                    return res.status(401).json({ success: false, message: 'Not authenticated' });
                }
                const user = yield user_1.default.findById(userId).select('waiverSigned');
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(userId));
                res.status(200).json({
                    success: true,
                    waiverSigned: waiverState.signed,
                    waiverSignedAt: waiverState.signedAt,
                    waiverExpiresAt: waiverState.expiresAt,
                    isWaiverExpired: waiverState.isExpired,
                });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error retrieving waiver status', error });
            }
        });
    }
}
exports.default = new WaiverController();
