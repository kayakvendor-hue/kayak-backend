"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const passwordResetController_1 = __importDefault(require("../controllers/passwordResetController"));
const router = (0, express_1.Router)();
// Request password reset (sends email)
router.post('/request', passwordResetController_1.default.requestReset);
// Verify reset token
router.get('/verify/:token', passwordResetController_1.default.verifyResetToken);
// Reset password with token
router.post('/reset/:token', passwordResetController_1.default.resetPassword);
exports.default = router;
