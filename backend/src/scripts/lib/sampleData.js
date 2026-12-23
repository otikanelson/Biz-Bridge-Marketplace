// Create and remove the sample catalogue. Everything created here carries isSample: true,
// so removal never needs a list of emails and never touches real accounts.
import crypto from "crypto";
import { v4 as uuid } from "uuid";
import User from "../../models/user.js";
import Service from "../../models/service.js";
import ServiceRequest from "../../models/serviceRequest.js";
import Booking from "../../models/booking.js";
import EmailMessage from "../../models/emailMessage.js";
import {
  CATEGORY_IMAGES,
  getFeatureTemplate,
} from "../data/advertTemplates.js";
import {
  SAMPLE_ARTISANS,
  SAMPLE_CUSTOMERS,
  SAMPLE_REVIEWS,
} from "../data/sampleCatalog.js";
import {
  createSampleOrder,
  refreshStats,
} from "../../services/sampleActivity.js";
import { recomputeArtisanStats } from "../../services/ratings.js";

export const SAMPLE_EMAIL_DOMAIN = "sample.bizzbridge.local";
const AVATAR = (seed) =>
  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundType=gradientLinear`;

// ---------- images ----------
const imageCheckCache = new Map();
async function imageWorks(url) {
  if (imageCheckCache.has(url)) return imageCheckCache.get(url);
  let ok = false;
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(5000),
    });
    ok = res.ok;
  } catch {
    ok = null; // network problem, not a broken image
  }
  imageCheckCache.set(url, ok);
  return ok;
}

/** Checks every catalogue image once. Broken links are dropped; if the network is unavailable, all are kept. */
export async function buildImagePicker({ skipCheck = false } = {}) {
  const pools = Object.fromEntries(
    Object.entries(CATEGORY_IMAGES).map(([k, v]) => [k, [...v]]),
  );
  if (!skipCheck) {
    const all = [...new Set(Object.values(pools).flat())];
    const results = await Promise.all(
      all.map(async (u) => [u, await imageWorks(u)]),
    );
    const reachable = results.filter(([, ok]) => ok !== null);
    if (reachable.length === 0) {
      console.log(
        "[WARN] Could not reach the image host; keeping all image links unchecked.",
      );
    } else {
      const broken = new Set(
        results.filter(([, ok]) => ok === false).map(([u]) => u),
      );
      for (const k of Object.keys(pools))
        pools[k] = pools[k].filter((u) => !broken.has(u));
      console.log(
        `[INFO] Images checked: ${all.length - broken.size} usable, ${broken.size} broken links skipped.`,
      );
    }
  }
  let cursor = 0;
  return (category, count = 3) => {
    const pool =
      pools[category]?.length ? pools[category]
      : pools.Other?.length ? pools.Other
      : pools.default || [];
    if (!pool.length) return [];
    const start = cursor++ % pool.length;
    return Array.from(
      { length: Math.min(count, pool.length) },
      (_, i) => pool[(start + i) % pool.length],
    );
  };
}

// ---------- adverts ----------
function buildAdvert(service, advert, images) {
  if (!advert || images.length === 0) return undefined;
  const blocks = [
    { type: "banner", data: { image: images[0], alt: service.title } },
    {
      type: "heading",
      data: {
        title: advert.headline,
        subtitle: service.description.slice(0, 157),
      },
    },
    {
      type: "featureStrip",
      data: { items: getFeatureTemplate(service.category, service.title) },
    },
    {
      type: "imageText",
      data: {
        image: images[1] || images[0],
        alt: `${service.title} detail`,
        title: "How we work",
        text: advert.story,
        imagePosition: "left",
      },
    },
  ];
  if (images.length >= 3) {
    blocks.push({
      type: "gallery",
      data: {
        images: images
          .slice(0, 3)
          .map((image, i) => ({ image, alt: `${service.title} ${i + 1}` })),
      },
    });
  }
  return {
    enabled: true,
    seeded: true,
    updatedAt: new Date(),
    blocks: blocks.map((b, order) => ({ id: uuid(), order, ...b })),
  };
}

// ---------- create ----------
export async function sampleDataExists() {
  return !!(await User.exists({ isSample: true }));
}

export async function createSampleCatalogue({
  password,
  skipImageCheck = false,
} = {}) {
  const pickImages = await buildImagePicker({ skipCheck: skipImageCheck });
  const pw = password || crypto.randomBytes(9).toString("base64url");
  const verifiedAt = new Date();

  const artisans = [];
  const services = [];
  for (const a of SAMPLE_ARTISANS) {
    const user = await User.create({
      email: `${a.username}@${SAMPLE_EMAIL_DOMAIN}`,
      username: a.username,
      password: pw,
      role: "artisan",
      isSample: true,
      emailVerifiedAt: verifiedAt,
      contactName: a.contactName,
      businessName: a.businessName,
      businessDescription: a.businessDescription,
      phoneNumber: "+234 800 000 0000",
      profileImage: AVATAR(a.businessName),
      location: {
        address: a.address,
        city: "Lagos",
        state: "Lagos",
        lga: a.lga,
      },
      business: { yearEstablished: a.yearEstablished, isCACRegistered: false },
      professional: { specialties: a.specialties },
      settings: { showPhoneNumber: false, showWhatsApp: false },
    });
    artisans.push(user);

    for (const s of a.services) {
      const images = pickImages(s.category, 3);
      const service = await Service.create({
        artisan: user._id,
        title: s.title,
        description: s.description,
        category: s.category,
        pricing: { currency: "NGN", ...s.pricing },
        duration: s.pricing.baseDuration,
        locations: [a.lga, ...s.areas].map((name) => ({
          name,
          lga: name,
          type: "lga",
        })),
        images,
        tags: s.tags,
        isActive: true,
        isSample: true,
        richContent: buildAdvert(s, s.advert, images),
      });
      services.push(service);
    }
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          services: services
            .filter((x) => x.artisan.equals(user._id))
            .map((x) => x._id),
        },
      },
    );
  }

  const customers = [];
  for (const c of SAMPLE_CUSTOMERS) {
    customers.push(
      await User.create({
        email: `${c.username}@${SAMPLE_EMAIL_DOMAIN}`,
        username: c.username,
        password: pw,
        role: "customer",
        isSample: true,
        emailVerifiedAt: verifiedAt,
        fullName: c.fullName,
        profileImage: AVATAR(c.fullName),
        customerLocation: { city: "Lagos", state: "Lagos", lga: c.lga },
      }),
    );
  }

  // History between sample customers and sample artisans: completed + reviewed jobs (these are
  // the only source of ratings), plus a few open requests and active jobs for artisan dashboards.
  const artisanById = new Map(artisans.map((a) => [a._id.toString(), a]));
  let reviewIndex = 0;
  let orders = 0;
  for (const [i, service] of services.entries()) {
    const artisan = artisanById.get(service.artisan.toString());
    const completedCount = i % 3 === 2 ? 0 : 1 + (i % 2);
    for (let k = 0; k < completedCount; k += 1) {
      const customer = customers[(i + k) % customers.length];
      const review = SAMPLE_REVIEWS[reviewIndex++ % SAMPLE_REVIEWS.length];
      await createSampleOrder({
        customer,
        service,
        artisan,
        state: "completed",
        daysAgo: 20 + i + k * 6,
        review,
      });
      orders += 1;
    }
    if (i % 4 === 0) {
      await createSampleOrder({
        customer: customers[(i + 2) % customers.length],
        service,
        artisan,
        state: "pending",
        daysAgo: 1 + (i % 3),
      });
      orders += 1;
    }
    if (i % 5 === 1) {
      await createSampleOrder({
        customer: customers[(i + 3) % customers.length],
        service,
        artisan,
        state: "in_progress",
        daysAgo: 5,
      });
      orders += 1;
    }
  }
  await refreshStats(services);

  return {
    artisans,
    customers,
    services,
    orders,
    password: pw,
    generatedPassword: !password,
  };
}

// ---------- remove ----------
export async function removeSampleData() {
  const users = await User.find({ isSample: true }).select("_id");
  const userIds = users.map((u) => u._id);
  const services = await Service.find({
    $or: [{ isSample: true }, { artisan: { $in: userIds } }],
  }).select("_id");
  const serviceIds = services.map((s) => s._id);

  const touching = {
    $or: [
      { customer: { $in: userIds } },
      { artisan: { $in: userIds } },
      { service: { $in: serviceIds } },
    ],
  };
  // Real artisans whose ratings included sample customers' reviews need recomputing afterwards.
  const affectedArtisans = await Booking.distinct("artisan", {
    customer: { $in: userIds },
    artisan: { $nin: userIds },
  });

  const [bookings, requests] = await Promise.all([
    Booking.deleteMany(touching),
    ServiceRequest.deleteMany(touching),
  ]);
  await EmailMessage.deleteMany({ user: { $in: userIds } });
  await Service.deleteMany({ _id: { $in: serviceIds } });
  await User.deleteMany({ _id: { $in: userIds } });
  await User.updateMany(
    {},
    {
      $pull: { savedArtisans: { $in: userIds }, services: { $in: serviceIds } },
    },
  );
  for (const id of affectedArtisans) await recomputeArtisanStats(id);

  return {
    users: userIds.length,
    services: serviceIds.length,
    requests: requests.deletedCount,
    bookings: bookings.deletedCount,
  };
}

export const sampleServices = () =>
  Service.find({ isSample: true, isActive: true }).sort({ createdAt: 1 });
