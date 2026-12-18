import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import { setupTestEnvironment, cleanupTestEnvironment } from './test-helper';
import { FastifyInstance } from 'fastify';

describe('MobiMatch Category-Centric Backend API Test Suite', () => {
  let server: FastifyInstance;
  let request: ReturnType<typeof supertest>;

  let userToken: string;
  let userRefreshToken: string;
  let userId: string;

  let adminToken: string;

  let batteryCategoryId: string;
  let displayCategoryId: string;
  let batteryEntryId: string;

  beforeAll(async () => {
    const env = await setupTestEnvironment();
    server = env.server;
    request = supertest(server.server);
  });

  afterAll(async () => {
    await server.close();
    await cleanupTestEnvironment();
  });

  // ==========================================
  // 1. Health & App Config
  // ==========================================
  describe('Health & Config Endpoints', () => {
    it('GET /health/live returns 200 OK', async () => {
      const res = await request.get('/health/live');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });

    it('GET /health/ready returns 200 OK and DB ready', async () => {
      const res = await request.get('/health/ready');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ready');
      expect(res.body.database).toBe('ready');
    });

    it('GET /v1/app-config returns config payload', async () => {
      const res = await request.get('/v1/app-config');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('isMaintenanceMode');
      expect(res.body).toHaveProperty('minUserAppVersion');
      expect(res.body).toHaveProperty('demoMode');
    });
  });

  // ==========================================
  // 2. Authentication & Profile Flows
  // ==========================================
  describe('Authentication & Profile Flows', () => {
    it('allows normal user Google sign-in and sets incomplete profile initially', async () => {
      const res = await request.post('/v1/auth/google').send({
        idToken: 'mock-:technician1@example.com:sub-tech-1:John Tech',
        clientApp: 'user',
      });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.isProfileComplete).toBe(false);

      userToken = res.body.accessToken;
      userRefreshToken = res.body.refreshToken;
      userId = res.body.user.id;
    });

    it('completes user profile with phone, shopName, city, and legal acceptances', async () => {
      const res = await request
        .post('/v1/users/complete-profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          phone: '+919876543210',
          shopName: 'Star Mobile Repair',
          city: 'Mumbai',
          termsAccepted: true,
          privacyAccepted: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.isProfileComplete).toBe(true);
      expect(res.body.shopName).toBe('Star Mobile Repair');
    });

    it('denies non-allowlisted user from signing into Admin App', async () => {
      const res = await request.post('/v1/auth/google').send({
        idToken: 'mock-:outsider@example.com:sub-out-1:Outsider',
        clientApp: 'admin',
      });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ADMIN_ACCESS_DENIED');
    });

    it('allows allowlisted admin to sign into Admin App', async () => {
      const res = await request.post('/v1/auth/google').send({
        idToken: 'mock-:admin@mobimatch.local:sub-admin-999:Super Admin',
        clientApp: 'admin',
      });

      expect(res.status).toBe(200);
      expect(res.body.user.isAdmin).toBe(true);
      adminToken = res.body.accessToken;
    });

    it('supports multi-device refresh token rotation', async () => {
      const res = await request.post('/v1/auth/refresh').send({
        refreshToken: userRefreshToken,
      });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.refreshToken).not.toBe(userRefreshToken);

      userToken = res.body.accessToken;
      userRefreshToken = res.body.refreshToken;
    });
  });

  // ==========================================
  // 3. Category & Entry Management + Critical Search & Isolation
  // ==========================================
  describe('Categories & Plain-Text Entries', () => {
    it('Admin can create categories (Battery and Display) and rejects duplicates', async () => {
      const batRes = await request
        .post('/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Battery', description: 'Mobile batteries' });
      expect(batRes.status).toBe(201);
      batteryCategoryId = batRes.body.id;

      const dispRes = await request
        .post('/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Display', description: 'LCD & OLED combos' });
      expect(dispRes.status).toBe(201);
      displayCategoryId = dispRes.body.id;

      // Duplicate category rejected with 409
      const dupRes = await request
        .post('/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: '  battery  ' });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('CATEGORY_ALREADY_EXISTS');
    });

    it('Admin can add multiline plain-text entries without splitting on "="', async () => {
      const batEntries = await request
        .post(`/v1/admin/categories/${batteryCategoryId}/entries`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          text: [
            'BT6829G = Redmi Note 9 Pro = Vivo Y30',
            'BN46 = Redmi Note 8 = Redmi 8',
            'EB-BA505ABU = Samsung A50 = Samsung A30s',
          ].join('\n'),
        });

      expect(batEntries.status).toBe(201);
      expect(batEntries.body.createdCount).toBe(3);
      batteryEntryId = batEntries.body.created[0].id;
      expect(batEntries.body.created[0].content).toBe('BT6829G = Redmi Note 9 Pro = Vivo Y30');

      const dispEntries = await request
        .post(`/v1/admin/categories/${displayCategoryId}/entries`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          text: [
            'Redmi Note 9 Pro = Redmi Note 10',
            'Samsung A50 = Samsung A30s',
          ].join('\n'),
        });

      expect(dispEntries.status).toBe(201);
      expect(dispEntries.body.createdCount).toBe(2);
    });

    it('Public GET /v1/categories returns active categories alphabetically and supports name search', async () => {
      const res = await request.get('/v1/categories');
      expect(res.status).toBe(200);
      expect(res.body.map((c: any) => c.name)).toEqual(['Battery', 'Display']);

      const searchRes = await request.get('/v1/categories?q=bat');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.length).toBe(1);
      expect(searchRes.body[0].name).toBe('Battery');
    });

    it('CRITICAL SEARCH TEST: searching Vivo Y30 or BT6829G in Battery returns the COMPLETE original entry', async () => {
      const res1 = await request.get(`/v1/categories/${batteryCategoryId}/entries?q=Vivo%20Y30`);
      expect(res1.status).toBe(200);
      expect(res1.body.length).toBe(1);
      expect(res1.body[0].content).toBe('BT6829G = Redmi Note 9 Pro = Vivo Y30');

      const res2 = await request.get(`/v1/categories/${batteryCategoryId}/entries?q=bt6829g`);
      expect(res2.status).toBe(200);
      expect(res2.body.length).toBe(1);
      expect(res2.body[0].content).toBe('BT6829G = Redmi Note 9 Pro = Vivo Y30');
    });

    it('CATEGORY ISOLATION TEST: searching Redmi Note 9 Pro in Battery vs Display never leaks across categories', async () => {
      const batRes = await request.get(
        `/v1/categories/${batteryCategoryId}/entries?q=Redmi%20Note%209%20Pro`
      );
      expect(batRes.status).toBe(200);
      expect(batRes.body.length).toBe(1);
      expect(batRes.body[0].content).toBe('BT6829G = Redmi Note 9 Pro = Vivo Y30');

      const dispRes = await request.get(
        `/v1/categories/${displayCategoryId}/entries?q=Redmi%20Note%209%20Pro`
      );
      expect(dispRes.status).toBe(200);
      expect(dispRes.body.length).toBe(1);
      expect(dispRes.body[0].content).toBe('Redmi Note 9 Pro = Redmi Note 10');
    });

    it('Admin can edit, deactivate, reactivate, and delete entries', async () => {
      const patchRes = await request
        .patch(`/v1/admin/entries/${batteryEntryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ content: 'BT6829G = Redmi Note 9 Pro = Vivo Y30 (Updated)' });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.content).toBe('BT6829G = Redmi Note 9 Pro = Vivo Y30 (Updated)');

      // Deactivate entry -> hidden from public
      await request
        .post(`/v1/admin/entries/${batteryEntryId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const afterDeactivate = await request.get(
        `/v1/categories/${batteryCategoryId}/entries?q=BT6829G`
      );
      expect(afterDeactivate.body.length).toBe(0);

      // Reactivate entry -> visible again
      await request
        .post(`/v1/admin/entries/${batteryEntryId}/activate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const afterActivate = await request.get(
        `/v1/categories/${batteryCategoryId}/entries?q=BT6829G`
      );
      expect(afterActivate.body.length).toBe(1);
    });

    it('Deactivating a category hides it from public users while preserving its entries', async () => {
      await request
        .post(`/v1/admin/categories/${displayCategoryId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const publicCats = await request.get('/v1/categories');
      expect(publicCats.body.some((c: any) => c.id === displayCategoryId)).toBe(false);

      const publicEntries = await request.get(`/v1/categories/${displayCategoryId}/entries`);
      expect(publicEntries.status).toBe(404);

      // Reactivate -> entries are still intact
      await request
        .post(`/v1/admin/categories/${displayCategoryId}/activate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const restoredEntries = await request.get(`/v1/categories/${displayCategoryId}/entries`);
      expect(restoredEntries.status).toBe(200);
      expect(restoredEntries.body.length).toBe(2);
    });
  });

  // ==========================================
  // 4. Issue Reporting
  // ==========================================
  describe('Issue Reporting', () => {
    let reportId: string;

    it('Authenticated user can submit a category/entry issue report', async () => {
      const res = await request
        .post('/v1/reports')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'incorrect_information',
          categoryId: batteryCategoryId,
          entryId: batteryEntryId,
          description: 'Connector pin count differs',
        });

      expect(res.status).toBe(201);
      reportId = res.body.reportId;
    });

    it('Admin can list reports with category/entry context and update status', async () => {
      const listRes = await request
        .get('/v1/admin/reports')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.length).toBeGreaterThan(0);

      const patchRes = await request
        .patch(`/v1/admin/reports/${reportId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'resolved' });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.status).toBe('resolved');
    });
  });

  // ==========================================
  // 5. Admin Allowlist & User Account Controls
  // ==========================================
  describe('Admin Allowlist & User Controls', () => {
    it('immediate allowlist revocation blocks removed admin token', async () => {
      const addRes = await request
        .post('/v1/admin/admins')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'tempadmin@mobimatch.local' });
      const tempAdminId = addRes.body.id;

      const authRes = await request.post('/v1/auth/google').send({
        idToken: 'mock-:tempadmin@mobimatch.local:sub-temp-100:Temp Admin',
        clientApp: 'admin',
      });
      const tempToken = authRes.body.accessToken;

      const okRes = await request
        .get('/v1/admin/categories')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(okRes.status).toBe(200);

      await request
        .delete(`/v1/admin/admins/${tempAdminId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const blockedRes = await request
        .get('/v1/admin/categories')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.error.code).toBe('ADMIN_ACCESS_REVOKED');
    });

    it('admin can deactivate and reactivate user accounts', async () => {
      await request
        .post(`/v1/admin/users/${userId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const blocked = await request
        .get('/v1/users/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(blocked.status).toBe(403);

      await request
        .post(`/v1/admin/users/${userId}/reactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      const restored = await request
        .get('/v1/users/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(restored.status).toBe(200);
    });

    it('DELETE /v1/users/me deletes account and revokes sessions', async () => {
      const res = await request
        .delete('/v1/users/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);

      const refreshRes = await request
        .post('/v1/auth/refresh')
        .send({ refreshToken: userRefreshToken });
      expect(refreshRes.status).toBe(401);
    });
  });

  // ==========================================
  // 6. Advertisement & Monetization Regression Suite
  // ==========================================
  describe('Advertisement & Monetization Regression', () => {
    let createdBannerId: string;

    it('GET /v1/ads/config returns active ad settings', async () => {
      const res = await request.get('/v1/ads/config');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('adsEnabled');
      expect(res.body).toHaveProperty('admobBannerId');
      expect(Array.isArray(res.body.customBanners)).toBe(true);
    });

    it('Admin can update ad settings and create/update/delete custom house banners', async () => {
      const putRes = await request
        .put('/v1/admin/ads/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ adsEnabled: true, adProvider: 'hybrid' });
      expect(putRes.status).toBe(200);
      expect(putRes.body.adProvider).toBe('hybrid');

      const postBanner = await request
        .post('/v1/admin/ads/banners')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Jhankar Mobile Wholesale',
          description: 'Original batteries and displays',
          targetUrl: 'https://wa.me/919461000000',
          placement: 'all',
          isActive: true,
        });
      expect(postBanner.status).toBe(201);
      createdBannerId = postBanner.body.id;

      const clickRes = await request.post(`/v1/ads/banners/${createdBannerId}/click`).send();
      expect(clickRes.status).toBe(200);

      const delRes = await request
        .delete(`/v1/admin/ads/banners/${createdBannerId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
    });
  });

  // ==========================================
  // 7. Legal Pages & Demo Mode Auth
  // ==========================================
  describe('Legal Pages & Demo Mode Auth', () => {
    it('GET /privacy serves privacy policy with Contact.mobimatch@gmail.com', async () => {
      const res = await request.get('/privacy');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Contact.mobimatch@gmail.com');
    });

    it('POST /v1/auth/demo respects DEMO_MODE flag', async () => {
      const disabledRes = await request
        .post('/v1/auth/demo')
        .send({ email: 'test@mobimatch.local', clientApp: 'user' });
      expect(disabledRes.status).toBe(403);

      const { config } = await import('../src/config');
      const prev = config.demoMode;
      config.demoMode = true;
      try {
        const okRes = await request
          .post('/v1/auth/demo')
          .send({ email: 'test@mobimatch.local', clientApp: 'user' });
        expect(okRes.status).toBe(200);
        expect(okRes.body.user.email).toBe('test@mobimatch.local');
      } finally {
        config.demoMode = prev;
      }
    });
  });

  // ==========================================
  // 8. Optional Subcategories (Composite Unique Key)
  // ==========================================
  describe('Optional Subcategories', () => {
    it('allows same subcategory name across different categories, rejects duplicate in same category, and scopes entries', async () => {
      const catARes = await request
        .post('/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Charging Flex' });
      expect(catARes.status).toBe(201);
      const catAId = catARes.body.id;

      const catBRes = await request
        .post('/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Speaker' });
      expect(catBRes.status).toBe(201);
      const catBId = catBRes.body.id;

      // Same subcategory name "Original" in two different categories succeeds
      const subARes = await request
        .post(`/v1/admin/categories/${catAId}/subcategories`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Original' });
      expect(subARes.status).toBe(201);
      const subAId = subARes.body.id;

      const subBRes = await request
        .post(`/v1/admin/categories/${catBId}/subcategories`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Original' });
      expect(subBRes.status).toBe(201);

      // Duplicate "Original" in the SAME category returns 409
      const dupRes = await request
        .post(`/v1/admin/categories/${catAId}/subcategories`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'original' });
      expect(dupRes.status).toBe(409);

      // Add subcategory entry vs direct entry
      await request
        .post(`/v1/admin/categories/${catAId}/entries`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ text: 'CF-ORIG-1 = Redmi Note 10', subcategoryId: subAId });

      await request
        .post(`/v1/admin/categories/${catAId}/entries`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ text: 'CF-DIRECT-1 = Universal Flex' });

      const subEntriesRes = await request.get(
        `/v1/categories/${catAId}/entries?subcategoryId=${subAId}`
      );
      expect(subEntriesRes.status).toBe(200);
      expect(subEntriesRes.body).toHaveLength(1);
      expect(subEntriesRes.body[0].content).toBe('CF-ORIG-1 = Redmi Note 10');

      const directEntriesRes = await request.get(
        `/v1/categories/${catAId}/entries?subcategoryId=none`
      );
      expect(directEntriesRes.status).toBe(200);
      expect(directEntriesRes.body).toHaveLength(1);
      expect(directEntriesRes.body[0].content).toBe('CF-DIRECT-1 = Universal Flex');
    });
  });

  // ==========================================
  // 9. Home Popup & Social Contact Config
  // ==========================================
  describe('Home Popup & Social Contact Config', () => {
    it('enforces admin allowlist and serves updated popup & social configs publicly', async () => {
      // Non-admin user cannot update popup or social config
      const unauthPopup = await request
        .put('/v1/admin/popup/settings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ isEnabled: true, title: 'Hack' });
      expect(unauthPopup.status).toBe(403);

      const unauthSocial = await request
        .put('/v1/admin/social/settings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ isEnabled: true });
      expect(unauthSocial.status).toBe(403);

      // Admin updates popup settings
      const putPopup = await request
        .put('/v1/admin/popup/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isEnabled: true,
          title: 'Festive Wholesale Offer',
          description: 'Up to 20% off OCA glass combos.',
          actionText: 'Order Now',
          actionUrl: 'https://wa.me/919876543210',
          displayFrequency: 'once_per_session',
        });
      expect(putPopup.status).toBe(200);
      expect(putPopup.body.isEnabled).toBe(true);

      const pubPopup = await request.get('/v1/popup/config');
      expect(pubPopup.status).toBe(200);
      expect(pubPopup.body.isEnabled).toBe(true);
      expect(pubPopup.body.title).toBe('Festive Wholesale Offer');

      // Admin updates social contact settings
      const putSocial = await request
        .put('/v1/admin/social/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isEnabled: true,
          whatsappEnabled: true,
          whatsappValue: '+919876543210',
          instagramEnabled: true,
          instagramUrl: 'https://instagram.com/jhankarmobile',
          telegramEnabled: false,
          telegramUrl: '',
        });
      expect(putSocial.status).toBe(200);

      const pubSocial = await request.get('/v1/social/config');
      expect(pubSocial.status).toBe(200);
      expect(pubSocial.body.isEnabled).toBe(true);
      expect(pubSocial.body.whatsappEnabled).toBe(true);
      expect(pubSocial.body.instagramEnabled).toBe(true);
      expect(pubSocial.body.telegramEnabled).toBe(false);
    });
  });
});
