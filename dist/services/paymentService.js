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
exports.PaymentService = void 0;
const stripe_1 = __importDefault(require("stripe"));
class PaymentService {
    constructor() {
        this.stripe = null;
        // Lazy initialization - will be created when first used
    }
    getStripe() {
        if (!this.stripe) {
            const secretKey = process.env.STRIPE_SECRET_KEY;
            console.log('🔑 STRIPE_SECRET_KEY loaded:', secretKey ? `${secretKey.substring(0, 7)}...` : 'MISSING');
            if (!secretKey || secretKey.includes('your_stripe')) {
                throw new Error('STRIPE_SECRET_KEY not configured in .env file');
            }
            this.stripe = new stripe_1.default(secretKey);
        }
        return this.stripe;
    }
    /**
     * Create a payment intent for a rental
     * @param amount - Amount in dollars (will be converted to cents)
     * @param customerEmail - Customer email for receipt
     * @param metadata - Additional metadata (rentalId, kayakId, etc.)
     */
    createPaymentIntent(amount, customerEmail, metadata) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                const paymentIntent = yield stripe.paymentIntents.create({
                    amount: Math.round(amount * 100), // Convert dollars to cents
                    currency: 'usd',
                    receipt_email: customerEmail,
                    metadata: metadata,
                    automatic_payment_methods: {
                        enabled: true,
                    },
                });
                console.log(`💳 Payment intent created: ${paymentIntent.id} for $${amount}`);
                return paymentIntent;
            }
            catch (error) {
                console.error('❌ Payment intent creation failed:', error.message);
                throw new Error('Payment processing failed: ' + error.message);
            }
        });
    }
    /**
     * Confirm a payment intent status
     */
    getPaymentIntent(paymentIntentId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                return yield stripe.paymentIntents.retrieve(paymentIntentId);
            }
            catch (error) {
                throw new Error('Failed to retrieve payment: ' + error.message);
            }
        });
    }
    /**
     * Refund a payment
     * @param paymentIntentId - The payment intent ID to refund
     * @param amount - Optional partial refund amount in dollars
     */
    refundPayment(paymentIntentId, amount) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                const refundOptions = {
                    payment_intent: paymentIntentId
                };
                if (amount) {
                    refundOptions.amount = Math.round(amount * 100); // Convert to cents
                }
                const refund = yield stripe.refunds.create(refundOptions);
                console.log(`💰 Refund processed: ${refund.id} for payment ${paymentIntentId}`);
                return refund;
            }
            catch (error) {
                console.error('❌ Refund processing failed:', error.message);
                throw new Error('Refund processing failed: ' + error.message);
            }
        });
    }
    /**
     * Create or retrieve a Stripe customer
     * @param email - Customer email
     * @param name - Customer name
     * @param metadata - Additional customer metadata
     */
    createCustomer(email, name, metadata) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                const customer = yield stripe.customers.create({
                    email,
                    name,
                    metadata
                });
                console.log(`👤 Stripe customer created: ${customer.id}`);
                return customer;
            }
            catch (error) {
                console.error('❌ Customer creation failed:', error.message);
                throw new Error('Customer creation failed: ' + error.message);
            }
        });
    }
    /**
     * Attach a payment method to a customer and set as default
     * @param customerId - Stripe customer ID
     * @param paymentMethodId - Payment method ID from frontend
     */
    attachPaymentMethod(customerId, paymentMethodId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                // Attach payment method to customer
                const paymentMethod = yield stripe.paymentMethods.attach(paymentMethodId, {
                    customer: customerId,
                });
                // Set as default payment method
                yield stripe.customers.update(customerId, {
                    invoice_settings: {
                        default_payment_method: paymentMethodId,
                    },
                });
                console.log(`💳 Payment method ${paymentMethodId} attached to customer ${customerId}`);
                return paymentMethod;
            }
            catch (error) {
                console.error('❌ Payment method attachment failed:', error.message);
                throw new Error('Payment method attachment failed: ' + error.message);
            }
        });
    }
    /**
     * Charge a customer's saved payment method
     * @param customerId - Stripe customer ID
     * @param amount - Amount in dollars
     * @param description - Charge description
     * @param metadata - Additional metadata
     */
    chargeCustomer(customerId, amount, description, metadata) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                const paymentIntent = yield stripe.paymentIntents.create({
                    amount: Math.round(amount * 100), // Convert to cents
                    currency: 'usd',
                    customer: customerId,
                    description,
                    metadata,
                    off_session: true, // Charge without customer present
                    confirm: true,
                });
                console.log(`💳 Customer charged: ${customerId} for $${amount} - ${description}`);
                return paymentIntent;
            }
            catch (error) {
                console.error('❌ Customer charge failed:', error.message);
                throw new Error('Customer charge failed: ' + error.message);
            }
        });
    }
    /**
     * Get payment method details
     */
    getPaymentMethod(paymentMethodId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stripe = this.getStripe();
                return yield stripe.paymentMethods.retrieve(paymentMethodId);
            }
            catch (error) {
                throw new Error('Failed to retrieve payment method: ' + error.message);
            }
        });
    }
}
exports.PaymentService = PaymentService;
exports.default = new PaymentService();
