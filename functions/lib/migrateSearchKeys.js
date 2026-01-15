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
exports.migrateSearchKeys = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const init_1 = require("./init");
exports.migrateSearchKeys = functions.https.onCall(async (data, context) => {
    // Basic authorization check
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    const collections = ['users', 'customers', 'products'];
    const results = {};
    for (const collName of collections) {
        const snapshot = await init_1.db.collection(collName).get();
        const batch = init_1.db.batch();
        let count = 0;
        snapshot.docs.forEach(snapshotDoc => {
            const docData = snapshotDoc.data();
            if (docData.name && !docData.searchKey) {
                batch.update(snapshotDoc.ref, {
                    searchKey: docData.name.toLowerCase()
                });
                count++;
            }
        });
        if (count > 0) {
            await batch.commit();
        }
        results[collName] = count;
    }
    return { success: true, migrated: results };
});
//# sourceMappingURL=migrateSearchKeys.js.map