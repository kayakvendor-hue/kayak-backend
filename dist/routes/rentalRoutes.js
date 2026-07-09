"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const rentalController_1 = __importDefault(require("../controllers/rentalController"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Protected routes - require authentication
router.get('/kayaks', auth_1.authenticate, rentalController_1.default.getAvailableKayaks);
router.post('/rent', auth_1.authenticate, rentalController_1.default.rentKayak);
router.get('/history', auth_1.authenticate, rentalController_1.default.getRentalHistory);
router.post('/return', auth_1.authenticate, rentalController_1.default.returnKayak);
router.post('/update-pickup-photo', auth_1.authenticate, rentalController_1.default.updatePickupPhoto);
exports.default = router;
