"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const paymentController_1 = __importDefault(require("../controllers/paymentController"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Create payment intent for rental
router.post('/create-intent', auth_1.authenticate, paymentController_1.default.createPaymentIntent);
// Get payment status
router.get('/status/:paymentIntentId', auth_1.authenticate, paymentController_1.default.getPaymentStatus);
// Save payment method to user profile
router.post('/save-payment-method', auth_1.authenticate, paymentController_1.default.savePaymentMethod);
// Charge for damages (admin only)
router.post('/charge-damage', auth_1.authenticate, auth_1.requireAdmin, paymentController_1.default.chargeDamage);
exports.default = router;
