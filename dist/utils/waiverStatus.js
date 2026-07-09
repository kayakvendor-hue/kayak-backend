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
exports.WAIVER_VALIDITY_MS = void 0;
exports.getUserWaiverState = getUserWaiverState;
const waiver_1 = __importDefault(require("../models/waiver"));
exports.WAIVER_VALIDITY_MS = 365 * 24 * 60 * 60 * 1000;
function getUserWaiverState(userId) {
    return __awaiter(this, void 0, void 0, function* () {
        const latestWaiver = yield waiver_1.default.findOne({ userId }).sort({ dateSigned: -1 });
        if (!latestWaiver) {
            return {
                signed: false,
                signedAt: null,
                expiresAt: null,
                isExpired: true,
            };
        }
        const signedAt = latestWaiver.dateSigned || null;
        const expiresAt = signedAt ? new Date(signedAt.getTime() + exports.WAIVER_VALIDITY_MS) : null;
        const isExpired = !expiresAt || expiresAt.getTime() <= Date.now();
        return {
            signed: !isExpired,
            signedAt,
            expiresAt,
            isExpired,
        };
    });
}
