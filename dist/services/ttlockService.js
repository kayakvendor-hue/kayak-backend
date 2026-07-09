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
exports.TTLockService = void 0;
const axios_1 = __importDefault(require("axios"));
const md5_1 = __importDefault(require("md5"));
class TTLockService {
    constructor(apiUrl, clientId, clientSecret) {
        this.accessToken = null;
        this.tokenExpiry = 0;
        this.apiUrl = apiUrl;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }
    /**
     * Generate a RANDOM TIMED passcode for a lock (doesn't need gateway)
     * @param lockId - The TTLock lock ID
     * @param startDate - When the passcode becomes valid (timestamp in ms)
     * @param endDate - When the passcode expires (timestamp in ms)
     * @returns Object containing the generated passcode and passcodeId
     */
    generatePasscode(lockId, startDate, endDate) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            console.log(`🔐 Attempting to generate RANDOM TIMED passcode for lock ${lockId}`);
            console.log(`⏰ Valid from ${new Date(startDate)} to ${new Date(endDate)}`);
            yield this.ensureAccessToken();
            console.log(`✅ Access token obtained: ${(_a = this.accessToken) === null || _a === void 0 ? void 0 : _a.substring(0, 20)}...`);
            try {
                // TTLock API endpoint for getting RANDOM passcode (no gateway needed)
                // Try GET method with query parameters
                const params = {
                    clientId: this.clientId,
                    accessToken: this.accessToken,
                    lockId: lockId.toString(),
                    keyboardPwdType: '3', // 3 = Period/Timed passcode
                    keyboardPwdName: 'Kayak Rental',
                    startDate: startDate.toString(),
                    endDate: endDate.toString(),
                    date: Date.now().toString()
                };
                console.log(`📤 Requesting random timed passcode from TTLock API`);
                console.log(`   Endpoint: ${this.apiUrl}/v3/keyboardPwd/get`);
                console.log(`   Parameters:`, params);
                const response = yield axios_1.default.get(`${this.apiUrl}/v3/keyboardPwd/get`, { params });
                console.log(`📥 TTLock API Response:`, response.data);
                if (response.data.keyboardPwd) {
                    const passcode = response.data.keyboardPwd;
                    const passcodeId = response.data.keyboardPwdId;
                    console.log(`✅ Random passcode successfully generated: ${passcode} (ID: ${passcodeId})`);
                    return { passcode, passcodeId };
                }
                else if (response.data.errcode !== undefined && response.data.errcode !== 0) {
                    console.error('❌ TTLock API Error:', response.data);
                    throw new Error(`TTLock error ${response.data.errcode}: ${response.data.errmsg || 'Unknown error'}`);
                }
                else {
                    throw new Error('No passcode in response');
                }
            }
            catch (error) {
                console.error('❌ Failed to get TTLock random passcode:', ((_b = error.response) === null || _b === void 0 ? void 0 : _b.data) || error.message);
                // Fallback to random passcode if API fails
                const fallback = this.generateRandomPasscode();
                console.log(`⚠️ Using fallback passcode: ${fallback}`);
                return { passcode: fallback, passcodeId: 0 };
            }
        });
    }
    /**
     * Delete a passcode from a lock
     * @param lockId - The TTLock lock ID
     * @param passcodeId - The passcode ID to delete
     */
    deletePasscode(lockId, passcodeId) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            yield this.ensureAccessToken();
            try {
                console.log(`🗑️ Deleting keyboard passcode ID ${passcodeId} from lock ${lockId}`);
                const params = {
                    clientId: this.clientId,
                    accessToken: this.accessToken,
                    lockId: lockId.toString(),
                    keyboardPwdId: passcodeId.toString(),
                    deleteType: '2', // 2 = Delete from lock
                    date: Date.now().toString()
                };
                const response = yield axios_1.default.post(`${this.apiUrl}/v3/keyboardPwd/delete`, null, {
                    params
                });
                console.log(`📥 TTLock delete response:`, response.data);
                if (response.data.errcode === 0) {
                    console.log(`✅ Passcode deleted successfully`);
                    return true;
                }
                else {
                    console.error(`❌ TTLock delete error:`, response.data);
                    return false;
                }
            }
            catch (error) {
                console.error('❌ Failed to delete TTLock passcode:', ((_a = error.response) === null || _a === void 0 ? void 0 : _a.data) || error.message);
                return false;
            }
        });
    }
    /**
     * Ensure we have a valid access token
     */
    ensureAccessToken() {
        return __awaiter(this, void 0, void 0, function* () {
            const now = Date.now();
            if (!this.accessToken || now >= this.tokenExpiry) {
                yield this.getAccessToken();
            }
        });
    }
    /**
     * Get access token from TTLock OAuth using username/password
     */
    getAccessToken() {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            // Check if we have a pre-configured access token from .env
            const envToken = process.env.TTLOCK_ACCESS_TOKEN;
            if (envToken && envToken.length > 0) {
                console.log('✅ Using pre-configured TTLock access token from environment');
                this.accessToken = envToken;
                this.tokenExpiry = Date.now() + (7776000 * 1000); // 90 days
                return;
            }
            // Authenticate with username and password
            const username = process.env.TTLOCK_USERNAME;
            const password = process.env.TTLOCK_PASSWORD;
            if (!username || !password) {
                throw new Error('TTLock username and password not configured. Add TTLOCK_USERNAME and TTLOCK_PASSWORD to .env file');
            }
            try {
                // Password must be MD5 encrypted (32 chars, lowercase)
                const passwordMd5 = (0, md5_1.default)(password).toLowerCase();
                const params = new URLSearchParams({
                    clientId: this.clientId,
                    clientSecret: this.clientSecret,
                    username: username,
                    password: passwordMd5
                });
                console.log(`🔑 Authenticating with TTLock using username: ${username}`);
                const response = yield axios_1.default.post(`${this.apiUrl}/oauth2/token`, params, {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                });
                if (response.data.access_token) {
                    this.accessToken = response.data.access_token;
                    const expiresIn = response.data.expires_in || 7776000; // Default 90 days
                    this.tokenExpiry = Date.now() + (expiresIn * 1000);
                    console.log(`✅ TTLock authentication successful! Token expires in ${expiresIn} seconds`);
                }
                else {
                    throw new Error('Failed to get access token from response');
                }
            }
            catch (error) {
                console.error('❌ TTLock authentication failed:', ((_a = error.response) === null || _a === void 0 ? void 0 : _a.data) || error.message);
                throw new Error('Unable to authenticate with TTLock service');
            }
        });
    }
    /**
     * Generate a random 6-digit passcode
     */
    generateRandomPasscode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
}
exports.TTLockService = TTLockService;
exports.default = TTLockService;
