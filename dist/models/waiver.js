"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const waiverSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    signature: {
        type: String,
        required: true
    },
    dateSigned: {
        type: Date,
        default: Date.now
    }
});
const Waiver = (0, mongoose_1.model)('Waiver', waiverSchema);
exports.default = Waiver;
