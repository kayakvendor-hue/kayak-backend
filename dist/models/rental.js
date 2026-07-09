"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const rentalSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    kayakId: {
        type: mongoose_1.Schema.Types.ObjectId,
        required: true,
        ref: 'Kayak'
    },
    rentalStart: {
        type: Date,
        required: true
    },
    rentalEnd: {
        type: Date,
        required: true
    },
    passcode: {
        type: String,
        required: true
    },
    passcodeId: {
        type: Number,
        required: false
    },
    paymentIntentId: {
        type: String,
        required: false
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'succeeded', 'failed', 'refunded'],
        default: 'pending'
    },
    amount: {
        type: Number,
        required: false
    },
    pickupPhotoUrl: {
        type: String,
        required: false
    },
    returnPhotoUrl: {
        type: String,
        required: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});
const Rental = (0, mongoose_1.model)('Rental', rentalSchema);
exports.default = Rental;
