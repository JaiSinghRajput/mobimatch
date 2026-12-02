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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeText = normalizeText;
exports.splitMultilineEntries = splitMultilineEntries;
__exportStar(require("./types"), exports);
/**
 * Normalizes a category name for duplicate detection (trim, collapse spaces, lowercase).
 * Never used to rewrite or alter stored Category Entry content.
 */
function normalizeText(text) {
    return text.trim().replace(/\s+/g, ' ').toLowerCase();
}
/**
 * Splits multiline admin input into independent plain-text category entries.
 * Splits ONLY on newline boundaries, trims outer whitespace per line,
 * ignores blank lines, and never splits on '=' or interprets words.
 */
function splitMultilineEntries(text) {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
}
//# sourceMappingURL=index.js.map