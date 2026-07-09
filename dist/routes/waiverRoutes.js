"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const waiverController_1 = __importDefault(require("../controllers/waiverController"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Protected routes - require authentication
router.post('/sign', auth_1.authenticate, waiverController_1.default.signWaiver);
router.get('/status', auth_1.authenticate, waiverController_1.default.getWaiverStatus);
exports.default = router;
