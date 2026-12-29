import { trafficSeries, trafficBreakdown } from "./traffic.server";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { db } from "./db";
import { adminEmail, requireAdmin } from "./admin-access.server";
import { attachImages, isImageReference, readHeroImages } from "./catalog-media.server";
import { clearCatalogCache } from "./catalog";
import { DEFAULT_SECTORS_DATA } from "@/data/defaultIndustries";

const adminDataSchema = z.object({
  token: z.string(),
});

const toggleStatusSchema = z.object({
  token: z.string(),
  id: z.string(),
  status: z.enum(["Active", "In Progress", "Completed", "Quoted", "Follow-up", "Lost"]),
});

export const toggleInquiryStatus = createServerFn({ method: "POST" })
  .validator(toggleStatusSchema.parse)
  .handler(async ({ data }) => {
    const { token, id, status } = data;

    // Verify Authentication
    await requireAdmin(token);

    // Update in Database
    const [updated] = await db.$transaction([
      db.inquiry.update({
        where: { id },
        data: { status },
        select: { id: true, status: true },
      }),
      db.adminActivity.create({ data: { action: "Inquiry moved to " + status } }),
    ]);

    return updated;
  });

// ----------------------------------------------------
// CATALOG MANAGEMENT (Categories)
// ----------------------------------------------------

const categorySchema = z.object({
  token: z.string(),
  id: z.string().optional(),
  slug: z.string(),
  name: z.string(),
  short: z.string(),
  description: z.string(),
  image: z.string().optional(),
  isHidden: z.boolean().optional(),
  priority: z.number(),
});

export const upsertCategory = createServerFn({ method: "POST" })
  .validator(categorySchema.parse)
  .handler(async ({ data }) => {
    const { token, id, ...rest } = data;
    await requireAdmin(token);

    let result;
    if (id) {
      if (isImageReference(rest.image)) delete rest.image;
      result = await db.category.update({ where: { id }, data: rest as any });
    } else {
      result = await db.category.create({ data: { ...rest, image: rest.image || "" } as any });
    }
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Save category" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }).parse)
  .handler(async ({ data }) => {
    const { token, id } = data;
    await requireAdmin(token);

    const result = await db.category.update({ where: { id }, data: { isDeleted: true } });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Delete category" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const restoreCategory = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }).parse)
  .handler(async ({ data }) => {
    const { token, id } = data;
    await requireAdmin(token);

    const result = await db.category.update({ where: { id }, data: { isDeleted: false } });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Restore category" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const updateCategoryPriorities = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string(),
      updates: z.array(z.object({ id: z.string(), priority: z.number() })),
    }).parse,
  )
  .handler(async ({ data }) => {
    const { token, updates } = data;
    await requireAdmin(token);

    await db.$transaction(
      updates.map((u) =>
        db.category.update({
          where: { id: u.id },
          data: { priority: u.priority },
          select: { id: true },
        }),
      ),
    );
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Update category priorities" } })
      .catch(() => console.warn("Activity log unavailable"));
    return { success: true };
  });

export const updateProductPriorities = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string(),
      updates: z.array(z.object({ id: z.string(), priority: z.number() })),
    }).parse,
  )
  .handler(async ({ data }) => {
    const { token, updates } = data;
    await requireAdmin(token);

    await db.$transaction(
      updates.map((u) =>
        db.product.update({
          where: { id: u.id },
          data: { priority: u.priority },
          select: { id: true },
        }),
      ),
    );
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Update product priorities" } })
      .catch(() => console.warn("Activity log unavailable"));
    return { success: true };
  });

// ----------------------------------------------------
// HERO CAROUSEL MANAGEMENT
// ----------------------------------------------------

const heroImageSchema = z.object({
  token: z.string(),
  id: z.string().optional(),
  url: z.string(),
  order: z.number(),
});

export const upsertHeroImage = createServerFn({ method: "POST" })
  .validator(heroImageSchema.parse)
  .handler(async ({ data }) => {
    const { token, id, ...rest } = data;
    await requireAdmin(token);

    let result;
    if (id) {
      result = await db.heroCarouselImage.update({
        where: { id },
        data: isImageReference(rest.url) ? { order: rest.order } : rest,
        select: { id: true },
      });
    } else {
      result = await db.heroCarouselImage.create({ data: rest });
    }
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Save hero image" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const deleteHeroImage = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }).parse)
  .handler(async ({ data }) => {
    const { token, id } = data;
    await requireAdmin(token);

    const result = await db.heroCarouselImage.delete({ where: { id } });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Delete hero image" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

// ----------------------------------------------------
// CATALOG MANAGEMENT (Products)
// ----------------------------------------------------

const specSchema = z.object({
  id: z.string().optional(),
  label: z.string(),
  value: z.string(),
});

const textItemSchema = z.object({
  id: z.string().optional(),
  text: z.string(),
});

const productSchema = z.object({
  token: z.string(),
  id: z.string().optional(),
  categoryId: z.string(),
  name: z.string(),
  slug: z.string(),
  tagline: z.string(),
  description: z.string(),
  image: z.string().optional(),
  isHidden: z.boolean().optional(),
  priority: z.number().optional(),
  specs: z.array(specSchema),
  benefits: z.array(textItemSchema),
  applications: z.array(textItemSchema),
});

export const upsertProduct = createServerFn({ method: "POST" })
  .validator(productSchema.parse)
  .handler(async ({ data }) => {
    const { token, id, specs, benefits, applications, priority, ...rest } = data;
    await requireAdmin(token);

    let result;
    if (id) {
      if (isImageReference(rest.image)) delete rest.image;

      result = await db.product.update({
        where: { id },
        data: {
          ...(rest as any),
          ...(priority !== undefined ? { priority } : {}),
          specs: { deleteMany: {}, create: specs.map((s) => ({ label: s.label, value: s.value })) },
          benefits: { deleteMany: {}, create: benefits.map((b) => ({ text: b.text })) },
          applications: { deleteMany: {}, create: applications.map((a) => ({ text: a.text })) },
        },
      });
    } else {
      result = await db.product.create({
        data: {
          ...(rest as any),
          ...(priority !== undefined ? { priority } : {}),
          specs: { create: specs.map((s) => ({ label: s.label, value: s.value })) },
          benefits: { create: benefits.map((b) => ({ text: b.text })) },
          applications: { create: applications.map((a) => ({ text: a.text })) },
        },
      });
    }
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Save product" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }).parse)
  .handler(async ({ data }) => {
    const { token, id } = data;
    await requireAdmin(token);

    const result = await db.product.update({ where: { id }, data: { isDeleted: true } });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Delete product" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const restoreProduct = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }).parse)
  .handler(async ({ data }) => {
    const { token, id } = data;
    await requireAdmin(token);

    const result = await db.product.update({ where: { id }, data: { isDeleted: false } });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Restore product" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

// ----------------------------------------------------
// CONTACT INFO MANAGEMENT
// ----------------------------------------------------

const contactInfoSchema = z.object({
  token: z.string(),
  tagline: z.string(),
  motto: z.string(),
  phones: z.array(z.string()),
  emails: z.array(z.string().email()),
  address: z.record(z.string(), z.string()),
});

export const updateContactInfo = createServerFn({ method: "POST" })
  .validator(contactInfoSchema.parse)
  .handler(async ({ data }) => {
    const { token, ...rest } = data;
    await requireAdmin(token);

    const result = await db.contactInfo.upsert({
      where: { id: "singleton" },
      update: rest,
      create: { id: "singleton", ...rest, address: rest.address ?? {} },
    });
    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Update contact info" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

// ----------------------------------------------------
// PER-SECTION LAZY FETCH FUNCTIONS
// ----------------------------------------------------

const tokenSchema = z.object({ token: z.string() });

export const getInquiries = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return await db.inquiry.findMany({ omit: { files: true }, orderBy: { createdAt: "desc" } });
  });

export const getSubscribers = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return await db.subscriber.findMany({
      select: { id: true, email: true, createdAt: true, unsubscribedAt: true },
      orderBy: { createdAt: "desc" },
    });
  });

export const getAdminProducts = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const [categories, products] = await Promise.all([
      db.category
        .findMany({ omit: { image: true }, orderBy: { priority: "asc" } })
        .then((rows) => attachImages("category", rows)),
      db.product
        .findMany({
          omit: { image: true },
          include: {
            category: { select: { id: true, name: true, slug: true } },
            specs: true,
            benefits: true,
            applications: true,
          },
          orderBy: { priority: "asc" },
        })
        .then((rows) => attachImages("product", rows)),
    ]);
    return { categories, products };
  });
export const getAdminCategories = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return attachImages(
      "category",
      await db.category.findMany({ omit: { image: true }, orderBy: { priority: "asc" } }),
    );
  });
export const getAdminHero = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return readHeroImages();
  });

export const getAdminContact = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return await db.contactInfo.findUnique({ where: { id: "singleton" } });
  });

export const verifyAdmin = createServerFn({ method: "POST" })
  .validator(tokenSchema.parse)
  .handler(async ({ data }) => {
    return { ok: Boolean(await adminEmail(data.token)) };
  });

export const getDashboardStats = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), days: z.number().int().min(1).max(90) }).parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const [inquiryCount, subscriberCount, productCount, recentInquiries, active, groups] =
      await Promise.all([
        db.inquiry.count(),
        db.subscriber.count({ where: { unsubscribedAt: null } }),
        db.product.count({
          where: {
            isDeleted: false,
            isHidden: false,
            category: { isHidden: false, isDeleted: false },
          },
        }),
        db.inquiry.findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, subject: true, status: true, createdAt: true },
        }),
        db.inquiry.count({ where: { status: { notIn: ["Completed", "Lost"] } } }),
        db.category.findMany({
          where: { isDeleted: false, isHidden: false },
          select: {
            name: true,
            _count: { select: { products: { where: { isHidden: false, isDeleted: false } } } },
          },
        }),
      ]);
    return {
      inquiryCount,
      subscriberCount,
      productCount,
      recentInquiries,
      active,
      groups: groups
        .map((c) => ({ name: c.name, value: c._count.products }))
        .filter((c) => c.value)
        .sort((a, b) => b.value - a.value),
    };
  });
const rangeSchema = tokenSchema.extend({ days: z.number().int().min(1).max(90) });
export const getTrends = createServerFn({ method: "POST" })
  .validator(rangeSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const { start, points: series } = await trafficSeries(data.days);
    const points = series.map((p) => ({ ...p, Inquiries: 0 }));
    const requests = await db.inquiry.findMany({
      where: { createdAt: { gte: new Date(start) } },
      select: { createdAt: true },
    });
    for (const { createdAt } of requests) {
      const p = points[Math.floor((+createdAt - start) / 86400000)];
      if (p) p.Inquiries++;
    }
    return {
      points: points.slice(data.days),
      previous: points.slice(0, data.days).reduce((sum, p) => sum + p.Inquiries, 0),
    };
  });
export const getTrafficAnalytics = createServerFn({ method: "POST" })
  .validator(rangeSchema.parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return trafficBreakdown(data.days);
  });

const logTrafficSchema = z.object({
  path: z.string(),
  userAgent: z.string(),
  referrer: z.string().optional(),
});

export const logTraffic = createServerFn({ method: "POST" })
  .validator(logTrafficSchema.parse)
  .handler(async ({ data }) => {
    if (data.path.startsWith("/admin") || data.path.startsWith("/unsubscribe"))
      return { success: false };
    try {
      await db.vercelTrafficLog.create({
        select: { id: true },
        data: {
          path: data.path.split("?")[0].slice(0, 512),
          userAgent: (getRequestHeader("user-agent") || data.userAgent).slice(0, 512),
          referrer: data.referrer?.match(/^https?:\/\/[^/?#]+/i)?.[0].slice(0, 255) || "Direct",
          country: getRequestHeader("cf-ipcountry") || "Unknown",
          ip: "0.0.0.0",
          timestamp: new Date(),
        },
      });
      return { success: true };
    } catch (error) {
      console.error("Failed to log traffic", error);
      return { success: false };
    }
  });

export const getAdminIndustries = createServerFn({ method: "POST" })
  .validator(adminDataSchema.parse)
  .handler(async ({ data }) => {
    const { token } = data;

    // Verify Authentication
    await requireAdmin(token);

    let industries = await db.industry.findMany({
      orderBy: { priority: "asc" },
    });

    // Auto-seed if database is empty
    if (industries.length === 0) {
      for (const item of DEFAULT_SECTORS_DATA) {
        await db.industry.create({
          data: {
            slug: item.slug,
            name: item.name,
            tagline: item.tagline,
            desc: item.desc,
            image: item.image,
            duty: item.duty,
            compliance: item.compliance || null,
            applications: item.applications,
            products: item.products ? item.products : undefined,
            priority: item.priority || 0,
          },
        });
      }
      industries = await db.industry.findMany({
        orderBy: { priority: "asc" },
      });
    }

    return industries;
  });

const updateIndustryImageSchema = z.object({
  token: z.string(),
  id: z.string(),
  image: z.string(),
});

export const updateIndustryImage = createServerFn({ method: "POST" })
  .validator(updateIndustryImageSchema.parse)
  .handler(async ({ data }) => {
    const { token, id, image } = data;

    // Verify Authentication
    await requireAdmin(token);

    const updated = await db.industry.update({
      where: { id },
      data: { image },
    });

    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Update industry image" } })
      .catch(() => console.warn("Activity log unavailable"));
    return updated;
  });

const upsertIndustrySchema = z.object({
  token: z.string(),
  id: z.string().optional(),
  slug: z.string(),
  name: z.string(),
  tagline: z.string(),
  desc: z.string(),
  image: z.string(),
  duty: z.string(),
  compliance: z.string().nullable().optional(),
  applications: z.array(z.string()).optional(),
  products: z.any().optional(),
  priority: z.number().default(0),
});

export const upsertIndustry = createServerFn({ method: "POST" })
  .validator(upsertIndustrySchema.parse)
  .handler(async ({ data }) => {
    const { token, id, ...industryData } = data;

    // Verify Authentication
    await requireAdmin(token);

    let result;
    if (id) {
      result = await db.industry.update({
        where: { id },
        data: industryData,
      });
    } else {
      result = await db.industry.create({
        data: industryData,
      });
    }

    clearCatalogCache();
    await db.adminActivity
      .create({ data: { action: "Save industry" } })
      .catch(() => console.warn("Activity log unavailable"));
    return result;
  });

export const updateLead = createServerFn({ method: "POST" })
  .validator(
    tokenSchema.extend({
      id: z.string(),
      notes: z.string().max(5000),
      followUp: z.string().date().nullable(),
    }).parse,
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    await db.inquiry.update({
      where: { id: data.id },
      data: { notes: data.notes, followUp: data.followUp ? new Date(data.followUp) : null },
      select: { id: true },
    });
    return true;
  });
export const leadFiles = createServerFn({ method: "POST" })
  .validator(tokenSchema.extend({ id: z.string() }).parse)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const lead = await db.inquiry.findUniqueOrThrow({
      where: { id: data.id },
      select: { files: true },
    });
    return z.array(z.object({ filename: z.string(), content: z.string() })).parse(lead.files || []);
  });
