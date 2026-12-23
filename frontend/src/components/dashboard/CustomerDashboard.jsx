// Customer "Your account" page: what needs attention, account tiles, and every
// request/booking as an order with a status tracker and the next action.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ClipboardList,
  Hourglass,
  MailCheck,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import * as api from "../../api/orders";
import Button from "../ui/Button";
import DashboardShell from "./DashboardShell";
import OrderCard from "./OrderCard";
import useOrderActions from "./useOrderActions";
import { describe, mergeOrders, fromBooking } from "./orders";
import { Chips, EmptyState, ErrorBox, ListSkeleton, OrderList } from "./parts";
import { firstImage } from "../../utils/format";
import { useFallbackImage } from "../../utils/placeholder";

const FILTERS = [
  { id: "all", label: "All orders" },
  { id: "action", label: "Needs your action" },
  { id: "open", label: "Waiting for reply" },
  { id: "active", label: "In progress" },
  { id: "done", label: "Completed" },
  { id: "closed", label: "Cancelled & declined" },
];

function Tile({ icon: Icon, title, children, onClick, to }) {
  const body = (
    <>
      <Icon className="w-8 h-8 text-gray-800 shrink-0" strokeWidth={1.5} />
      <span>
        <span className="block font-semibold text-gray-900">{title}</span>
        <span className="block text-sm text-gray-600 mt-0.5">{children}</span>
      </span>
    </>
  );
  const cls =
    "flex items-start gap-4 text-left bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 hover:border-gray-300 transition";
  return to ?
      <Link to={to} className={cls}>
        {body}
      </Link>
    : <button onClick={onClick} className={cls}>
        {body}
      </button>;
}

export default function CustomerDashboard() {
  const { currentUser, isDemo, isEmailVerified, emailVerificationRequired } =
    useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter =
    FILTERS.some((f) => f.id === params.get("filter")) ?
      params.get("filter")
    : "all";
  const ordersRef = useRef(null);

  const [data, setData] = useState({
    loading: true,
    error: "",
    orders: [],
    summary: null,
  });
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const [summary, requests, bookings] = await Promise.all([
        api.getDashboardSummary(),
        api.getMyRequests({ limit: 50 }),
        api.getMyBookings({ limit: 50 }),
      ]);
      setData({
        loading: false,
        error: "",
        summary,
        orders: mergeOrders(requests.requests, bookings.bookings),
      });
    } catch (err) {
      setData((d) => ({ ...d, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { handleAction, modals, busy } = useOrderActions("customer", load);

  const withBucket = useMemo(
    () =>
      data.orders.map((o) => ({
        ...o,
        bucket: describe(o, "customer").bucket,
      })),
    [data.orders],
  );
  const counts = useMemo(() => {
    const c = { all: withBucket.length };
    withBucket.forEach((o) => (c[o.bucket] = (c[o.bucket] || 0) + 1));
    return c;
  }, [withBucket]);

  const visible = withBucket.filter((o) => {
    if (filter !== "all" && o.bucket !== filter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return [
      o.service?.title,
      o.artisan?.businessName,
      o.artisan?.contactName,
      o.tier,
    ].some((v) => v?.toLowerCase().includes(q));
  });

  const setFilter = (id) => {
    const next = new URLSearchParams(params);
    if (id === "all") next.delete("filter");
    else next.set("filter", id);
    setParams(next, { replace: true });
  };
  const jumpTo = (id) => {
    setFilter(id);
    ordersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const firstName = (
    currentUser?.fullName ||
    currentUser?.username ||
    ""
  ).split(" ")[0];
  const attention = data.summary?.attention || { toConfirm: [], toReview: [] };
  const attentionItems = [
    ...attention.toConfirm.map((b) => ({
      order: fromBooking(b),
      action: "confirm",
      label: "Confirm agreement",
      text: "accepted your request",
    })),
    ...attention.toReview.map((b) => ({
      order: fromBooking(b),
      action: "review",
      label: "Write a review",
      text: "job completed",
    })),
  ];
  const activeCount = (counts.active || 0) + (counts.action || 0);

  return (
    <DashboardShell>
      <nav className="text-sm text-gray-500 mb-1" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">
          bizzbridge
        </Link>{" "}
        › <span className="text-gray-700">Your account</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">
          Hello, {firstName || "there"}
        </h1>
        <Button variant="primary" onClick={() => navigate("/services")}>
          <ShoppingBag className="w-4 h-4" /> Browse services
        </Button>
      </div>

      {attentionItems.length > 0 && (
        <section className="mt-6 bg-white border border-amber-300 border-l-4 border-l-amber-400 rounded-lg">
          <h2 className="px-4 pt-3 text-sm font-semibold text-gray-900">
            Needs your attention
          </h2>
          <ul className="divide-y divide-gray-100">
            {attentionItems.map(({ order, action, label, text }) => (
              <li
                key={`${action}-${order.id}`}
                className="px-4 py-3 flex items-center gap-3"
              >
                <img
                  src={firstImage(order.service)}
                  onError={useFallbackImage}
                  alt=""
                  className="w-12 h-12 rounded object-cover bg-gray-100 border border-gray-200"
                />
                <div className="flex-1 min-w-0 text-sm">
                  <p className="font-medium text-gray-900 truncate">
                    {order.service?.title}
                  </p>
                  <p className="text-gray-600 truncate">
                    {order.artisan?.businessName || order.artisan?.contactName}{" "}
                    · {text}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  loading={busy === `${action}:${order.id}`}
                  onClick={() => handleAction(action, order)}
                >
                  {label}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Account shortcuts"
      >
        <Tile
          icon={PackageCheck}
          title="Your orders"
          onClick={() => jumpTo("active")}
        >
          {data.loading ?
            "Loading…"
          : `${activeCount} active · ${counts.done || 0} completed`}
        </Tile>
        <Tile
          icon={Hourglass}
          title="Waiting for reply"
          onClick={() => jumpTo("open")}
        >
          {data.loading ?
            "Loading…"
          : `${counts.open || 0} request${counts.open === 1 ? "" : "s"} with artisans`
          }
        </Tile>
        <Tile icon={UserRound} title="Profile & addresses" to="/profile">
          {isDemo ?
            "Read-only on the demo account"
          : "Your name, photo and saved places"}
        </Tile>
        {emailVerificationRequired && !isEmailVerified ?
          <Tile icon={MailCheck} title="Verify your email" to="/verify-email">
            Needed before you can send requests
          </Tile>
        : <Tile icon={ShieldCheck} title="Login & security" to="/profile">
            {isDemo ? "Shared demo account" : "Email verified"}
          </Tile>
        }
      </section>

      <section
        ref={ordersRef}
        className="mt-8 scroll-mt-24"
        aria-labelledby="orders-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2
            id="orders-heading"
            className="text-xl font-semibold text-gray-900"
          >
            Your orders
          </h2>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search your orders</span>
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search orders"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </label>
        </div>
        <Chips
          options={FILTERS.map((f) => ({ ...f, count: counts[f.id] || 0 }))}
          value={filter}
          onChange={setFilter}
        />

        <div className="mt-4">
          {data.loading ?
            <ListSkeleton />
          : data.error ?
            <ErrorBox message={data.error} onRetry={load} />
          : visible.length === 0 ?
            <EmptyState
              icon={ClipboardList}
              title={
                data.orders.length ?
                  "Nothing here"
                : "You haven't requested a service yet"
              }
              action={
                !data.orders.length && (
                  <Button
                    variant="primary"
                    onClick={() => navigate("/services")}
                  >
                    Find a service
                  </Button>
                )
              }
            >
              {data.orders.length ?
                "No orders match this filter."
              : "Browse services, pick one you like and send the artisan a request. It will show up here."
              }
            </EmptyState>
          : <OrderList
              orders={visible}
              render={(o) => (
                <OrderCard
                  key={o.key}
                  order={o}
                  viewer="customer"
                  onAction={handleAction}
                  busyAction={busy}
                />
              )}
            />
          }
        </div>
      </section>
      {modals}
    </DashboardShell>
  );
}
