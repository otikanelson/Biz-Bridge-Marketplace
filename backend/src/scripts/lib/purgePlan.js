/**
 * Pure function to build a deletion plan from target users
 * No database calls; works with plain objects/arrays for testing
 */

/**
 * Build a cascading deletion plan starting from target users
 * @param {Object} options - { users (target), services, requests, bookings, allUsers (optional: all users for context) }
 * @returns {Object} Plan with userIds, serviceIds, requestIds, bookingIds, affectedRealUsers
 */
export function buildPurgePlan({ users = [], services = [], requests = [], bookings = [], allUsers = null }) {
  const plan = {
    userIds: [],
    serviceIds: [],
    requestIds: [],
    bookingIds: [],
    affectedRealUsers: [],
  };

  if (!Array.isArray(users) || users.length === 0) {
    return plan;
  }

  // Collect target user ids
  const targetUserIds = new Set();
  users.forEach(u => {
    if (u && u._id) {
      targetUserIds.add(String(u._id));
    }
  });

  if (targetUserIds.size === 0) {
    return plan;
  }

  plan.userIds = Array.from(targetUserIds);

  // Find services owned by target users
  const targetServiceIds = new Set();
  services.forEach(s => {
    if (s && s.artisan && targetUserIds.has(String(s.artisan))) {
      targetServiceIds.add(String(s._id));
    }
  });
  plan.serviceIds = Array.from(targetServiceIds);

  // Find requests involving target users or services
  const targetRequestIds = new Set();
  requests.forEach(r => {
    if (!r) return;
    const rId = String(r._id);
    const customerId = String(r.customer || '');
    const artisanId = String(r.artisan || '');
    const serviceId = String(r.service || '');

    if (
      targetUserIds.has(customerId) ||
      targetUserIds.has(artisanId) ||
      targetServiceIds.has(serviceId)
    ) {
      targetRequestIds.add(rId);
    }
  });
  plan.requestIds = Array.from(targetRequestIds);

  // Find bookings involving target users, services, or requests
  const targetBookingIds = new Set();
  bookings.forEach(b => {
    if (!b) return;
    const bId = String(b._id);
    const customerId = String(b.customer || '');
    const artisanId = String(b.artisan || '');
    const serviceId = String(b.service || '');
    const serviceRequestId = String(b.serviceRequest || '');

    if (
      targetUserIds.has(customerId) ||
      targetUserIds.has(artisanId) ||
      targetServiceIds.has(serviceId) ||
      targetRequestIds.has(serviceRequestId)
    ) {
      targetBookingIds.add(bId);
    }
  });
  plan.bookingIds = Array.from(targetBookingIds);

  // Find real users (not being deleted) with references to anything we're deleting
  // Use allUsers if provided, otherwise use the target users list
  const usersToCheck = allUsers || users;
  const realUserIds = new Set();
  usersToCheck.forEach(u => {
    if (u && u._id && !targetUserIds.has(String(u._id))) {
      realUserIds.add(String(u._id));
    }
  });

  const affectedUserIds = new Set();
  usersToCheck.forEach(u => {
    if (!u || !u._id) return;
    const userId = String(u._id);
    if (targetUserIds.has(userId)) return; // Skip target users

    let affected = false;

    // Check services array
    if (Array.isArray(u.services)) {
      u.services.forEach(sId => {
        if (plan.serviceIds.includes(String(sId))) {
          affected = true;
        }
      });
    }

    // Check savedArtisans array
    if (Array.isArray(u.savedArtisans)) {
      u.savedArtisans.forEach(aId => {
        if (plan.userIds.includes(String(aId))) {
          affected = true;
        }
      });
    }

    // Check bookingHistory array
    if (Array.isArray(u.bookingHistory)) {
      u.bookingHistory.forEach(bId => {
        if (plan.bookingIds.includes(String(bId))) {
          affected = true;
        }
      });
    }

    if (affected) {
      affectedUserIds.add(userId);
    }
  });

  plan.affectedRealUsers = Array.from(affectedUserIds);

  return plan;
}

/**
 * Print a human-readable summary of the plan
 */
export function formatPlanSummary(plan, users = [], services = [], requests = []) {
  const lines = [];

  lines.push('\n=== Purge Plan Summary ===\n');

  // Users to delete
  const usersToDelete = users.filter(u => plan.userIds.includes(String(u._id)));
  lines.push(`Users to delete: ${plan.userIds.length}`);
  usersToDelete.forEach(u => {
    lines.push(`  - ${u.email} (${u.role})`);
  });

  // Services to delete
  lines.push(`\nServices to delete: ${plan.serviceIds.length}`);
  const servicesToDelete = services.filter(s => plan.serviceIds.includes(String(s._id)));
  servicesToDelete.slice(0, 5).forEach(s => {
    lines.push(`  - ${s.title} (by ${usersToDelete.find(u => String(u._id) === String(s.artisan))?.email || 'unknown'})`);
  });
  if (servicesToDelete.length > 5) {
    lines.push(`  ... and ${servicesToDelete.length - 5} more`);
  }

  // Requests to delete
  lines.push(`\nService requests to delete: ${plan.requestIds.length}`);

  // Bookings to delete
  lines.push(`\nBookings to delete: ${plan.bookingIds.length}`);

  // Affected real users
  if (plan.affectedRealUsers.length > 0) {
    lines.push(`\n[WARNING] Real users affected: ${plan.affectedRealUsers.length}`);
    const affectedUsers = users.filter(u => plan.affectedRealUsers.includes(String(u._id)));
    affectedUsers.forEach(u => {
      const refs = [];
      if (Array.isArray(u.services) && u.services.some(sId => plan.serviceIds.includes(String(sId)))) {
        refs.push('services');
      }
      if (Array.isArray(u.bookingHistory) && u.bookingHistory.some(bId => plan.bookingIds.includes(String(bId)))) {
        refs.push('bookings');
      }
      if (Array.isArray(u.savedArtisans) && u.savedArtisans.some(aId => plan.userIds.includes(String(aId)))) {
        refs.push('saved artisans');
      }
      lines.push(`  - ${u.email}: ${refs.join(', ')} will be cleaned`);
    });
  }

  lines.push('\n');
  return lines.join('\n');
}

export default {
  buildPurgePlan,
  formatPlanSummary,
};
