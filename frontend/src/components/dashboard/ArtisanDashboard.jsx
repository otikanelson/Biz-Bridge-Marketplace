// Artisan "seller" dashboard: numbers at a glance, requests to answer, jobs in progress
// and the artisan's listings.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Inbox,
  LayoutGrid,
  MailCheck,
  Plus,
  Star,
  Store,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import * as api from "../../api/orders";
import Button from "../ui/Button";
import Stars from "../ui/Stars";
import { useToast } from "../ui/Toast";
import DashboardShell from "./DashboardShell";
import OrderCard from "./OrderCard";
import useOrderActions from "./useOrderActions";
import { fromBooking, fromRequest } from "./orders";
import {
  Chips,
  EmptyState,
  ErrorBox,
  ListSkeleton,
  OrderList,
  StatCard,
  Tabs,
} from "./parts";
import {
  firstImage,
  listPrice,
  PRICING_LABEL,
  timeLeft,
} from "../../utils/format";
import { useFallbackImage } from "../../utils/placeholder";

const REQUEST_FILTERS = [
  { id: "pending", label: "New" },
  { id: "declined", label: "Declined" },
  { id: "expired", label: "Expired" },
  { id: "all", label: "All" },
];
const JOB_FILTERS = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

function Listings({ services, onToggle, busyId }) {
  const navigate = useNavigate();
  if (!services.length) {
    return (
      <EmptyState
        icon={LayoutGrid}
        title="You haven't listed a service yet"
        action={
          <Button variant="primary" onClick={() => navigate("/ServicesAdd")}>
            <Plus className="w-4 h-4" /> Add your first service
          </Button>
        }
      >
        Describe what you make, choose a pricing model (fixed, tiered or
        negotiable) and add photos.
      </EmptyState>
    );
  }
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600 text-left">
          <tr>
            <th className="px-4 py-3 font-medium">Service</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell">
              Price
            </th>
            <th className="px-4 py-3 font-medium hidden sm:table-cell">
              Rating
            </th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell">
              Completed jobs
            </th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {services.map((s) => (
            <tr key={s._id} className="align-middle">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={firstImage(s)}
                    onError={useFallbackImage}
                    alt=""
                    className="w-12 h-12 rounded object-cover bg-gray-100 border border-gray-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/services/${s._id}`}
                      className="font-medium text-sky-700 hover:text-red-700 hover:underline line-clamp-1"
                    >
                      {s.title}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {s.category} · {PRICING_LABEL[s.pricing?.type]}
                      {s.richContent?.enabled ? " · advert live" : ""}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 hidden md:table-cell whitespace-nowrap">
                {listPrice(s)}
              </td>
              <td className="px-4 py-3 hidden sm:table-cell">
                {s.ratings?.count ?
                  <Stars value={s.ratings.average} count={s.ratings.count} />
                : <span className="text-gray-400">No reviews</span>}
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                {s.popular?.bookingCount || 0}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                    s.isActive ?
                      "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${s.isActive ? "bg-emerald-500" : "bg-gray-400"}`}
                  />
                  {s.isActive ? "Active" : "Paused"}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    onClick={() => navigate(`/ServicesAdd/${s._id}`)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    loading={busyId === s._id}
                    onClick={() => onToggle(s)}
                  >
                    {s.isActive ? "Pause" : "Activate"}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ArtisanDashboard() {
  const { currentUser, isEmailVerified, emailVerificationRequired } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab =
    ["requests", "jobs", "listings"].includes(params.get("tab")) ?
      params.get("tab")
    : "requests";
  const [requestFilter, setRequestFilter] = useState("pending");
  const [jobFilter, setJobFilter] = useState("active");
  const [togglingId, setTogglingId] = useState(null);
  const [data, setData] = useState({
    loading: true,
    error: "",
    summary: null,
    requests: [],
    bookings: [],
    services: [],
  });

  const load = useCallback(async () => {
    try {
      const [summary, inbox, work, mine] = await Promise.all([
        api.getDashboardSummary(),
        api.getInbox({ limit: 50 }),
        api.getMyWork({ limit: 50 }),
        api.getMyServices(),
      ]);
      setData({
        loading: false,
        error: "",
        summary,
        requests: inbox.requests
          .filter((r) => r.status !== "booked" && r.status !== "cancelled")
          .map(fromRequest),
        bookings: work.bookings.map(fromBooking),
        services: mine.services || [],
      });
    } catch (err) {
      setData((d) => ({ ...d, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { handleAction, modals, busy } = useOrderActions("artisan", load);

  const setTab = (id) => {
    const next = new URLSearchParams(params);
    next.set("tab", id);
    setParams(next, { replace: true });
  };

  const counts = data.summary?.counts || { requests: {}, bookings: {} };
  const reqCount = (s) =>
    s === "all" ?
      data.requests.length
    : data.requests.filter((r) => r.status === s).length;
  const jobMatch = (b, f) =>
    f === "all" ? true
    : f === "active" ?
      ["awaiting_confirmation", "in_progress"].includes(b.status)
    : b.status === f;

  const requests = useMemo(
    () =>
      data.requests.filter(
        (r) => requestFilter === "all" || r.status === requestFilter,
      ),
    [data.requests, requestFilter],
  );
  const jobs = useMemo(
    () => data.bookings.filter((b) => jobMatch(b, jobFilter)),
    [data.bookings, jobFilter],
  );

  const toggleService = async (service) => {
    setTogglingId(service._id);
    try {
      await api.toggleServiceActive(service._id, !service.isActive);
      toast.success(
        service.isActive ?
          "Listing paused. It is hidden from search."
        : "Listing is live again",
      );
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const newRequests = data.summary?.attention?.newRequests || [];
  const rating = data.summary?.rating || { average: 0, count: 0 };
  const listings = data.summary?.listings || { active: 0, total: 0 };
  const activeJobs =
    (counts.bookings.awaiting_confirmation || 0) +
    (counts.bookings.in_progress || 0);

  return (
    <DashboardShell>
      <nav className="text-sm text-gray-500 mb-1" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">
          bizzbridge
        </Link>{" "}
        › <span className="text-gray-700">Artisan dashboard</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 flex items-center gap-2">
            {currentUser?.businessName || currentUser?.contactName}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Respond to requests, keep track of jobs and manage your listings.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate(`/profile/${currentUser?._id}`)}>
            <Store className="w-4 h-4" /> View your shop
          </Button>
          <Button variant="primary" onClick={() => navigate("/ServicesAdd")}>
            <Plus className="w-4 h-4" /> Add a service
          </Button>
        </div>
      </div>

      {emailVerificationRequired && !isEmailVerified && (
        <div className="mt-5 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-900">
          <MailCheck className="w-5 h-5 shrink-0" />
          <p className="flex-1">
            Verify your email to accept requests and publish services.
          </p>
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              navigate("/verify-email", { state: { from: "/dashboard" } })
            }
          >
            Verify now
          </Button>
        </div>
      )}

      <section
        className="mt-6 grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6"
        aria-label="At a glance"
      >
        <StatCard
          icon={Inbox}
          tone="amber"
          label="New requests"
          value={counts.requests.pending || 0}
          onClick={() => {
            setTab("requests");
            setRequestFilter("pending");
          }}
        />
        <StatCard
          icon={Clock3}
          tone="sky"
          label="Awaiting customer"
          value={counts.bookings.awaiting_confirmation || 0}
          onClick={() => {
            setTab("jobs");
            setJobFilter("active");
          }}
        />
        <StatCard
          icon={BriefcaseBusiness}
          tone="green"
          label="In progress"
          value={counts.bookings.in_progress || 0}
          onClick={() => {
            setTab("jobs");
            setJobFilter("active");
          }}
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed jobs"
          value={counts.bookings.completed || 0}
          onClick={() => {
            setTab("jobs");
            setJobFilter("completed");
          }}
        />
        <StatCard
          icon={Star}
          tone="amber"
          label="Average rating"
          value={rating.count ? rating.average.toFixed(1) : "—"}
          sub={
            rating.count ?
              `${rating.count} review${rating.count === 1 ? "" : "s"}`
            : "No reviews yet"
          }
        />
        <StatCard
          icon={BadgeCheck}
          label="Active listings"
          value={`${listings.active}/${listings.total}`}
          onClick={() => setTab("listings")}
        />
      </section>

      {newRequests.length > 0 && tab !== "requests" && (
        <section className="mt-6 bg-white border border-amber-300 border-l-4 border-l-amber-400 rounded-lg">
          <h2 className="px-4 pt-3 text-sm font-semibold text-gray-900">
            {newRequests.length} request{newRequests.length === 1 ? "" : "s"}{" "}
            waiting for your reply
          </h2>
          <ul className="divide-y divide-gray-100">
            {newRequests.map((r) => {
              const order = fromRequest(r);
              return (
                <li
                  key={r._id}
                  className="px-4 py-3 flex items-center gap-3 text-sm"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {r.service?.title}
                    </p>
                    <p className="text-gray-600 truncate">
                      {r.customer?.fullName || r.customer?.username} ·{" "}
                      {timeLeft(r.expiresAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleAction("accept", order)}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleAction("decline", order)}
                  >
                    Decline
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <Tabs
          label="Dashboard sections"
          value={tab}
          onChange={setTab}
          tabs={[
            {
              id: "requests",
              label: "Requests",
              count: counts.requests.pending || 0,
              highlight: true,
            },
            { id: "jobs", label: "Jobs", count: activeJobs },
            { id: "listings", label: "Listings", count: listings.total },
          ]}
        />
        <div className="mt-4">
          {data.loading ?
            <ListSkeleton />
          : data.error ?
            <ErrorBox message={data.error} onRetry={load} />
          : tab === "requests" ?
            <>
              <Chips
                options={REQUEST_FILTERS.map((f) => ({
                  ...f,
                  count: reqCount(f.id),
                }))}
                value={requestFilter}
                onChange={setRequestFilter}
              />
              <div className="mt-4">
                {requests.length ?
                  <OrderList
                    orders={requests}
                    render={(o) => (
                      <OrderCard
                        key={o.key}
                        order={o}
                        viewer="artisan"
                        onAction={handleAction}
                        busyAction={busy}
                      />
                    )}
                  />
                : <EmptyState
                    icon={Inbox}
                    title={
                      requestFilter === "pending" ? "No new requests" : (
                        "Nothing here"
                      )
                    }
                  >
                    {requestFilter === "pending" ?
                      "When a customer requests one of your services, it appears here. Requests expire after 7 days without a reply."
                    : "No requests match this filter."}
                  </EmptyState>
                }
              </div>
            </>
          : tab === "jobs" ?
            <>
              <Chips
                options={JOB_FILTERS.map((f) => ({
                  ...f,
                  count: data.bookings.filter((b) => jobMatch(b, f.id)).length,
                }))}
                value={jobFilter}
                onChange={setJobFilter}
              />
              <div className="mt-4">
                {jobs.length ?
                  <OrderList
                    orders={jobs}
                    render={(o) => (
                      <OrderCard
                        key={o.key}
                        order={o}
                        viewer="artisan"
                        onAction={handleAction}
                        busyAction={busy}
                      />
                    )}
                  />
                : <EmptyState icon={BriefcaseBusiness} title="No jobs here yet">
                    Accepted requests become jobs. The customer confirms the
                    agreement, then marks the job complete when it's done.
                  </EmptyState>
                }
              </div>
            </>
          : <Listings
              services={data.services}
              onToggle={toggleService}
              busyId={togglingId}
            />
          }
        </div>
      </section>
      {modals}
    </DashboardShell>
  );
}
