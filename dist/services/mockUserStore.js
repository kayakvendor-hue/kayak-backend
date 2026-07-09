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
const bcrypt_1 = __importDefault(require("bcrypt"));
class MockUserStore {
    constructor() {
        this.users = new Map();
        this.nextId = 1;
    }
    findUserByEmail(email) {
        return __awaiter(this, void 0, void 0, function* () {
            for (const user of this.users.values()) {
                if (user.email === email) {
                    return user;
                }
            }
            return null;
        });
    }
    createUser(data) {
        return __awaiter(this, void 0, void 0, function* () {
            // Check if user exists
            const existing = yield this.findUserByEmail(data.email);
            if (existing) {
                throw new Error('Email already registered');
            }
            const passwordHash = yield bcrypt_1.default.hash(data.password, 10);
            const user = {
                id: `user_${this.nextId++}`,
                name: data.name,
                email: data.email,
                passwordHash,
                waiverSigned: false,
                isAdmin: false,
                createdAt: new Date(),
            };
            this.users.set(user.id, user);
            return user;
        });
    }
    verifyPassword(user, password) {
        return __awaiter(this, void 0, void 0, function* () {
            return bcrypt_1.default.compare(password, user.passwordHash);
        });
    }
    getUserById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.users.get(id) || null;
        });
    }
    setWaiverSigned(id, waiverSigned) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = yield this.getUserById(id);
            if (!user) {
                return null;
            }
            const updatedUser = Object.assign(Object.assign({}, user), { waiverSigned });
            this.users.set(id, updatedUser);
            return updatedUser;
        });
    }
}
exports.default = new MockUserStore();
