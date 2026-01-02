"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseRouteText = void 0;
const https_1 = require("firebase-functions/v2/https");
const generative_ai_1 = require("@google/generative-ai");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
// Access the key from environment variables (Cloud Functions secret or env)
const API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const genAI = new generative_ai_1.GoogleGenerativeAI(API_KEY || '');
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
exports.parseRouteText = (0, https_1.onCall)({ cors: true }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'User must be logged in.');
    }
    if (!API_KEY) {
        throw new https_1.HttpsError('failed-precondition', 'Server API Key not configured.');
    }
    const text = request.data.text;
    if (!text) {
        throw new https_1.HttpsError('invalid-argument', 'Text is required.');
    }
    try {
        const prompt = `
        Analyze the following text regarding delivery requests and extract structured JSON data.
        The text might contain one or multiple delivery stops.
        
        Text: "${text}"

        Return ONLY raw JSON (no markdown formatting) with this schema:
        {
            "stops": [
                {
                    "customerName": "string (best guess from text) or null",
                    "description": "string (summary) or null",
                    "priority": "Low, Medium, or High",
                    "address": "string or null",
                    "suggestedDate": "YYYY-MM-DD or null",
                    "items": [
                        { "name": "string", "quantity": number, "unit": "string" }
                    ]
                }
            ]
        }
        `;
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let textData = response.text();
        // Manual cleaning in case Gemini sends markdown
        textData = textData.replace(/^```json/, '').replace(/^```/, '').trim();
        return JSON.parse(textData);
    }
    catch (error) {
        console.error("AI Server Parsing Failed:", error);
        throw new https_1.HttpsError('internal', error.message || "AI Analysis Failed");
    }
});
//# sourceMappingURL=ai.js.map