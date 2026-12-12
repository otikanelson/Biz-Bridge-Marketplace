/**
 * Demo Reset Service
 * Spec 4: Resets demo customer account activity
 * Isolates demo data only - never touches other users
 */

import User from '../models/User.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Booking from '../models/Booking.js';
import EmailMessage from '../models/emailMessage.js';

/**
 * Reset demo customer account
 * @param {String} demoUserId - Demo user's _id
 * @returns {Object} Counts of deleted items
 */
export async function resetDemoCustomer(demoUserId) {
  try {
    // 1. Find demo user and verify
    const demoUser = await User.findById(demoUserId);
    if (!demoUser) {
      throw new Error('Demo user not found');
    }

    if (!demoUser.isDemo) {
      throw new Error('User is not marked as demo account');
    }

    // 2. Gather IDs of data to delete (gather first, then delete by explicit lists)
    const serviceRequests = await ServiceRequest.find({ customer: demoUserId });
    const requestIds = serviceRequests.map(r => r._id);

    const bookings = await Booking.find({ customer: demoUserId });
    const bookingIds = bookings.map(b => b._id);

    const emailMessages = await EmailMessage.find({ recipient: demoUserId });
    const emailIds = emailMessages.map(e => e._id);

    // 3. Delete service requests (only by explicit ID list)
    if (requestIds.length > 0) {
      await ServiceRequest.deleteMany({ _id: { $in: requestIds } });
    }

    // 4. Delete bookings and remove from artisan references
    if (bookingIds.length > 0) {
      for (const bookingId of bookingIds) {
        const booking = await Booking.findById(bookingId);
        if (booking && booking.artisan) {
          // Remove booking reference from artisan's bookingHistory
          await User.updateOne(
            { _id: booking.artisan },
            { $pull: { 'bookingHistory': bookingId } }
          );
        }
      }
      // Delete bookings by explicit ID list
      await Booking.deleteMany({ _id: { $in: bookingIds } });
    }

    // 5. Delete email messages
    if (emailIds.length > 0) {
      await EmailMessage.deleteMany({ _id: { $in: emailIds } });
    }

    // 6. Clear user fields
    demoUser.savedAddresses = [];
    demoUser.savedArtisans = [];
    demoUser.bookingHistory = [];
    demoUser.preferences = {};
    demoUser.fullName = 'Demo Customer';
    demoUser.profileImage = null;
    await demoUser.save();

    // 7. Return counts
    return {
      requestsDeleted: requestIds.length,
      bookingsDeleted: bookingIds.length,
      emailsDeleted: emailIds.length,
      userCleared: true,
    };
  } catch (error) {
    console.error('❌ Error resetting demo customer:', error.message);
    throw error;
  }
}

export default { resetDemoCustomer };
