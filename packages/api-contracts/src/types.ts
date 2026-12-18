import { z } from 'zod';

// ==========================================
// User & Auth Schemas & Types
// ==========================================

export const UserStatusSchema = z.enum(['active', 'deactivated', 'deleted']);
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const ClientAppTypeSchema = z.enum(['user', 'admin']);
export type ClientAppType = z.infer<typeof ClientAppTypeSchema>;

export const GoogleAuthRequestSchema = z.object({
  idToken: z.string().min(1, 'ID token is required'),
  clientApp: ClientAppTypeSchema.default('user'),
});
export type GoogleAuthRequest = z.infer<typeof GoogleAuthRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const TokenResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number(),
  user: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    name: z.string(),
    phone: z.string().nullable().optional(),
    shopName: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    status: UserStatusSchema,
    isAdmin: z.boolean(),
    isProfileComplete: z.boolean(),
  }),
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

export const CompleteProfileRequestSchema = z.object({
  phone: z.string().min(6, 'Valid phone number is required').max(20),
  shopName: z.string().min(2, 'Shop name is required').max(100),
  city: z.string().min(2, 'City is required').max(100),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Terms & Conditions acceptance is required' }),
  }),
  privacyAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Privacy Policy acceptance is required' }),
  }),
});
export type CompleteProfileRequest = z.infer<typeof CompleteProfileRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  phone: z.string().min(6).max(20).optional(),
  shopName: z.string().min(2).max(100).optional(),
  city: z.string().min(2).max(100).optional(),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  phone: z.string(),
  shopName: z.string(),
  city: z.string(),
  status: UserStatusSchema,
  isAdmin: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

// ==========================================
// Category-Centric Schemas & Types (v2.0)
// ==========================================

export const CategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  normalizedName: z.string(),
  description: z.string().nullable().optional(),
  isActive: z.boolean(),
  entryCount: z.number().int().optional(),
  subcategoryCount: z.number().int().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deactivatedAt: z.string().nullable().optional(),
});
export type Category = z.infer<typeof CategorySchema>;

export const SubcategorySchema = z.object({
  id: z.string().uuid(),
  categoryId: z.string().uuid(),
  name: z.string(),
  normalizedName: z.string(),
  description: z.string().nullable().optional(),
  isActive: z.boolean(),
  entryCount: z.number().int().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deactivatedAt: z.string().nullable().optional(),
});
export type Subcategory = z.infer<typeof SubcategorySchema>;

export const CreateSubcategoryRequestSchema = z.object({
  name: z.string().trim().min(1, 'Subcategory name is required').max(120),
  description: z.string().trim().max(500).nullable().optional(),
});
export type CreateSubcategoryRequest = z.infer<typeof CreateSubcategoryRequestSchema>;

export const UpdateSubcategoryRequestSchema = z.object({
  name: z.string().trim().min(1, 'Subcategory name is required').max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});
export type UpdateSubcategoryRequest = z.infer<typeof UpdateSubcategoryRequestSchema>;

export const CreateCategoryRequestSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(120),
  description: z.string().trim().max(500).nullable().optional(),
});
export type CreateCategoryRequest = z.infer<typeof CreateCategoryRequestSchema>;

export const UpdateCategoryRequestSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});
export type UpdateCategoryRequest = z.infer<typeof UpdateCategoryRequestSchema>;

export const CategoryEntrySchema = z.object({
  id: z.string().uuid(),
  categoryId: z.string().uuid(),
  subcategoryId: z.string().uuid().nullable().optional(),
  content: z.string(),
  isActive: z.boolean(),
  displayOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CategoryEntry = z.infer<typeof CategoryEntrySchema>;

export const CreateCategoryEntriesRequestSchema = z.object({
  text: z.string().min(1, 'Entry text is required'),
  subcategoryId: z.string().uuid().nullable().optional(),
});
export type CreateCategoryEntriesRequest = z.infer<typeof CreateCategoryEntriesRequestSchema>;

export const UpdateCategoryEntryRequestSchema = z.object({
  content: z.string().trim().min(1, 'Entry content cannot be empty').max(1000).optional(),
  subcategoryId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});
export type UpdateCategoryEntryRequest = z.infer<typeof UpdateCategoryEntryRequestSchema>;

// ==========================================
// Issue Reporting Schemas & Types
// ==========================================

export const IssueReportTypeSchema = z.enum([
  'incorrect_information',
  'missing_entry',
  'wrong_category',
  'other',
]);
export type IssueReportType = z.infer<typeof IssueReportTypeSchema>;

export const IssueReportStatusSchema = z.enum([
  'open',
  'reviewing',
  'resolved',
  'rejected',
]);
export type IssueReportStatus = z.infer<typeof IssueReportStatusSchema>;

export const CreateIssueReportRequestSchema = z.object({
  type: IssueReportTypeSchema,
  categoryId: z.string().uuid().optional().nullable(),
  entryId: z.string().uuid().optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
});
export type CreateIssueReportRequest = z.infer<typeof CreateIssueReportRequestSchema>;

export const UpdateIssueReportStatusRequestSchema = z.object({
  status: IssueReportStatusSchema,
});
export type UpdateIssueReportStatusRequest = z.infer<typeof UpdateIssueReportStatusRequestSchema>;

// ==========================================
// Admin Allowlist & App Config
// ==========================================

export const AddAdminAllowlistRequestSchema = z.object({
  email: z.string().email('Valid email address is required'),
});
export type AddAdminAllowlistRequest = z.infer<typeof AddAdminAllowlistRequestSchema>;

export const AppConfigResponseSchema = z.object({
  isMaintenanceMode: z.boolean(),
  maintenanceMessage: z.string(),
  minUserAppVersion: z.string(),
  latestUserAppVersion: z.string(),
  userAppUpdateUrl: z.string(),
  minAdminAppVersion: z.string(),
  latestAdminAppVersion: z.string(),
  adminAppUpdateUrl: z.string(),
  termsUrl: z.string(),
  privacyPolicyUrl: z.string(),
  accountDeletionUrl: z.string(),
  demoMode: z.boolean().optional(),
});
export type AppConfigResponse = z.infer<typeof AppConfigResponseSchema>;

// ==========================================
// Advertisement Management
// ==========================================

export const AdSettingsSchema = z.object({
  id: z.string().uuid().optional(),
  adsEnabled: z.boolean(),
  adProvider: z.string(),
  admobAppId: z.string(),
  admobBannerId: z.string(),
  admobInterstitialId: z.string(),
  admobRewardedId: z.string(),
  showOnHome: z.boolean(),
  showOnResults: z.boolean(),
  showOnCatalog: z.boolean(),
  bannerRefreshIntervalSec: z.number().int(),
  updatedAt: z.string().optional(),
});
export type AdSettings = z.infer<typeof AdSettingsSchema>;

export const UpdateAdSettingsRequestSchema = z.object({
  adsEnabled: z.boolean().optional(),
  adProvider: z.string().optional(),
  admobAppId: z.string().optional(),
  admobBannerId: z.string().optional(),
  admobInterstitialId: z.string().optional(),
  admobRewardedId: z.string().optional(),
  showOnHome: z.boolean().optional(),
  showOnResults: z.boolean().optional(),
  showOnCatalog: z.boolean().optional(),
  bannerRefreshIntervalSec: z.number().int().min(5).max(300).optional(),
});

export const CustomBannerSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string().nullable().optional(),
  targetUrl: z.string(),
  placement: z.string(),
  isActive: z.boolean(),
  clickCount: z.number().int(),
  impressionCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CustomBanner = z.infer<typeof CustomBannerSchema>;

export const CreateCustomBannerRequestSchema = z.object({
  title: z.string().min(1, 'Banner title is required').max(100),
  description: z.string().min(1, 'Banner description is required').max(200),
  imageUrl: z.string().url().optional().nullable(),
  targetUrl: z.string().url('Target URL must be a valid URL'),
  placement: z.enum(['all', 'home', 'results', 'catalog']).default('all'),
  isActive: z.boolean().default(true),
});
export type CreateCustomBannerRequest = z.infer<typeof CreateCustomBannerRequestSchema>;

// ==========================================
// Home Popup & Social Contact Config
// ==========================================

export const PopupDisplayFrequencySchema = z.enum(['once_per_session', 'once_per_day', 'always']);
export type PopupDisplayFrequency = z.infer<typeof PopupDisplayFrequencySchema>;

export const HomePopupConfigSchema = z.object({
  isEnabled: z.boolean(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string().nullable().optional(),
  actionText: z.string().nullable().optional(),
  actionUrl: z.string().nullable().optional(),
  displayFrequency: PopupDisplayFrequencySchema.default('once_per_session'),
  updatedAt: z.string().optional(),
});
export type HomePopupConfig = z.infer<typeof HomePopupConfigSchema>;

export const UpdateHomePopupConfigRequestSchema = z.object({
  isEnabled: z.boolean().optional(),
  title: z.string().max(150).optional(),
  description: z.string().max(1000).optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  actionText: z.string().max(60).nullable().optional(),
  actionUrl: z.string().max(500).nullable().optional(),
  displayFrequency: PopupDisplayFrequencySchema.optional(),
});
export type UpdateHomePopupConfigRequest = z.infer<typeof UpdateHomePopupConfigRequestSchema>;

export const SocialContactConfigSchema = z.object({
  isEnabled: z.boolean(),
  whatsappEnabled: z.boolean(),
  whatsappValue: z.string(),
  instagramEnabled: z.boolean(),
  instagramUrl: z.string(),
  telegramEnabled: z.boolean(),
  telegramUrl: z.string(),
  updatedAt: z.string().optional(),
});
export type SocialContactConfig = z.infer<typeof SocialContactConfigSchema>;

export const UpdateSocialContactConfigRequestSchema = z.object({
  isEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  whatsappValue: z.string().max(300).optional(),
  instagramEnabled: z.boolean().optional(),
  instagramUrl: z.string().max(300).optional(),
  telegramEnabled: z.boolean().optional(),
  telegramUrl: z.string().max(300).optional(),
});
export type UpdateSocialContactConfigRequest = z.infer<typeof UpdateSocialContactConfigRequestSchema>;
