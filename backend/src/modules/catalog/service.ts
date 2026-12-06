import { eq, and, asc, ilike, ne, sql, isNull } from 'drizzle-orm';
import { getDb } from '../../db';
import { categories, subcategories, categoryEntries } from '../../db/schema';
import { getCache, setCache, invalidateCatalogCache } from '../../cache';
import { normalizeText, splitMultilineEntries } from '@mobimatch/api-contracts';

// ==========================================
// Public Category & Entry Queries
// ==========================================

export async function getActiveCategories(query?: string) {
  const q = query ? query.trim() : '';
  const cacheKey = q ? `mobimatch:categories:q:${q.toLowerCase()}` : 'mobimatch:categories:all';
  const cached = await getCache<any[]>(cacheKey);
  if (cached) return cached;

  const db = getDb();
  const whereClause = q
    ? and(eq(categories.isActive, true), ilike(categories.name, `%${q}%`))
    : eq(categories.isActive, true);

  const result = await db
    .select({
      id: categories.id,
      name: categories.name,
      normalizedName: categories.normalizedName,
      description: categories.description,
      isActive: categories.isActive,
      createdAt: categories.createdAt,
      updatedAt: categories.updatedAt,
      subcategoryCount: sql<number>`CAST(COUNT(${subcategories.id}) FILTER (WHERE ${subcategories.isActive} = true) AS INTEGER)`,
    })
    .from(categories)
    .leftJoin(subcategories, eq(subcategories.categoryId, categories.id))
    .where(whereClause)
    .groupBy(categories.id)
    .orderBy(asc(categories.name));

  await setCache(cacheKey, result, 300);
  return result;
}

export async function getActiveCategoryById(categoryId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.isActive, true)))
    .limit(1);
  return rows[0] || null;
}

export async function getActiveSubcategoriesByCategory(categoryId: string, query?: string) {
  const q = query ? query.trim() : '';
  const cacheKey = q
    ? `mobimatch:subcategories:${categoryId}:q:${q.toLowerCase()}`
    : `mobimatch:subcategories:${categoryId}:all`;
  const cached = await getCache<any[]>(cacheKey);
  if (cached) return cached;

  const cat = await getActiveCategoryById(categoryId);
  if (!cat) return null;

  const db = getDb();
  const whereClause = q
    ? and(
        eq(subcategories.categoryId, categoryId),
        eq(subcategories.isActive, true),
        ilike(subcategories.name, `%${q}%`)
      )
    : and(eq(subcategories.categoryId, categoryId), eq(subcategories.isActive, true));

  const result = await db
    .select({
      id: subcategories.id,
      categoryId: subcategories.categoryId,
      name: subcategories.name,
      normalizedName: subcategories.normalizedName,
      description: subcategories.description,
      isActive: subcategories.isActive,
      createdAt: subcategories.createdAt,
      updatedAt: categories.updatedAt,
    })
    .from(subcategories)
    .innerJoin(categories, eq(categories.id, subcategories.categoryId))
    .where(whereClause)
    .orderBy(asc(subcategories.name));

  await setCache(cacheKey, result, 300);
  return result;
}

export async function getActiveEntriesByCategory(
  categoryId: string,
  query?: string,
  subcategoryId?: string
) {
  const q = query ? query.trim() : '';
  const subKey = subcategoryId || 'any';
  const cacheKey = q
    ? `mobimatch:cat-entries:${categoryId}:${subKey}:q:${q.toLowerCase()}`
    : `mobimatch:cat-entries:${categoryId}:${subKey}:all`;

  const cached = await getCache<any[]>(cacheKey);
  if (cached) return cached;

  const db = getDb();

  // Ensure parent category exists and is active
  const cat = await getActiveCategoryById(categoryId);
  if (!cat) {
    return null;
  }

  const conditions: any[] = [
    eq(categoryEntries.categoryId, categoryId),
    eq(categoryEntries.isActive, true),
  ];

  if (subcategoryId === 'none') {
    conditions.push(isNull(categoryEntries.subcategoryId));
  } else if (subcategoryId) {
    const subRows = await db
      .select({ id: subcategories.id })
      .from(subcategories)
      .where(
        and(
          eq(subcategories.id, subcategoryId),
          eq(subcategories.categoryId, categoryId),
          eq(subcategories.isActive, true)
        )
      )
      .limit(1);
    if (subRows.length === 0) return null;
    conditions.push(eq(categoryEntries.subcategoryId, subcategoryId));
  }

  if (q) {
    conditions.push(ilike(categoryEntries.content, `%${q}%`));
  }

  const entries = await db
    .select({
      id: categoryEntries.id,
      categoryId: categoryEntries.categoryId,
      subcategoryId: categoryEntries.subcategoryId,
      content: categoryEntries.content,
      isActive: categoryEntries.isActive,
      displayOrder: categoryEntries.displayOrder,
      createdAt: categoryEntries.createdAt,
      updatedAt: categoryEntries.updatedAt,
    })
    .from(categoryEntries)
    .where(and(...conditions))
    .orderBy(asc(categoryEntries.displayOrder), asc(categoryEntries.createdAt))
    .limit(500);

  await setCache(cacheKey, entries, 300);
  return entries;
}

// ==========================================
// Admin Category Management
// ==========================================

export async function getAllCategoriesAdmin() {
  const db = getDb();
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      normalizedName: categories.normalizedName,
      description: categories.description,
      isActive: categories.isActive,
      createdAt: categories.createdAt,
      updatedAt: categories.updatedAt,
      deactivatedAt: categories.deactivatedAt,
      entryCount: sql<number>`CAST(COUNT(DISTINCT ${categoryEntries.id}) AS INTEGER)`,
      subcategoryCount: sql<number>`CAST(COUNT(DISTINCT ${subcategories.id}) AS INTEGER)`,
    })
    .from(categories)
    .leftJoin(categoryEntries, eq(categoryEntries.categoryId, categories.id))
    .leftJoin(subcategories, eq(subcategories.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.name));

  return rows;
}

export async function createCategory(name: string, description?: string | null) {
  const db = getDb();
  const trimmed = name.trim();
  const normalized = normalizeText(trimmed);

  const existing = await db
    .select()
    .from(categories)
    .where(eq(categories.normalizedName, normalized))
    .limit(1);

  if (existing.length > 0) {
    const err: any = new Error(`Category "${existing[0].name}" already exists.`);
    err.code = 'CATEGORY_ALREADY_EXISTS';
    err.statusCode = 409;
    err.existingCategory = existing[0];
    throw err;
  }

  const [created] = await db
    .insert(categories)
    .values({
      name: trimmed,
      normalizedName: normalized,
      description: description?.trim() || null,
      isActive: true,
    })
    .returning();

  await invalidateCatalogCache();
  return created;
}

export async function updateCategory(
  id: string,
  data: { name?: string; description?: string | null }
) {
  const db = getDb();
  const existing = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (existing.length === 0) {
    const err: any = new Error('Category not found');
    err.code = 'CATEGORY_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const updateFields: Record<string, any> = { updatedAt: new Date() };

  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    const normalized = normalizeText(trimmed);
    const collision = await db
      .select()
      .from(categories)
      .where(and(eq(categories.normalizedName, normalized), ne(categories.id, id)))
      .limit(1);

    if (collision.length > 0) {
      const err: any = new Error(`Another category named "${collision[0].name}" already exists.`);
      err.code = 'CATEGORY_ALREADY_EXISTS';
      err.statusCode = 409;
      throw err;
    }
    updateFields.name = trimmed;
    updateFields.normalizedName = normalized;
  }

  if (data.description !== undefined) {
    updateFields.description = data.description ? data.description.trim() : null;
  }

  const [updated] = await db
    .update(categories)
    .set(updateFields)
    .where(eq(categories.id, id))
    .returning();

  await invalidateCatalogCache();
  return updated;
}

export async function setCategoryActiveStatus(id: string, isActive: boolean) {
  const db = getDb();
  const [updated] = await db
    .update(categories)
    .set({
      isActive,
      deactivatedAt: isActive ? null : new Date(),
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  await invalidateCatalogCache();
  return updated;
}

// ==========================================
// Admin Subcategory Management
// ==========================================

export async function getSubcategoriesByCategoryAdmin(categoryId: string) {
  const db = getDb();
  return db
    .select({
      id: subcategories.id,
      categoryId: subcategories.categoryId,
      name: subcategories.name,
      normalizedName: subcategories.normalizedName,
      description: subcategories.description,
      isActive: subcategories.isActive,
      createdAt: subcategories.createdAt,
      updatedAt: subcategories.updatedAt,
      deactivatedAt: subcategories.deactivatedAt,
      entryCount: sql<number>`CAST(COUNT(${categoryEntries.id}) AS INTEGER)`,
    })
    .from(subcategories)
    .leftJoin(categoryEntries, eq(categoryEntries.subcategoryId, subcategories.id))
    .where(eq(subcategories.categoryId, categoryId))
    .groupBy(subcategories.id)
    .orderBy(asc(subcategories.name));
}

export async function createSubcategoryAdmin(
  categoryId: string,
  name: string,
  description?: string | null
) {
  const db = getDb();
  const cat = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (cat.length === 0) {
    const err: any = new Error('Parent category not found');
    err.code = 'CATEGORY_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const trimmed = name.trim();
  const normalized = normalizeText(trimmed);

  // Uniqueness is scoped to (categoryId, normalizedName) so different categories can share subcategory names
  const existing = await db
    .select()
    .from(subcategories)
    .where(and(eq(subcategories.categoryId, categoryId), eq(subcategories.normalizedName, normalized)))
    .limit(1);

  if (existing.length > 0) {
    const err: any = new Error(
      `Subcategory "${existing[0].name}" already exists in this category`
    );
    err.code = 'SUBCATEGORY_ALREADY_EXISTS';
    err.statusCode = 409;
    err.existingSubcategory = existing[0];
    throw err;
  }

  const [created] = await db
    .insert(subcategories)
    .values({
      categoryId,
      name: trimmed,
      normalizedName: normalized,
      description: description ? description.trim() : null,
      isActive: true,
    })
    .returning();

  await invalidateCatalogCache();
  return created;
}

export async function updateSubcategoryAdmin(
  id: string,
  data: { name?: string; description?: string | null }
) {
  const db = getDb();
  const existing = await db.select().from(subcategories).where(eq(subcategories.id, id)).limit(1);
  if (existing.length === 0) {
    const err: any = new Error('Subcategory not found');
    err.code = 'SUBCATEGORY_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const updateFields: Record<string, any> = { updatedAt: new Date() };
  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    const normalized = normalizeText(trimmed);
    const conflict = await db
      .select({ id: subcategories.id })
      .from(subcategories)
      .where(
        and(
          eq(subcategories.categoryId, existing[0].categoryId),
          eq(subcategories.normalizedName, normalized),
          ne(subcategories.id, id)
        )
      )
      .limit(1);

    if (conflict.length > 0) {
      const err: any = new Error(`Subcategory "${trimmed}" already exists in this category`);
      err.code = 'SUBCATEGORY_ALREADY_EXISTS';
      err.statusCode = 409;
      throw err;
    }
    updateFields.name = trimmed;
    updateFields.normalizedName = normalized;
  }

  if (data.description !== undefined) {
    updateFields.description = data.description ? data.description.trim() : null;
  }

  const [updated] = await db
    .update(subcategories)
    .set(updateFields)
    .where(eq(subcategories.id, id))
    .returning();

  await invalidateCatalogCache();
  return updated;
}

export async function setSubcategoryActiveStatus(id: string, isActive: boolean) {
  const db = getDb();
  const [updated] = await db
    .update(subcategories)
    .set({
      isActive,
      deactivatedAt: isActive ? null : new Date(),
      updatedAt: new Date(),
    })
    .where(eq(subcategories.id, id))
    .returning();

  await invalidateCatalogCache();
  return updated;
}

export async function deleteSubcategoryAdmin(id: string) {
  const db = getDb();
  await db.delete(subcategories).where(eq(subcategories.id, id));
  await invalidateCatalogCache();
  return { success: true };
}

// ==========================================
// Admin Category Entry Management
// ==========================================

export async function getEntriesByCategoryAdmin(categoryId: string, subcategoryId?: string) {
  const db = getDb();
  const conditions: any[] = [eq(categoryEntries.categoryId, categoryId)];
  if (subcategoryId === 'none') {
    conditions.push(isNull(categoryEntries.subcategoryId));
  } else if (subcategoryId) {
    conditions.push(eq(categoryEntries.subcategoryId, subcategoryId));
  }
  return db
    .select()
    .from(categoryEntries)
    .where(and(...conditions))
    .orderBy(asc(categoryEntries.displayOrder), asc(categoryEntries.createdAt));
}

export async function createEntriesAdmin(
  categoryId: string,
  rawText: string,
  subcategoryId?: string | null
) {
  const db = getDb();

  const cat = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (cat.length === 0) {
    const err: any = new Error('Category not found');
    err.code = 'CATEGORY_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  if (subcategoryId) {
    const sub = await db
      .select({ id: subcategories.id })
      .from(subcategories)
      .where(and(eq(subcategories.id, subcategoryId), eq(subcategories.categoryId, categoryId)))
      .limit(1);
    if (sub.length === 0) {
      const err: any = new Error('Subcategory not found in this category');
      err.code = 'SUBCATEGORY_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
  }

  const lines = splitMultilineEntries(rawText);
  if (lines.length === 0) {
    const err: any = new Error('Please enter at least one non-empty entry line.');
    err.code = 'EMPTY_ENTRIES';
    err.statusCode = 400;
    throw err;
  }

  // Load existing entries in this category/subcategory scope to prevent accidental duplicates
  const scopeCondition = subcategoryId
    ? and(eq(categoryEntries.categoryId, categoryId), eq(categoryEntries.subcategoryId, subcategoryId))
    : and(eq(categoryEntries.categoryId, categoryId), isNull(categoryEntries.subcategoryId));

  const existingEntries = await db
    .select({ content: categoryEntries.content, displayOrder: categoryEntries.displayOrder })
    .from(categoryEntries)
    .where(scopeCondition);

  const existingSet = new Set(existingEntries.map((e) => e.content.trim().toLowerCase()));
  let nextOrder = existingEntries.reduce((max, e) => Math.max(max, e.displayOrder), 0) + 1;

  const toInsert: {
    categoryId: string;
    subcategoryId: string | null;
    content: string;
    isActive: boolean;
    displayOrder: number;
  }[] = [];
  const skippedDuplicates: string[] = [];

  for (const line of lines) {
    const key = line.toLowerCase();
    if (existingSet.has(key)) {
      skippedDuplicates.push(line);
      continue;
    }
    existingSet.add(key);
    toInsert.push({
      categoryId,
      subcategoryId: subcategoryId || null,
      content: line, // Preserve exact trimmed plain text (no splitting on '=', no rewriting)
      isActive: true,
      displayOrder: nextOrder++,
    });
  }

  let created: any[] = [];
  if (toInsert.length > 0) {
    created = await db.insert(categoryEntries).values(toInsert).returning();
    await invalidateCatalogCache();
  }

  return {
    createdCount: created.length,
    skippedDuplicatesCount: skippedDuplicates.length,
    created,
    skippedDuplicates,
  };
}

export async function updateEntryAdmin(
  id: string,
  data: { content?: string; subcategoryId?: string | null; isActive?: boolean; displayOrder?: number }
) {
  const db = getDb();
  const existing = await db
    .select()
    .from(categoryEntries)
    .where(eq(categoryEntries.id, id))
    .limit(1);

  if (existing.length === 0) {
    const err: any = new Error('Category entry not found');
    err.code = 'ENTRY_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const updateFields: Record<string, any> = { updatedAt: new Date() };
  if (data.content !== undefined) {
    const trimmed = data.content.trim();
    if (!trimmed) {
      const err: any = new Error('Entry content cannot be empty');
      err.code = 'INVALID_ENTRY';
      err.statusCode = 400;
      throw err;
    }
    updateFields.content = trimmed;
  }
  if (data.subcategoryId !== undefined) updateFields.subcategoryId = data.subcategoryId;
  if (data.isActive !== undefined) updateFields.isActive = data.isActive;
  if (data.displayOrder !== undefined) updateFields.displayOrder = data.displayOrder;

  const [updated] = await db
    .update(categoryEntries)
    .set(updateFields)
    .where(eq(categoryEntries.id, id))
    .returning();

  await invalidateCatalogCache();
  return updated;
}

export async function setEntryActiveStatus(id: string, isActive: boolean) {
  return updateEntryAdmin(id, { isActive });
}

export async function deleteEntryAdmin(id: string) {
  const db = getDb();
  await db.delete(categoryEntries).where(eq(categoryEntries.id, id));
  await invalidateCatalogCache();
  return { success: true };
}
