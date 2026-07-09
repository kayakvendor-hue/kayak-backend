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
const paymentService_1 = __importDefault(require("../services/paymentService"));
const user_1 = __importDefault(require("../models/user"));
class PaymentController {
    constructor() {
        this.createPaymentIntent = this.createPaymentIntent.bind(this);
        this.getPaymentStatus = this.getPaymentStatus.bind(this);
        this.savePaymentMethod = this.savePaymentMethod.bind(this);
        this.chargeDamage = this.chargeDamage.bind(this);
    }
    /**
     * Create a payment intent for a kayak rental
     */
    createPaymentIntent(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const userId = req.userId;
            const { amount, kayakId, rentalDuration } = req.body;
            try {
                // Get user email for receipt
                const user = yield user_1.default.findById(userId);
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                // Create payment intent
                const paymentIntent = yield paymentService_1.default.createPaymentIntent(amount, user.email, {
                    userId: userId,
                    kayakId
                });
                res.status(200).json({
                    success: true,
                    clientSecret: paymentIntent.client_secret,
                    paymentIntentId: paymentIntent.id
                });
            }
            catch (error) {
                console.error('Error creating payment intent:', error);
                res.status(500).json({
                    success: false,
                    message: 'Failed to create payment intent',
                    error: error.message
                });
            }
        });
    }
    /**
     * Get payment intent status
     */
    getPaymentStatus(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const { paymentIntentId } = req.params;
            try {
                const paymentIntent = yield paymentService_1.default.getPaymentIntent(paymentIntentId);
                res.status(200).json({
                    success: true,
                    status: paymentIntent.status,
                    amount: paymentIntent.amount / 100, // Convert cents to dollars
                    metadata: paymentIntent.metadata
                });
            }
            catch (error) {
                console.error('Error retrieving payment status:', error);
                res.status(500).json({
                    success: false,
                    message: 'Failed to retrieve payment status',
                    error: error.message
                });
            }
        });
    }
    /**
     * Save payment method to customer profile after successful payment
     */
    savePaymentMethod(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b, _c, _d;
            const userId = req.userId;
            const { paymentMethodId } = req.body;
            try {
                const user = yield user_1.default.findById(userId);
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                // Create Stripe customer if doesn't exist
                let customerId = user.stripeCustomerId;
                if (!customerId) {
                    const customer = yield paymentService_1.default.createCustomer(user.email, user.name || user.username || 'User', { userId: userId });
                    customerId = customer.id;
                }
                // Attach payment method to customer
                const paymentMethod = yield paymentService_1.default.attachPaymentMethod(customerId, paymentMethodId);
                // Save customer ID and payment method details to user
                user.stripeCustomerId = customerId;
                user.defaultPaymentMethodId = paymentMethodId;
                user.cardLast4 = (_a = paymentMethod.card) === null || _a === void 0 ? void 0 : _a.last4;
                user.cardBrand = (_b = paymentMethod.card) === null || _b === void 0 ? void 0 : _b.brand;
                yield user.save();
                console.log(`💾 Payment method saved for user ${userId}`);
                res.status(200).json({
                    success: true,
                    message: 'Payment method saved',
                    cardLast4: (_c = paymentMethod.card) === null || _c === void 0 ? void 0 : _c.last4,
                    cardBrand: (_d = paymentMethod.card) === null || _d === void 0 ? void 0 : _d.brand
                });
            }
            catch (error) {
                console.error('Error saving payment method:', error);
                res.status(500).json({
                    success: false,
                    message: 'Failed to save payment method',
                    error: error.message
                });
            }
        });
    }
    /**
     * Charge customer for damages (admin only)
     */
    chargeDamage(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId, amount, description } = req.body;
            try {
                const user = yield user_1.default.findById(userId);
                if (!user) {
                    res.status(404).json({ success: false, message: 'User not found' });
                    return;
                }
                if (!user.stripeCustomerId || !user.defaultPaymentMethodId) {
                    res.status(400).json({
                        success: false,
                        message: 'User has no saved payment method'
                    });
                    return;
                }
                // Charge the customer's saved payment method
                const paymentIntent = yield paymentService_1.default.chargeCustomer(user.stripeCustomerId, amount, description || 'Kayak damage charge', { userId: userId });
                res.status(200).json({
                    success: true,
                    message: 'Damage charge processed',
                    paymentIntentId: paymentIntent.id,
                    amount: amount
                });
            }
            catch (error) {
                console.error('Error charging for damage:', error);
                res.status(500).json({
                    success: false,
                    message: 'Failed to process damage charge',
                    error: error.message
                });
            }
        });
    }
}
exports.default = new PaymentController();
