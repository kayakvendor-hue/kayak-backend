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
exports.deleteImage = exports.uploadImage = void 0;
const cloudinary_1 = require("cloudinary");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Configure Cloudinary
cloudinary_1.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});
/**
 * Upload a base64 image to Cloudinary
 * @param base64Image - Base64 encoded image string (with or without data:image prefix)
 * @param folder - Folder name in Cloudinary (e.g., 'kayak-pickups', 'kayak-returns')
 * @returns Secure URL of the uploaded image
 */
const uploadImage = (base64Image, folder) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Ensure the base64 string has the data URI prefix
        let imageData = base64Image;
        if (!base64Image.startsWith('data:image')) {
            imageData = `data:image/jpeg;base64,${base64Image}`;
        }
        const result = yield cloudinary_1.v2.uploader.upload(imageData, {
            folder: folder,
            resource_type: 'image',
            transformation: [
                { width: 1200, height: 1200, crop: 'limit' }, // Limit max dimensions
                { quality: 'auto:good' } // Automatic quality optimization
            ]
        });
        return result.secure_url;
    }
    catch (error) {
        console.error('Error uploading image to Cloudinary:', error);
        throw new Error('Failed to upload image');
    }
});
exports.uploadImage = uploadImage;
/**
 * Delete an image from Cloudinary
 * @param imageUrl - Full Cloudinary URL of the image to delete
 */
const deleteImage = (imageUrl) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Extract public_id from URL
        // URL format: https://res.cloudinary.com/{cloud_name}/image/upload/v{version}/{public_id}.{format}
        const parts = imageUrl.split('/');
        const uploadIndex = parts.indexOf('upload');
        if (uploadIndex === -1) {
            throw new Error('Invalid Cloudinary URL');
        }
        // Get everything after 'upload/v{version}/' and remove file extension
        const publicIdWithExtension = parts.slice(uploadIndex + 2).join('/');
        const publicId = publicIdWithExtension.substring(0, publicIdWithExtension.lastIndexOf('.'));
        yield cloudinary_1.v2.uploader.destroy(publicId);
    }
    catch (error) {
        console.error('Error deleting image from Cloudinary:', error);
        // Don't throw - deletion is not critical
    }
});
exports.deleteImage = deleteImage;
