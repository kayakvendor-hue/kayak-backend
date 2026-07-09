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
const rental_1 = __importDefault(require("../models/rental"));
const kayak_1 = __importDefault(require("../models/kayak"));
const user_1 = __importDefault(require("../models/user"));
const ttlockService_1 = __importDefault(require("../services/ttlockService"));
const emailService_1 = __importDefault(require("../services/emailService"));
const smsService_1 = __importDefault(require("../services/smsService"));
const paymentService_1 = __importDefault(require("../services/paymentService"));
const imageUpload_1 = require("../utils/imageUpload");
const waiverStatus_1 = require("../utils/waiverStatus");
// Tiered pricing structure with discounts
const PRICING_TIERS = {
    1: 10, // 1 hour: $10
    2: 18, // 2 hours: $18 (10% discount)
    4: 32, // 4 hours: $32 (20% discount)
    8: 50 // 8 hours: $50 (38% discount)
};
function calculateRentalAmount(durationInSeconds) {
    const hours = Math.round(durationInSeconds / 3600);
    return PRICING_TIERS[hours] || hours * 10; // Fallback to $10/hour
}
class RentalController {
    constructor() {
        this.ttlockService = null;
        // Bind methods to preserve 'this' context
        this.getAvailableKayaks = this.getAvailableKayaks.bind(this);
        this.rentKayak = this.rentKayak.bind(this);
        this.getRentalHistory = this.getRentalHistory.bind(this);
        this.returnKayak = this.returnKayak.bind(this);
    }
    getTTLockService() {
        if (!this.ttlockService) {
            console.log('🔍 Initializing TTLockService...');
            console.log('   TTLOCK_CLIENT_ID:', process.env.TTLOCK_CLIENT_ID);
            console.log('   TTLOCK_CLIENT_SECRET:', process.env.TTLOCK_CLIENT_SECRET);
            console.log('   TTLOCK_USERNAME:', process.env.TTLOCK_USERNAME);
            console.log('   TTLOCK_PASSWORD:', process.env.TTLOCK_PASSWORD ? '***' : 'NOT SET');
            this.ttlockService = new ttlockService_1.default('https://euapi.ttlock.com', process.env.TTLOCK_CLIENT_ID, process.env.TTLOCK_CLIENT_SECRET);
        }
        return this.ttlockService;
    }
    getAvailableKayaks(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const kayaks = yield kayak_1.default.find({}).sort({ createdAt: 1 });
                res.status(200).json(kayaks);
            }
            catch (error) {
                res.status(500).json({ message: 'Error fetching kayaks', error });
            }
        });
    }
    rentKayak(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const userId = req.userId; // From auth middleware
            const { kayakId, kayakQuantity, rentalDuration, paymentIntentId, pickupPhoto } = req.body;
            try {
                // Check if user has a current waiver on file
                const user = yield user_1.default.findById(userId);
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                const waiverState = yield (0, waiverStatus_1.getUserWaiverState)(String(userId));
                if (!waiverState.signed) {
                    res.status(403).json({
                        success: false,
                        message: waiverState.signedAt ? 'Please renew your liability waiver before renting' : 'Please sign the liability waiver before renting',
                        requiresWaiver: true
                    });
                    return;
                }
                // Verify payment was successful
                if (!paymentIntentId) {
                    res.status(400).json({ success: false, message: 'Payment required' });
                    return;
                }
                const paymentIntent = yield paymentService_1.default.getPaymentIntent(paymentIntentId);
                if (paymentIntent.status !== 'succeeded') {
                    res.status(400).json({
                        success: false,
                        message: 'Payment must complete before the rental can be created'
                    });
                    return;
                }
                // Handle a single requested kayak or fall back to the next available one
                const quantity = kayakQuantity || 1;
                const rentals = [];
                let availableKayaks;
                if (kayakId) {
                    const requestedKayak = yield kayak_1.default.findById(kayakId);
                    if (!requestedKayak) {
                        res.status(404).json({ success: false, message: 'Kayak not found' });
                        return;
                    }
                    if (!requestedKayak.isAvailable) {
                        res.status(400).json({ success: false, message: 'That kayak is currently unavailable' });
                        return;
                    }
                    availableKayaks = [requestedKayak];
                }
                else {
                    availableKayaks = yield kayak_1.default.find({ isAvailable: true }).limit(quantity);
                    if (availableKayaks.length < quantity) {
                        res.status(400).json({
                            success: false,
                            message: `Only ${availableKayaks.length} kayak(s) available. Requested ${quantity}.`
                        });
                        return;
                    }
                }
                // Calculate rental times - rentalDuration is in seconds
                const rentalStart = new Date();
                const rentalEnd = new Date(rentalStart.getTime() + (rentalDuration * 1000));
                console.log(`📅 Creating ${quantity} rental(s) from ${rentalStart.toLocaleString()} to ${rentalEnd.toLocaleString()}`);
                console.log(`⏱️ Duration: ${rentalDuration / 3600} hours`);
                // Upload optional pickup photo if provided (shared across all kayaks in this rental)
                let pickupPhotoUrl;
                if (pickupPhoto) {
                    try {
                        pickupPhotoUrl = yield (0, imageUpload_1.uploadImage)(pickupPhoto, 'kayak-pickups');
                        console.log(`📸 Pickup photo uploaded: ${pickupPhotoUrl}`);
                    }
                    catch (error) {
                        console.error('Error uploading pickup photo:', error);
                        // Don't fail the rental if photo upload fails
                    }
                }
                // Create rental for each kayak
                for (const kayak of availableKayaks) {
                    // Generate TTLock passcode with rental-based expiration
                    let passcode;
                    let passcodeId = 0;
                    try {
                        const result = yield this.getTTLockService().generatePasscode(kayak.lockId, rentalStart.getTime(), rentalEnd.getTime());
                        passcode = result.passcode;
                        passcodeId = result.passcodeId;
                        console.log(`✅ Generated TTLock passcode for lock ${kayak.lockId}: ${passcode} (ID: ${passcodeId})`);
                        console.log(`🔒 Passcode will expire automatically at: ${rentalEnd.toLocaleString()}`);
                    }
                    catch (error) {
                        console.error('TTLock error, using fallback passcode:', error);
                        // Fallback to random passcode if TTLock fails
                        passcode = Math.floor(100000 + Math.random() * 900000).toString();
                    }
                    // Create the rental with payment info and optional pickup photo
                    const rental = yield rental_1.default.create({
                        userId,
                        kayakId: kayak._id,
                        rentalStart,
                        rentalEnd,
                        passcode,
                        passcodeId,
                        paymentIntentId,
                        paymentStatus: 'succeeded',
                        pickupPhotoUrl
                    });
                    // Mark kayak as unavailable
                    kayak.isAvailable = false;
                    yield kayak.save();
                    rentals.push({
                        _id: rental._id.toString(),
                        passcode: passcode,
                        kayakName: kayak.name,
                        kayakLocation: kayak.location,
                        rentalEnd: rentalEnd.toISOString()
                    });
                    console.log(`✅ Rental created for kayak ${kayak.name} (${kayak._id})`);
                }
                // Send confirmation email/SMS for first kayak (or summary)
                // Get user details for notifications (already loaded from waiver check)
                if (user && rentals.length > 0) {
                    // Calculate rental amount from payment or use tiered pricing
                    let amount;
                    try {
                        amount = paymentIntent.amount / 100; // Convert cents to dollars
                    }
                    catch (error) {
                        // Fallback to calculated amount if payment intent retrieval fails
                        amount = calculateRentalAmount(rentalDuration) * quantity;
                    }
                    const firstKayak = rentals[0];
                    // Send email confirmation
                    yield emailService_1.default.sendRentalConfirmation(user.email, user.name || user.username || 'User', quantity > 1 ? `${quantity} kayaks` : firstKayak.kayakName, firstKayak.passcode, rentalEnd, amount);
                    // Send SMS confirmation if phone number exists
                    if (user.phone) {
                        yield smsService_1.default.sendRentalConfirmation(user.phone, quantity > 1 ? `${quantity} kayaks` : firstKayak.kayakName, firstKayak.passcode, rentalEnd);
                    }
                }
                res.status(200).json({ success: true, rentals, rentalEnd });
            }
            catch (error) {
                console.error('Error renting kayak:', error);
                res.status(500).json({ success: false, message: 'Error renting kayak', error });
            }
        });
    }
    getRentalHistory(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId;
                const rentals = yield rental_1.default.find({ userId }).populate('kayakId').sort({ createdAt: -1 });
                res.status(200).json({ success: true, rentals });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error fetching rental history', error });
            }
        });
    }
    returnKayak(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            const userId = req.userId;
            const { rentalId, returnPhoto } = req.body;
            const isAdminReturn = req.originalUrl.includes('/admin/');
            try {
                // Find the rental
                const rental = yield rental_1.default.findById(rentalId).populate('kayakId');
                if (!rental) {
                    res.status(404).json({ success: false, message: 'Rental not found' });
                    return;
                }
                // Check if kayak has already been returned
                if (rental.returnPhotoUrl) {
                    res.status(400).json({ success: false, message: 'Kayak has already been returned' });
                    return;
                }
                // Verify this rental belongs to the user (skip check for admin)
                if (!isAdminReturn && rental.userId.toString() !== userId) {
                    res.status(403).json({ success: false, message: 'Not authorized to return this rental' });
                    return;
                }
                // Require return photo
                if (!returnPhoto) {
                    res.status(400).json({ success: false, message: 'Return photo is required' });
                    return;
                }
                // Upload return photo
                let returnPhotoUrl;
                try {
                    returnPhotoUrl = yield (0, imageUpload_1.uploadImage)(returnPhoto, 'kayak-returns');
                    console.log(`📸 Return photo uploaded: ${returnPhotoUrl}`);
                }
                catch (error) {
                    console.error('Error uploading return photo:', error);
                    res.status(500).json({ success: false, message: 'Failed to upload return photo' });
                    return;
                }
                // Save return photo URL to rental
                rental.returnPhotoUrl = returnPhotoUrl;
                yield rental.save();
                // Check if passcode has already expired naturally
                const now = new Date();
                const kayak = rental.kayakId;
                if (rental.rentalEnd && now > rental.rentalEnd) {
                    console.log(`✅ Passcode already expired at ${rental.rentalEnd.toLocaleString()}`);
                }
                else if (rental.passcodeId && rental.passcodeId > 0) {
                    // Try to delete the passcode early (requires gateway)
                    // If no gateway is available, passcode will remain active until rentalEnd
                    try {
                        console.log(`🗑️ Attempting to delete TTLock passcode ${rental.passcodeId} from lock ${kayak.lockId}`);
                        const deleted = yield this.getTTLockService().deletePasscode(kayak.lockId, rental.passcodeId);
                        if (deleted) {
                            console.log(`✅ Passcode successfully deleted from lock`);
                        }
                        else {
                            console.log(`⚠️ Could not delete passcode (requires gateway). It will auto-expire at ${(_a = rental.rentalEnd) === null || _a === void 0 ? void 0 : _a.toLocaleString()}`);
                        }
                    }
                    catch (error) {
                        console.log(`⚠️ Passcode deletion failed (no gateway). It will auto-expire at ${(_b = rental.rentalEnd) === null || _b === void 0 ? void 0 : _b.toLocaleString()}`);
                    }
                }
                // Mark kayak as available again
                yield kayak_1.default.findByIdAndUpdate(rental.kayakId, { isAvailable: true });
                console.log(`Kayak ${rental.kayakId} returned and marked as available`);
                // Get user details for notifications
                const user = yield user_1.default.findById(userId);
                if (user) {
                    // Send email confirmation
                    yield emailService_1.default.sendReturnConfirmation(user.email, user.name || user.username || 'User', kayak.name);
                    // Send SMS confirmation if phone number exists
                    if (user.phone) {
                        yield smsService_1.default.sendReturnConfirmation(user.phone, kayak.name);
                    }
                }
                res.status(200).json({ success: true, message: 'Kayak returned successfully' });
            }
            catch (error) {
                console.error('Error returning kayak:', error);
                res.status(500).json({ success: false, message: 'Error returning kayak', error });
            }
        });
    }
    updatePickupPhoto(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const userId = req.userId;
                const { rentalId, pickupPhoto } = req.body;
                if (!pickupPhoto) {
                    res.status(400).json({ success: false, message: 'Pickup photo is required' });
                    return;
                }
                // Find the rental and verify ownership
                const rental = yield rental_1.default.findById(rentalId);
                if (!rental) {
                    res.status(404).json({ success: false, message: 'Rental not found' });
                    return;
                }
                if (rental.userId.toString() !== userId) {
                    res.status(403).json({ success: false, message: 'Not authorized to update this rental' });
                    return;
                }
                // Upload photo to Cloudinary
                const pickupPhotoUrl = yield (0, imageUpload_1.uploadImage)(pickupPhoto, 'kayak-pickups');
                // Update rental with pickup photo
                rental.pickupPhotoUrl = pickupPhotoUrl;
                yield rental.save();
                res.status(200).json({
                    success: true,
                    message: 'Pickup photo updated successfully',
                    pickupPhotoUrl
                });
            }
            catch (error) {
                console.error('Error updating pickup photo:', error);
                res.status(500).json({ success: false, message: 'Error updating pickup photo', error });
            }
        });
    }
}
exports.default = new RentalController();
