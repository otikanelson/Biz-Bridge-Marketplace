// One order (request or booking) laid out like an online-store order: summary bar on top,
// status, item, progress tracker, and the actions available right now on the right.
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, MessageSquareQuote } from 'lucide-react';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import OrderTracker from './OrderTracker';
import { describe, priceLabel, shortRef, TONES, END_LABEL } from './orders';
import { artisanName, customerName, dayMonth, firstImage, PRICING_LABEL, shortDate } from '../../utils/format';
import { useFallbackImage } from '../../utils/placeholder';

function actionsFor(order, viewer) {
  const a = [];
  if (viewer === 'customer') {
    if (order.status === 'awaiting_confirmation') a.push({ id: 'confirm', label: 'Confirm agreement', variant: 'primary' });
    if (order.status === 'in_progress') a.push({ id: 'complete', label: 'Mark as complete', variant: 'primary' });
    if (order.status === 'completed' && !order.reviewByCustomer) a.push({ id: 'review', label: 'Write a review', variant: 'primary' });
  } else {
    if (order.status === 'pending') {
      a.push({ id: 'accept', label: 'Accept request', variant: 'primary' });
      a.push({ id: 'decline', label: 'Decline', variant: 'outline' });
    }
    if (order.status === 'completed' && !order.reviewByArtisan) a.push({ id: 'review', label: 'Review customer', variant: 'outline' });
  }
  if (order.kind === 'booking') a.push({ id: 'agreement', label: 'View agreement', variant: 'outline' });
  if (viewer === 'customer' && order.status === 'pending') a.push({ id: 'cancelRequest', label: 'Cancel request', variant: 'danger' });
  if (['awaiting_confirmation', 'in_progress'].includes(order.status)) a.push({ id: 'cancelBooking', label: 'Cancel booking', variant: 'danger' });
  if (viewer === 'customer' && ['completed', 'declined', 'expired', 'cancelled'].includes(order.status) && order.service?._id) {
    a.push({ id: 'again', label: order.status === 'completed' ? 'Book again' : 'Request again', variant: 'outline' });
  }
  return a;
}

export default function OrderCard({ order, viewer, onAction, busyAction }) {
  const info = describe(order, viewer);
  const counterpart = viewer === 'customer' ? order.artisan : order.customer;
  const counterpartLabel = viewer === 'customer' ? 'Artisan' : 'Customer';
  const counterpartName = viewer === 'customer' ? artisanName(order.artisan) : customerName(order.customer);
  const actions = actionsFor(order, viewer);
  const serviceLink = order.service?._id ? `/services/${order.service._id}` : null;

  return (
    <article className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <header className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex flex-wrap gap-x-8 gap-y-2 text-xs text-gray-600">
        <div>
          <div className="uppercase tracking-wide">{order.kind === 'booking' ? 'Booked' : 'Requested'}</div>
          <div className="text-sm text-gray-900">{shortDate(order.placedAt)}</div>
        </div>
        <div>
          <div className="uppercase tracking-wide">Price</div>
          <div className="text-sm text-gray-900">{priceLabel(order)}</div>
        </div>
        <div className="min-w-0">
          <div className="uppercase tracking-wide">{counterpartLabel}</div>
          {viewer === 'customer' && counterpart?._id ? (
            <Link to={`/profile/${counterpart._id}`} className="text-sm text-sky-700 hover:text-red-700 hover:underline truncate block">
              {counterpartName}
            </Link>
          ) : (
            <div className="text-sm text-gray-900 flex items-center gap-1.5">
              {counterpartName}
              {counterpart?.isDemo && <span className="text-[10px] bg-sky-100 text-sky-800 px-1.5 rounded">demo</span>}
            </div>
          )}
        </div>
        <div className="ml-auto text-right">
          <div className="uppercase tracking-wide">{order.kind === 'booking' ? 'Booking' : 'Request'} {shortRef(order.id)}</div>
          {order.kind === 'booking' && (
            <button onClick={() => onAction('agreement', order)} className="text-sm text-sky-700 hover:text-red-700 hover:underline">
              View agreement
            </button>
          )}
        </div>
      </header>

      <div className="p-4 flex flex-col md:flex-row gap-5">
        <div className="flex-1 min-w-0">
          <h3 className={`text-base sm:text-lg font-semibold ${TONES[info.tone]}`}>{info.title}</h3>
          {info.detail && <p className="text-sm text-gray-600 mt-0.5">{info.detail}</p>}

          <div className="mt-4 flex gap-4">
            <Link to={serviceLink || '#'} className="shrink-0">
              <img
                src={firstImage(order.service)}
                onError={useFallbackImage}
                alt=""
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-md object-cover bg-gray-100 border border-gray-200"
              />
            </Link>
            <div className="min-w-0 text-sm">
              {serviceLink ? (
                <Link to={serviceLink} className="font-medium text-sky-700 hover:text-red-700 hover:underline line-clamp-2">
                  {order.service?.title || 'Service'}
                </Link>
              ) : (
                <span className="font-medium text-gray-900">{order.service?.title || 'Service no longer listed'}</span>
              )}
              <p className="text-gray-500 text-xs mt-0.5">
                {PRICING_LABEL[order.pricingType] || 'Service'}
                {order.tier ? ` · ${order.tier}` : ''}
                {order.budget ? ` · budget ₦${Number(order.budget).toLocaleString('en-NG')}` : ''}
              </p>
              <p className="text-gray-700 mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-gray-400" /> {dayMonth(order.scheduledDate)}
                </span>
                {order.location?.lga && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" /> {order.location.lga}
                  </span>
                )}
              </p>
              {order.message && (
                <p className="text-gray-600 mt-1.5 line-clamp-2 flex gap-1">
                  <MessageSquareQuote className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                  <span>{order.message}</span>
                </p>
              )}
              {viewer === 'artisan' && order.customer && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                  <Avatar src={order.customer.profileImage} name={customerName(order.customer)} size={22} />
                  {customerName(order.customer)}
                  {order.customer.customerLocation?.lga ? ` · ${order.customer.customerLocation.lga}` : ''}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5">
            <OrderTracker stage={order.stage} ended={order.ended} endLabel={END_LABEL[order.status]} />
          </div>
        </div>

        {actions.length > 0 && (
          <div className="md:w-52 flex flex-col gap-2 shrink-0">
            {actions.map((a) => (
              <Button
                key={a.id}
                variant={a.variant}
                className="w-full"
                loading={busyAction === `${a.id}:${order.id}`}
                onClick={() => onAction(a.id, order)}
              >
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
