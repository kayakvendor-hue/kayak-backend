"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateLogin = exports.validateSignup = exports.validateRentalDates = exports.validateWaiverSignature = exports.validatePassword = exports.validateEmail = void 0;
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};
exports.validateEmail = validateEmail;
const validatePassword = (password) => {
    const minLength = 6;
    return password.length >= minLength;
};
exports.validatePassword = validatePassword;
const validateWaiverSignature = (signature) => {
    return signature.trim().length > 0;
};
exports.validateWaiverSignature = validateWaiverSignature;
const validateRentalDates = (startDate, endDate) => {
    return startDate < endDate;
};
exports.validateRentalDates = validateRentalDates;
const validateSignup = (data) => {
    const errors = [];
    if (!data.email || !(0, exports.validateEmail)(data.email)) {
        errors.push('Valid email is required');
    }
    if (!data.password || !(0, exports.validatePassword)(data.password)) {
        errors.push('Password must be at least 6 characters');
    }
    if (errors.length > 0) {
        return { error: { details: errors.map(msg => ({ message: msg })) } };
    }
    return { error: null };
};
exports.validateSignup = validateSignup;
const validateLogin = (data) => {
    const errors = [];
    if (!data.email || !(0, exports.validateEmail)(data.email)) {
        errors.push('Valid email is required');
    }
    if (!data.password) {
        errors.push('Password is required');
    }
    if (errors.length > 0) {
        return { error: { details: errors.map(msg => ({ message: msg })) } };
    }
    return { error: null };
};
exports.validateLogin = validateLogin;
