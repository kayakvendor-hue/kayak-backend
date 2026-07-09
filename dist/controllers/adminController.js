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
const rental_1 = __importDefault(require("../models/rental"));
const user_1 = __importDefault(require("../models/user"));
const kayak_1 = __importDefault(require("../models/kayak"));
class AdminController {
    // Get all rentals with user and kayak details
    getAllRentals(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const rentals = yield rental_1.default.find()
                    .populate('userId', 'username email name phone')
                    .populate('kayakId')
                    .sort({ createdAt: -1 });
                res.status(200).json({ success: true, rentals });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error fetching rentals', error });
            }
        });
    }
    // Get active rentals (not yet returned)
    getActiveRentals(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const rentals = yield rental_1.default.find({
                    returnPhotoUrl: { $in: [null, '', undefined] }
                })
                    .populate('userId', 'username email name phone')
                    .populate('kayakId')
                    .sort({ rentalEnd: 1 });
                res.status(200).json({ success: true, rentals });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error fetching active rentals', error });
            }
        });
    }
    // Get dashboard statistics
    getStats(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // Total rentals
                const totalRentals = yield rental_1.default.countDocuments();
                // Active rentals (not returned yet)
                const activeRentals = yield rental_1.default.countDocuments({
                    returnPhotoUrl: { $in: [null, '', undefined] }
                });
                // Total users
                const totalUsers = yield user_1.default.countDocuments();
                // Total kayaks and available kayaks
                const totalKayaks = yield kayak_1.default.countDocuments();
                const availableKayaks = yield kayak_1.default.countDocuments({ isAvailable: true });
                // Revenue calculations (aggregate payment amounts)
                const revenueData = yield rental_1.default.aggregate([
                    {
                        $lookup: {
                            from: 'users',
                            localField: 'userId',
                            foreignField: '_id',
                            as: 'user'
                        }
                    },
                    {
                        $group: {
                            _id: null,
                            totalRevenue: {
                                $sum: {
                                    $divide: [
                                        {
                                            $subtract: [
                                                { $toLong: '$rentalEnd' },
                                                { $toLong: '$rentalStart' }
                                            ]
                                        },
                                        3600000 // Convert milliseconds to hours
                                    ]
                                }
                            }
                        }
                    }
                ]);
                // Simplified revenue calculation - count rentals by duration
                const allRentals = yield rental_1.default.find().select('rentalStart rentalEnd');
                let totalRevenue = 0;
                // Tiered pricing
                const pricing = {
                    1: 10, 2: 18, 4: 32, 8: 50
                };
                allRentals.forEach((rental) => {
                    const hours = Math.round((rental.rentalEnd.getTime() - rental.rentalStart.getTime()) / (1000 * 3600));
                    totalRevenue += pricing[hours] || hours * 10;
                });
                // Get recent activity (last 7 days)
                const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                const recentRentals = yield rental_1.default.countDocuments({
                    createdAt: { $gte: sevenDaysAgo }
                });
                res.status(200).json({
                    success: true,
                    stats: {
                        totalRentals,
                        activeRentals,
                        totalUsers,
                        totalKayaks,
                        availableKayaks,
                        totalRevenue: totalRevenue.toFixed(2),
                        recentRentals
                    }
                });
            }
            catch (error) {
                console.error('Error fetching stats:', error);
                res.status(500).json({ success: false, message: 'Error fetching statistics', error });
            }
        });
    }
    // Get all users
    getAllUsers(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const users = yield user_1.default.find()
                    .select('-password')
                    .sort({ createdAt: -1 });
                res.status(200).json({ success: true, users });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error fetching users', error });
            }
        });
    }
    // Update kayak availability (manual override)
    updateKayakAvailability(req, res) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const { kayakId, isAvailable } = req.body;
                const kayak = yield kayak_1.default.findByIdAndUpdate(kayakId, { isAvailable }, { new: true });
                if (!kayak) {
                    return res.status(404).json({ success: false, message: 'Kayak not found' });
                }
                res.status(200).json({ success: true, message: 'Kayak availability updated', kayak });
            }
            catch (error) {
                res.status(500).json({ success: false, message: 'Error updating kayak', error });
            }
        });
    }
}
exports.default = new AdminController();
