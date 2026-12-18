import { z } from 'zod';
export declare const UserStatusSchema: z.ZodEnum<["active", "deactivated", "deleted"]>;
export type UserStatus = z.infer<typeof UserStatusSchema>;
export declare const ClientAppTypeSchema: z.ZodEnum<["user", "admin"]>;
export type ClientAppType = z.infer<typeof ClientAppTypeSchema>;
export declare const GoogleAuthRequestSchema: z.ZodObject<{
    idToken: z.ZodString;
    clientApp: z.ZodDefault<z.ZodEnum<["user", "admin"]>>;
}, "strip", z.ZodTypeAny, {
    idToken: string;
    clientApp: "user" | "admin";
}, {
    idToken: string;
    clientApp?: "user" | "admin" | undefined;
}>;
export type GoogleAuthRequest = z.infer<typeof GoogleAuthRequestSchema>;
export declare const RefreshTokenRequestSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;
export declare const TokenResponseSchema: z.ZodObject<{
    accessToken: z.ZodString;
    refreshToken: z.ZodString;
    expiresIn: z.ZodNumber;
    user: z.ZodObject<{
        id: z.ZodString;
        email: z.ZodString;
        name: z.ZodString;
        phone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        shopName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodEnum<["active", "deactivated", "deleted"]>;
        isAdmin: z.ZodBoolean;
        isProfileComplete: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        status: "active" | "deactivated" | "deleted";
        id: string;
        email: string;
        name: string;
        isAdmin: boolean;
        isProfileComplete: boolean;
        phone?: string | null | undefined;
        shopName?: string | null | undefined;
        city?: string | null | undefined;
    }, {
        status: "active" | "deactivated" | "deleted";
        id: string;
        email: string;
        name: string;
        isAdmin: boolean;
        isProfileComplete: boolean;
        phone?: string | null | undefined;
        shopName?: string | null | undefined;
        city?: string | null | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    user: {
        status: "active" | "deactivated" | "deleted";
        id: string;
        email: string;
        name: string;
        isAdmin: boolean;
        isProfileComplete: boolean;
        phone?: string | null | undefined;
        shopName?: string | null | undefined;
        city?: string | null | undefined;
    };
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
}, {
    user: {
        status: "active" | "deactivated" | "deleted";
        id: string;
        email: string;
        name: string;
        isAdmin: boolean;
        isProfileComplete: boolean;
        phone?: string | null | undefined;
        shopName?: string | null | undefined;
        city?: string | null | undefined;
    };
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
}>;
export type TokenResponse = z.infer<typeof TokenResponseSchema>;
export declare const CompleteProfileRequestSchema: z.ZodObject<{
    phone: z.ZodString;
    shopName: z.ZodString;
    city: z.ZodString;
    termsAccepted: z.ZodLiteral<true>;
    privacyAccepted: z.ZodLiteral<true>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    shopName: string;
    city: string;
    termsAccepted: true;
    privacyAccepted: true;
}, {
    phone: string;
    shopName: string;
    city: string;
    termsAccepted: true;
    privacyAccepted: true;
}>;
export type CompleteProfileRequest = z.infer<typeof CompleteProfileRequestSchema>;
export declare const UpdateProfileRequestSchema: z.ZodObject<{
    phone: z.ZodOptional<z.ZodString>;
    shopName: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    phone?: string | undefined;
    shopName?: string | undefined;
    city?: string | undefined;
}, {
    phone?: string | undefined;
    shopName?: string | undefined;
    city?: string | undefined;
}>;
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;
export declare const UserProfileSchema: z.ZodObject<{
    id: z.ZodString;
    email: z.ZodString;
    name: z.ZodString;
    phone: z.ZodString;
    shopName: z.ZodString;
    city: z.ZodString;
    status: z.ZodEnum<["active", "deactivated", "deleted"]>;
    isAdmin: z.ZodBoolean;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    status: "active" | "deactivated" | "deleted";
    id: string;
    email: string;
    name: string;
    phone: string;
    shopName: string;
    city: string;
    isAdmin: boolean;
    createdAt: string;
    updatedAt: string;
}, {
    status: "active" | "deactivated" | "deleted";
    id: string;
    email: string;
    name: string;
    phone: string;
    shopName: string;
    city: string;
    isAdmin: boolean;
    createdAt: string;
    updatedAt: string;
}>;
export type UserProfile = z.infer<typeof UserProfileSchema>;
export declare const CategorySchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    normalizedName: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    isActive: z.ZodBoolean;
    entryCount: z.ZodOptional<z.ZodNumber>;
    subcategoryCount: z.ZodOptional<z.ZodNumber>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    deactivatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    normalizedName: string;
    isActive: boolean;
    description?: string | null | undefined;
    entryCount?: number | undefined;
    subcategoryCount?: number | undefined;
    deactivatedAt?: string | null | undefined;
}, {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    normalizedName: string;
    isActive: boolean;
    description?: string | null | undefined;
    entryCount?: number | undefined;
    subcategoryCount?: number | undefined;
    deactivatedAt?: string | null | undefined;
}>;
export type Category = z.infer<typeof CategorySchema>;
export declare const SubcategorySchema: z.ZodObject<{
    id: z.ZodString;
    categoryId: z.ZodString;
    name: z.ZodString;
    normalizedName: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    isActive: z.ZodBoolean;
    entryCount: z.ZodOptional<z.ZodNumber>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    deactivatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    normalizedName: string;
    isActive: boolean;
    categoryId: string;
    description?: string | null | undefined;
    entryCount?: number | undefined;
    deactivatedAt?: string | null | undefined;
}, {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    normalizedName: string;
    isActive: boolean;
    categoryId: string;
    description?: string | null | undefined;
    entryCount?: number | undefined;
    deactivatedAt?: string | null | undefined;
}>;
export type Subcategory = z.infer<typeof SubcategorySchema>;
export declare const CreateSubcategoryRequestSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    description?: string | null | undefined;
}, {
    name: string;
    description?: string | null | undefined;
}>;
export type CreateSubcategoryRequest = z.infer<typeof CreateSubcategoryRequestSchema>;
export declare const UpdateSubcategoryRequestSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    description?: string | null | undefined;
}, {
    name?: string | undefined;
    description?: string | null | undefined;
}>;
export type UpdateSubcategoryRequest = z.infer<typeof UpdateSubcategoryRequestSchema>;
export declare const CreateCategoryRequestSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    description?: string | null | undefined;
}, {
    name: string;
    description?: string | null | undefined;
}>;
export type CreateCategoryRequest = z.infer<typeof CreateCategoryRequestSchema>;
export declare const UpdateCategoryRequestSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    description?: string | null | undefined;
}, {
    name?: string | undefined;
    description?: string | null | undefined;
}>;
export type UpdateCategoryRequest = z.infer<typeof UpdateCategoryRequestSchema>;
export declare const CategoryEntrySchema: z.ZodObject<{
    id: z.ZodString;
    categoryId: z.ZodString;
    subcategoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    content: z.ZodString;
    isActive: z.ZodBoolean;
    displayOrder: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
    categoryId: string;
    content: string;
    displayOrder: number;
    subcategoryId?: string | null | undefined;
}, {
    id: string;
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
    categoryId: string;
    content: string;
    displayOrder: number;
    subcategoryId?: string | null | undefined;
}>;
export type CategoryEntry = z.infer<typeof CategoryEntrySchema>;
export declare const CreateCategoryEntriesRequestSchema: z.ZodObject<{
    text: z.ZodString;
    subcategoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    text: string;
    subcategoryId?: string | null | undefined;
}, {
    text: string;
    subcategoryId?: string | null | undefined;
}>;
export type CreateCategoryEntriesRequest = z.infer<typeof CreateCategoryEntriesRequestSchema>;
export declare const UpdateCategoryEntryRequestSchema: z.ZodObject<{
    content: z.ZodOptional<z.ZodString>;
    subcategoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    isActive: z.ZodOptional<z.ZodBoolean>;
    displayOrder: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    isActive?: boolean | undefined;
    subcategoryId?: string | null | undefined;
    content?: string | undefined;
    displayOrder?: number | undefined;
}, {
    isActive?: boolean | undefined;
    subcategoryId?: string | null | undefined;
    content?: string | undefined;
    displayOrder?: number | undefined;
}>;
export type UpdateCategoryEntryRequest = z.infer<typeof UpdateCategoryEntryRequestSchema>;
export declare const IssueReportTypeSchema: z.ZodEnum<["incorrect_information", "missing_entry", "wrong_category", "other"]>;
export type IssueReportType = z.infer<typeof IssueReportTypeSchema>;
export declare const IssueReportStatusSchema: z.ZodEnum<["open", "reviewing", "resolved", "rejected"]>;
export type IssueReportStatus = z.infer<typeof IssueReportStatusSchema>;
export declare const CreateIssueReportRequestSchema: z.ZodObject<{
    type: z.ZodEnum<["incorrect_information", "missing_entry", "wrong_category", "other"]>;
    categoryId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    entryId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "incorrect_information" | "missing_entry" | "wrong_category" | "other";
    description?: string | null | undefined;
    categoryId?: string | null | undefined;
    entryId?: string | null | undefined;
}, {
    type: "incorrect_information" | "missing_entry" | "wrong_category" | "other";
    description?: string | null | undefined;
    categoryId?: string | null | undefined;
    entryId?: string | null | undefined;
}>;
export type CreateIssueReportRequest = z.infer<typeof CreateIssueReportRequestSchema>;
export declare const UpdateIssueReportStatusRequestSchema: z.ZodObject<{
    status: z.ZodEnum<["open", "reviewing", "resolved", "rejected"]>;
}, "strip", z.ZodTypeAny, {
    status: "open" | "reviewing" | "resolved" | "rejected";
}, {
    status: "open" | "reviewing" | "resolved" | "rejected";
}>;
export type UpdateIssueReportStatusRequest = z.infer<typeof UpdateIssueReportStatusRequestSchema>;
export declare const AddAdminAllowlistRequestSchema: z.ZodObject<{
    email: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
}, {
    email: string;
}>;
export type AddAdminAllowlistRequest = z.infer<typeof AddAdminAllowlistRequestSchema>;
export declare const AppConfigResponseSchema: z.ZodObject<{
    isMaintenanceMode: z.ZodBoolean;
    maintenanceMessage: z.ZodString;
    minUserAppVersion: z.ZodString;
    latestUserAppVersion: z.ZodString;
    userAppUpdateUrl: z.ZodString;
    minAdminAppVersion: z.ZodString;
    latestAdminAppVersion: z.ZodString;
    adminAppUpdateUrl: z.ZodString;
    termsUrl: z.ZodString;
    privacyPolicyUrl: z.ZodString;
    accountDeletionUrl: z.ZodString;
    demoMode: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    isMaintenanceMode: boolean;
    maintenanceMessage: string;
    minUserAppVersion: string;
    latestUserAppVersion: string;
    userAppUpdateUrl: string;
    minAdminAppVersion: string;
    latestAdminAppVersion: string;
    adminAppUpdateUrl: string;
    termsUrl: string;
    privacyPolicyUrl: string;
    accountDeletionUrl: string;
    demoMode?: boolean | undefined;
}, {
    isMaintenanceMode: boolean;
    maintenanceMessage: string;
    minUserAppVersion: string;
    latestUserAppVersion: string;
    userAppUpdateUrl: string;
    minAdminAppVersion: string;
    latestAdminAppVersion: string;
    adminAppUpdateUrl: string;
    termsUrl: string;
    privacyPolicyUrl: string;
    accountDeletionUrl: string;
    demoMode?: boolean | undefined;
}>;
export type AppConfigResponse = z.infer<typeof AppConfigResponseSchema>;
export declare const AdSettingsSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    adsEnabled: z.ZodBoolean;
    adProvider: z.ZodString;
    admobAppId: z.ZodString;
    admobBannerId: z.ZodString;
    admobInterstitialId: z.ZodString;
    admobRewardedId: z.ZodString;
    showOnHome: z.ZodBoolean;
    showOnResults: z.ZodBoolean;
    showOnCatalog: z.ZodBoolean;
    bannerRefreshIntervalSec: z.ZodNumber;
    updatedAt: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    adsEnabled: boolean;
    adProvider: string;
    admobAppId: string;
    admobBannerId: string;
    admobInterstitialId: string;
    admobRewardedId: string;
    showOnHome: boolean;
    showOnResults: boolean;
    showOnCatalog: boolean;
    bannerRefreshIntervalSec: number;
    id?: string | undefined;
    updatedAt?: string | undefined;
}, {
    adsEnabled: boolean;
    adProvider: string;
    admobAppId: string;
    admobBannerId: string;
    admobInterstitialId: string;
    admobRewardedId: string;
    showOnHome: boolean;
    showOnResults: boolean;
    showOnCatalog: boolean;
    bannerRefreshIntervalSec: number;
    id?: string | undefined;
    updatedAt?: string | undefined;
}>;
export type AdSettings = z.infer<typeof AdSettingsSchema>;
export declare const UpdateAdSettingsRequestSchema: z.ZodObject<{
    adsEnabled: z.ZodOptional<z.ZodBoolean>;
    adProvider: z.ZodOptional<z.ZodString>;
    admobAppId: z.ZodOptional<z.ZodString>;
    admobBannerId: z.ZodOptional<z.ZodString>;
    admobInterstitialId: z.ZodOptional<z.ZodString>;
    admobRewardedId: z.ZodOptional<z.ZodString>;
    showOnHome: z.ZodOptional<z.ZodBoolean>;
    showOnResults: z.ZodOptional<z.ZodBoolean>;
    showOnCatalog: z.ZodOptional<z.ZodBoolean>;
    bannerRefreshIntervalSec: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    adsEnabled?: boolean | undefined;
    adProvider?: string | undefined;
    admobAppId?: string | undefined;
    admobBannerId?: string | undefined;
    admobInterstitialId?: string | undefined;
    admobRewardedId?: string | undefined;
    showOnHome?: boolean | undefined;
    showOnResults?: boolean | undefined;
    showOnCatalog?: boolean | undefined;
    bannerRefreshIntervalSec?: number | undefined;
}, {
    adsEnabled?: boolean | undefined;
    adProvider?: string | undefined;
    admobAppId?: string | undefined;
    admobBannerId?: string | undefined;
    admobInterstitialId?: string | undefined;
    admobRewardedId?: string | undefined;
    showOnHome?: boolean | undefined;
    showOnResults?: boolean | undefined;
    showOnCatalog?: boolean | undefined;
    bannerRefreshIntervalSec?: number | undefined;
}>;
export declare const CustomBannerSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    description: z.ZodString;
    imageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    targetUrl: z.ZodString;
    placement: z.ZodString;
    isActive: z.ZodBoolean;
    clickCount: z.ZodNumber;
    impressionCount: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    createdAt: string;
    updatedAt: string;
    description: string;
    isActive: boolean;
    title: string;
    targetUrl: string;
    placement: string;
    clickCount: number;
    impressionCount: number;
    imageUrl?: string | null | undefined;
}, {
    id: string;
    createdAt: string;
    updatedAt: string;
    description: string;
    isActive: boolean;
    title: string;
    targetUrl: string;
    placement: string;
    clickCount: number;
    impressionCount: number;
    imageUrl?: string | null | undefined;
}>;
export type CustomBanner = z.infer<typeof CustomBannerSchema>;
export declare const CreateCustomBannerRequestSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    imageUrl: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    targetUrl: z.ZodString;
    placement: z.ZodDefault<z.ZodEnum<["all", "home", "results", "catalog"]>>;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    description: string;
    isActive: boolean;
    title: string;
    targetUrl: string;
    placement: "all" | "home" | "results" | "catalog";
    imageUrl?: string | null | undefined;
}, {
    description: string;
    title: string;
    targetUrl: string;
    isActive?: boolean | undefined;
    imageUrl?: string | null | undefined;
    placement?: "all" | "home" | "results" | "catalog" | undefined;
}>;
export type CreateCustomBannerRequest = z.infer<typeof CreateCustomBannerRequestSchema>;
export declare const PopupDisplayFrequencySchema: z.ZodEnum<["once_per_session", "once_per_day", "always"]>;
export type PopupDisplayFrequency = z.infer<typeof PopupDisplayFrequencySchema>;
export declare const HomePopupConfigSchema: z.ZodObject<{
    isEnabled: z.ZodBoolean;
    title: z.ZodString;
    description: z.ZodString;
    imageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    actionText: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    actionUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    displayFrequency: z.ZodDefault<z.ZodEnum<["once_per_session", "once_per_day", "always"]>>;
    updatedAt: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    description: string;
    title: string;
    isEnabled: boolean;
    displayFrequency: "once_per_session" | "once_per_day" | "always";
    updatedAt?: string | undefined;
    imageUrl?: string | null | undefined;
    actionText?: string | null | undefined;
    actionUrl?: string | null | undefined;
}, {
    description: string;
    title: string;
    isEnabled: boolean;
    updatedAt?: string | undefined;
    imageUrl?: string | null | undefined;
    actionText?: string | null | undefined;
    actionUrl?: string | null | undefined;
    displayFrequency?: "once_per_session" | "once_per_day" | "always" | undefined;
}>;
export type HomePopupConfig = z.infer<typeof HomePopupConfigSchema>;
export declare const UpdateHomePopupConfigRequestSchema: z.ZodObject<{
    isEnabled: z.ZodOptional<z.ZodBoolean>;
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    imageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    actionText: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    actionUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    displayFrequency: z.ZodOptional<z.ZodEnum<["once_per_session", "once_per_day", "always"]>>;
}, "strip", z.ZodTypeAny, {
    description?: string | undefined;
    title?: string | undefined;
    imageUrl?: string | null | undefined;
    isEnabled?: boolean | undefined;
    actionText?: string | null | undefined;
    actionUrl?: string | null | undefined;
    displayFrequency?: "once_per_session" | "once_per_day" | "always" | undefined;
}, {
    description?: string | undefined;
    title?: string | undefined;
    imageUrl?: string | null | undefined;
    isEnabled?: boolean | undefined;
    actionText?: string | null | undefined;
    actionUrl?: string | null | undefined;
    displayFrequency?: "once_per_session" | "once_per_day" | "always" | undefined;
}>;
export type UpdateHomePopupConfigRequest = z.infer<typeof UpdateHomePopupConfigRequestSchema>;
export declare const SocialContactConfigSchema: z.ZodObject<{
    isEnabled: z.ZodBoolean;
    whatsappEnabled: z.ZodBoolean;
    whatsappValue: z.ZodString;
    instagramEnabled: z.ZodBoolean;
    instagramUrl: z.ZodString;
    telegramEnabled: z.ZodBoolean;
    telegramUrl: z.ZodString;
    updatedAt: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    isEnabled: boolean;
    whatsappEnabled: boolean;
    whatsappValue: string;
    instagramEnabled: boolean;
    instagramUrl: string;
    telegramEnabled: boolean;
    telegramUrl: string;
    updatedAt?: string | undefined;
}, {
    isEnabled: boolean;
    whatsappEnabled: boolean;
    whatsappValue: string;
    instagramEnabled: boolean;
    instagramUrl: string;
    telegramEnabled: boolean;
    telegramUrl: string;
    updatedAt?: string | undefined;
}>;
export type SocialContactConfig = z.infer<typeof SocialContactConfigSchema>;
export declare const UpdateSocialContactConfigRequestSchema: z.ZodObject<{
    isEnabled: z.ZodOptional<z.ZodBoolean>;
    whatsappEnabled: z.ZodOptional<z.ZodBoolean>;
    whatsappValue: z.ZodOptional<z.ZodString>;
    instagramEnabled: z.ZodOptional<z.ZodBoolean>;
    instagramUrl: z.ZodOptional<z.ZodString>;
    telegramEnabled: z.ZodOptional<z.ZodBoolean>;
    telegramUrl: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    isEnabled?: boolean | undefined;
    whatsappEnabled?: boolean | undefined;
    whatsappValue?: string | undefined;
    instagramEnabled?: boolean | undefined;
    instagramUrl?: string | undefined;
    telegramEnabled?: boolean | undefined;
    telegramUrl?: string | undefined;
}, {
    isEnabled?: boolean | undefined;
    whatsappEnabled?: boolean | undefined;
    whatsappValue?: string | undefined;
    instagramEnabled?: boolean | undefined;
    instagramUrl?: string | undefined;
    telegramEnabled?: boolean | undefined;
    telegramUrl?: string | undefined;
}>;
export type UpdateSocialContactConfigRequest = z.infer<typeof UpdateSocialContactConfigRequestSchema>;
//# sourceMappingURL=types.d.ts.map