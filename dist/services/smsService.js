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
const twilio_1 = __importDefault(require("twilio"));
class SMSService {
    constructor() {
        this.client = null;
        // Lazy initialization
    }
    getClient() {
        if (!this.client) {
            const accountSid = process.env.TWILIO_ACCOUNT_SID;
            const authToken = process.env.TWILIO_AUTH_TOKEN;
            if (!accountSid || !authToken || accountSid.includes('your_twilio')) {
                console.warn('⚠️ SMS service not configured - SMS will not be sent');
                return {
                    messages: {
                        create: () => __awaiter(this, void 0, void 0, function* () {
                            console.log('📱 SMS skipped (not configured)');
                            return { sid: 'mock' };
                        })
                    }
                };
            }
            this.client = (0, twilio_1.default)(accountSid, authToken);
        }
        return this.client;
    }
    sendRentalConfirmation(to, kayakName, passcode, rentalEnd) {
        return __awaiter(this, void 0, void 0, function* () {
            const endTime = rentalEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const message = `🛶 Kayak Rental Confirmed!\n\nKayak: ${kayakName}\nPasscode: ${passcode}\nReturn by: ${endTime}\n\nEnjoy your adventure!`;
            try {
                yield this.getClient().messages.create({
                    body: message,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: to
                });
                console.log(`📱 Rental SMS sent to ${to}`);
            }
            catch (error) {
                console.error('❌ Failed to send rental SMS:', error.message);
            }
        });
    }
    sendReturnReminder(to, kayakName, minutesRemaining) {
        return __awaiter(this, void 0, void 0, function* () {
            const message = `⏰ Reminder: Your ${kayakName} rental expires in ${minutesRemaining} minutes. Please return soon!`;
            try {
                yield this.getClient().messages.create({
                    body: message,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: to
                });
                console.log(`📱 Reminder SMS sent to ${to}`);
            }
            catch (error) {
                console.error('❌ Failed to send reminder SMS:', error.message);
            }
        });
    }
    sendReturnConfirmation(to, kayakName) {
        return __awaiter(this, void 0, void 0, function* () {
            const message = `✅ Thank you for returning ${kayakName}! We hope you enjoyed your kayaking experience.`;
            try {
                yield this.getClient().messages.create({
                    body: message,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: to
                });
                console.log(`📱 Return SMS sent to ${to}`);
            }
            catch (error) {
                console.error('❌ Failed to send return SMS:', error.message);
            }
        });
    }
}
exports.default = new SMSService();
