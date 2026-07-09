"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const adminController_1 = __importDefault(require("../controllers/adminController"));
const rentalController_1 = __importDefault(require("../controllers/rentalController"));
const auth_1 = require("../middleware/auth");
const adminAuth_1 = require("../middleware/adminAuth");
const router = express_1.default.Router();
// All admin routes require authentication AND admin status
router.get('/rentals', auth_1.authenticate, adminAuth_1.requireAdmin, adminController_1.default.getAllRentals);
router.get('/rentals/active', auth_1.authenticate, adminAuth_1.requireAdmin, adminController_1.default.getActiveRentals);
router.get('/stats', auth_1.authenticate, adminAuth_1.requireAdmin, adminController_1.default.getStats);
router.get('/users', auth_1.authenticate, adminAuth_1.requireAdmin, adminController_1.default.getAllUsers);
router.put('/kayak/availability', auth_1.authenticate, adminAuth_1.requireAdmin, adminController_1.default.updateKayakAvailability);
router.post('/return/kayak', auth_1.authenticate, adminAuth_1.requireAdmin, rentalController_1.default.returnKayak);
exports.default = router;
