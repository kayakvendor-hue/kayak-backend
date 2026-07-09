"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const kayakSchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: true
    },
    lockId: {
        type: Number,
        required: true,
        unique: true
    },
    isAvailable: {
        type: Boolean,
        default: true
    },
    location: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});
const Kayak = (0, mongoose_1.model)('Kayak', kayakSchema);
exports.default = Kayak;
