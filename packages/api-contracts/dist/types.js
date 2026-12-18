"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateSocialContactConfigRequestSchema = exports.SocialContactConfigSchema = exports.UpdateHomePopupConfigRequestSchema = exports.HomePopupConfigSchema = exports.PopupDisplayFrequencySchema = exports.CreateCustomBannerRequestSchema = exports.CustomBannerSchema = exports.UpdateAdSettingsRequestSchema = exports.AdSettingsSchema = exports.AppConfigResponseSchema = exports.AddAdminAllowlistRequestSchema = exports.UpdateIssueReportStatusRequestSchema = exports.CreateIssueReportRequestSchema = exports.IssueReportStatusSchema = exports.IssueReportTypeSchema = exports.UpdateCategoryEntryRequestSchema = exports.CreateCategoryEntriesRequestSchema = exports.CategoryEntrySchema = exports.UpdateCategoryRequestSchema = exports.CreateCategoryRequestSchema = exports.UpdateSubcategoryRequestSchema = exports.CreateSubcategoryRequestSchema = exports.SubcategorySchema = exports.CategorySchema = exports.UserProfileSchema = exports.UpdateProfileRequestSchema = exports.CompleteProfileRequestSchema = exports.TokenResponseSchema = exports.RefreshTokenRequestSchema = exports.GoogleAuthRequestSchema = exports.ClientAppTypeSchema = exports.UserStatusSchema = void 0;
const zod_1 = require("zod");
// ==========================================
// User & Auth Schemas & Types
// ==========================================
exports.UserStatusSchema = zod_1.z.enum(['active', 'deactivated', 'deleted']);
exports.ClientAppTypeSchema = zod_1.z.enum(['user', 'admin']);
exports.GoogleAuthRequestSchema = zod_1.z.object({
    idToken: zod_1.z.string().min(1, 'ID token is required'),
    clientApp: exports.ClientAppTypeSchema.default('user'),
});
exports.RefreshTokenRequestSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1, 'Refresh token is required'),
});
exports.TokenResponseSchema = zod_1.z.object({
    accessToken: zod_1.z.string(),
    refreshToken: zod_1.z.string(),
    expiresIn: zod_1.z.number(),
    user: zod_1.z.object({
        id: zod_1.z.string().uuid(),
        email: zod_1.z.string().email(),
        name: zod_1.z.string(),
        phone: zod_1.z.string().nullable().optional(),
        shopName: zod_1.z.string().nullable().optional(),
        city: zod_1.z.string().nullable().optional(),
        status: exports.UserStatusSchema,
        isAdmin: zod_1.z.boolean(),
        isProfileComplete: zod_1.z.boolean(),
    }),
});
exports.CompleteProfileRequestSchema = zod_1.z.object({
    phone: zod_1.z.string().min(6, 'Valid phone number is required').max(20),
    shopName: zod_1.z.string().min(2, 'Shop name is required').max(100),
    city: zod_1.z.string().min(2, 'City is required').max(100),
    termsAccepted: zod_1.z.literal(true, {
        errorMap: () => ({ message: 'Terms & Conditions acceptance is required' }),
    }),
    privacyAccepted: zod_1.z.literal(true, {
        errorMap: () => ({ message: 'Privacy Policy acceptance is required' }),
    }),
});
exports.UpdateProfileRequestSchema = zod_1.z.object({
    phone: zod_1.z.string().min(6).max(20).optional(),
    shopName: zod_1.z.string().min(2).max(100).optional(),
    city: zod_1.z.string().min(2).max(100).optional(),
});
exports.UserProfileSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    email: zod_1.z.string().email(),
    name: zod_1.z.string(),
    phone: zod_1.z.string(),
    shopName: zod_1.z.string(),
    city: zod_1.z.string(),
    status: exports.UserStatusSchema,
    isAdmin: zod_1.z.boolean(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
// ==========================================
// Category-Centric Schemas & Types (v2.0)
// ==========================================
exports.CategorySchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    name: zod_1.z.string(),
    normalizedName: zod_1.z.string(),
    description: zod_1.z.string().nullable().optional(),
    isActive: zod_1.z.boolean(),
    entryCount: zod_1.z.number().int().optional(),
    subcategoryCount: zod_1.z.number().int().optional(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
    deactivatedAt: zod_1.z.string().nullable().optional(),
});
exports.SubcategorySchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    categoryId: zod_1.z.string().uuid(),
    name: zod_1.z.string(),
    normalizedName: zod_1.z.string(),
    description: zod_1.z.string().nullable().optional(),
    isActive: zod_1.z.boolean(),
    entryCount: zod_1.z.number().int().optional(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
    deactivatedAt: zod_1.z.string().nullable().optional(),
});
exports.CreateSubcategoryRequestSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Subcategory name is required').max(120),
    description: zod_1.z.string().trim().max(500).nullable().optional(),
});
exports.UpdateSubcategoryRequestSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Subcategory name is required').max(120).optional(),
    description: zod_1.z.string().trim().max(500).nullable().optional(),
});
exports.CreateCategoryRequestSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Category name is required').max(120),
    description: zod_1.z.string().trim().max(500).nullable().optional(),
});
exports.UpdateCategoryRequestSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Category name is required').max(120).optional(),
    description: zod_1.z.string().trim().max(500).nullable().optional(),
});
exports.CategoryEntrySchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    categoryId: zod_1.z.string().uuid(),
    subcategoryId: zod_1.z.string().uuid().nullable().optional(),
    content: zod_1.z.string(),
    isActive: zod_1.z.boolean(),
    displayOrder: zod_1.z.number().int(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
exports.CreateCategoryEntriesRequestSchema = zod_1.z.object({
    text: zod_1.z.string().min(1, 'Entry text is required'),
    subcategoryId: zod_1.z.string().uuid().nullable().optional(),
});
exports.UpdateCategoryEntryRequestSchema = zod_1.z.object({
    content: zod_1.z.string().trim().min(1, 'Entry content cannot be empty').max(1000).optional(),
    subcategoryId: zod_1.z.string().uuid().nullable().optional(),
    isActive: zod_1.z.boolean().optional(),
    displayOrder: zod_1.z.number().int().optional(),
});
// ==========================================
// Issue Reporting Schemas & Types
// ==========================================
exports.IssueReportTypeSchema = zod_1.z.enum([
    'incorrect_information',
    'missing_entry',
    'wrong_category',
    'other',
]);
exports.IssueReportStatusSchema = zod_1.z.enum([
    'open',
    'reviewing',
    'resolved',
    'rejected',
]);
exports.CreateIssueReportRequestSchema = zod_1.z.object({
    type: exports.IssueReportTypeSchema,
    categoryId: zod_1.z.string().uuid().optional().nullable(),
    entryId: zod_1.z.string().uuid().optional().nullable(),
    description: zod_1.z.string().max(1000).optional().nullable(),
});
exports.UpdateIssueReportStatusRequestSchema = zod_1.z.object({
    status: exports.IssueReportStatusSchema,
});
// ==========================================
// Admin Allowlist & App Config
// ==========================================
exports.AddAdminAllowlistRequestSchema = zod_1.z.object({
    email: zod_1.z.string().email('Valid email address is required'),
});
exports.AppConfigResponseSchema = zod_1.z.object({
    isMaintenanceMode: zod_1.z.boolean(),
    maintenanceMessage: zod_1.z.string(),
    minUserAppVersion: zod_1.z.string(),
    latestUserAppVersion: zod_1.z.string(),
    userAppUpdateUrl: zod_1.z.string(),
    minAdminAppVersion: zod_1.z.string(),
    latestAdminAppVersion: zod_1.z.string(),
    adminAppUpdateUrl: zod_1.z.string(),
    termsUrl: zod_1.z.string(),
    privacyPolicyUrl: zod_1.z.string(),
    accountDeletionUrl: zod_1.z.string(),
    demoMode: zod_1.z.boolean().optional(),
});
// ==========================================
// Advertisement Management
// ==========================================
exports.AdSettingsSchema = zod_1.z.object({
    id: zod_1.z.string().uuid().optional(),
    adsEnabled: zod_1.z.boolean(),
    adProvider: zod_1.z.string(),
    admobAppId: zod_1.z.string(),
    admobBannerId: zod_1.z.string(),
    admobInterstitialId: zod_1.z.string(),
    admobRewardedId: zod_1.z.string(),
    showOnHome: zod_1.z.boolean(),
    showOnResults: zod_1.z.boolean(),
    showOnCatalog: zod_1.z.boolean(),
    bannerRefreshIntervalSec: zod_1.z.number().int(),
    updatedAt: zod_1.z.string().optional(),
});
exports.UpdateAdSettingsRequestSchema = zod_1.z.object({
    adsEnabled: zod_1.z.boolean().optional(),
    adProvider: zod_1.z.string().optional(),
    admobAppId: zod_1.z.string().optional(),
    admobBannerId: zod_1.z.string().optional(),
    admobInterstitialId: zod_1.z.string().optional(),
    admobRewardedId: zod_1.z.string().optional(),
    showOnHome: zod_1.z.boolean().optional(),
    showOnResults: zod_1.z.boolean().optional(),
    showOnCatalog: zod_1.z.boolean().optional(),
    bannerRefreshIntervalSec: zod_1.z.number().int().min(5).max(300).optional(),
});
exports.CustomBannerSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    title: zod_1.z.string(),
    description: zod_1.z.string(),
    imageUrl: zod_1.z.string().nullable().optional(),
    targetUrl: zod_1.z.string(),
    placement: zod_1.z.string(),
    isActive: zod_1.z.boolean(),
    clickCount: zod_1.z.number().int(),
    impressionCount: zod_1.z.number().int(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
exports.CreateCustomBannerRequestSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Banner title is required').max(100),
    description: zod_1.z.string().min(1, 'Banner description is required').max(200),
    imageUrl: zod_1.z.string().url().optional().nullable(),
    targetUrl: zod_1.z.string().url('Target URL must be a valid URL'),
    placement: zod_1.z.enum(['all', 'home', 'results', 'catalog']).default('all'),
    isActive: zod_1.z.boolean().default(true),
});
// ==========================================
// Home Popup & Social Contact Config
// ==========================================
exports.PopupDisplayFrequencySchema = zod_1.z.enum(['once_per_session', 'once_per_day', 'always']);
exports.HomePopupConfigSchema = zod_1.z.object({
    isEnabled: zod_1.z.boolean(),
    title: zod_1.z.string(),
    description: zod_1.z.string(),
    imageUrl: zod_1.z.string().nullable().optional(),
    actionText: zod_1.z.string().nullable().optional(),
    actionUrl: zod_1.z.string().nullable().optional(),
    displayFrequency: exports.PopupDisplayFrequencySchema.default('once_per_session'),
    updatedAt: zod_1.z.string().optional(),
});
exports.UpdateHomePopupConfigRequestSchema = zod_1.z.object({
    isEnabled: zod_1.z.boolean().optional(),
    title: zod_1.z.string().max(150).optional(),
    description: zod_1.z.string().max(1000).optional(),
    imageUrl: zod_1.z.string().max(500).nullable().optional(),
    actionText: zod_1.z.string().max(60).nullable().optional(),
    actionUrl: zod_1.z.string().max(500).nullable().optional(),
    displayFrequency: exports.PopupDisplayFrequencySchema.optional(),
});
exports.SocialContactConfigSchema = zod_1.z.object({
    isEnabled: zod_1.z.boolean(),
    whatsappEnabled: zod_1.z.boolean(),
    whatsappValue: zod_1.z.string(),
    instagramEnabled: zod_1.z.boolean(),
    instagramUrl: zod_1.z.string(),
    telegramEnabled: zod_1.z.boolean(),
    telegramUrl: zod_1.z.string(),
    updatedAt: zod_1.z.string().optional(),
});
exports.UpdateSocialContactConfigRequestSchema = zod_1.z.object({
    isEnabled: zod_1.z.boolean().optional(),
    whatsappEnabled: zod_1.z.boolean().optional(),
    whatsappValue: zod_1.z.string().max(300).optional(),
    instagramEnabled: zod_1.z.boolean().optional(),
    instagramUrl: zod_1.z.string().max(300).optional(),
    telegramEnabled: zod_1.z.boolean().optional(),
    telegramUrl: zod_1.z.string().max(300).optional(),
});
//# sourceMappingURL=types.js.map