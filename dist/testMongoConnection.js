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
const dotenv_1 = __importDefault(require("dotenv"));
const mongoose_1 = __importDefault(require("mongoose"));
dotenv_1.default.config();
function buildDirectUriFromAtlasSrv(uri) {
    if (!uri.startsWith('mongodb+srv://')) {
        return null;
    }
    try {
        const withoutScheme = uri.substring('mongodb+srv://'.length);
        const atIndex = withoutScheme.indexOf('@');
        if (atIndex === -1) {
            return null;
        }
        const auth = withoutScheme.substring(0, atIndex);
        const hostAndParams = withoutScheme.substring(atIndex + 1);
        const slashIndex = hostAndParams.indexOf('/');
        const host = slashIndex === -1 ? hostAndParams : hostAndParams.substring(0, slashIndex);
        const queryIndex = host.indexOf('?');
        const cleanHost = queryIndex === -1 ? host : host.substring(0, queryIndex);
        return `mongodb://${auth}@${cleanHost}/?authSource=admin&tls=true`;
    }
    catch (_a) {
        return null;
    }
}
function testConnection() {
    return __awaiter(this, void 0, void 0, function* () {
        const uri = process.env.DATABASE_URL;
        if (!uri) {
            console.error('No DATABASE_URL found in environment');
            process.exit(1);
        }
        try {
            console.log('Testing MongoDB connection (will not print URI)...');
            mongoose_1.default.set('debug', false);
            yield mongoose_1.default.connect(uri, { serverSelectionTimeoutMS: 30000, connectTimeoutMS: 30000 });
            console.log('MongoDB connection successful (SRV)');
            yield mongoose_1.default.disconnect();
            process.exit(0);
        }
        catch (err) {
            console.error('SRV connection failed — summary:');
            if (err.name)
                console.error('Error name:', err.name);
            if (err.message)
                console.error('Message:', err.message);
            if (err.stack)
                console.error('Stack:', err.stack);
            // Try direct connection to a single replica (non-SRV)
            try {
                console.log('\nAttempting direct connection to a single replica (non-SRV)...');
                const directUri = buildDirectUriFromAtlasSrv(uri) || uri;
                console.log('Trying direct connect (will not print URI)...');
                yield mongoose_1.default.connect(directUri, { serverSelectionTimeoutMS: 15000, connectTimeoutMS: 15000 });
                console.log('MongoDB direct connection successful');
                yield mongoose_1.default.disconnect();
                process.exit(0);
            }
            catch (err2) {
                console.error('Direct connection failed — summary:');
                if (err2.name)
                    console.error('Error name:', err2.name);
                if (err2.message)
                    console.error('Message:', err2.message);
                if (err2.stack)
                    console.error('Stack:', err2.stack);
                process.exit(1);
            }
        }
    });
}
testConnection();
