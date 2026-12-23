// "Request this service" dialog. Sends one request to the artisan; the artisan accepts
// (creating a booking and a sample agreement) or declines.
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, FileCheck2, MapPin } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { createRequest, getSavedAddresses } from "../../api/orders";
import { LAGOS_LGAS } from "../../utils/locationData";
import { useAuth } from "../../context/AuthContext";
import {
  artisanName,
  firstImage,
  naira,
  PRICING_LABEL,
} from "../../utils/format";
import { useFallbackImage } from "../../utils/placeholder";

const field =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400";
const today = () => new Date().toISOString().slice(0, 10);
const lgaName = (l) => (typeof l === "string" ? l : l.name);

export default function ServiceRequestForm({
  service,
  artisan,
  onClose,
  onSuccess,
}) {
  const { currentUser } = useAuth();
  const pricing = service?.pricing || {};
  const tiers = pricing.type === "categorized" ? pricing.categories || [] : [];
  const [form, setForm] = useState({
    selectedCategory: tiers.length === 1 ? tiers[0].name : "",
    message: "",
    preferredDate: "",
    lga: currentUser?.customerLocation?.lga || "",
    address: "",
    landmark: "",
    budget: "",
  });
  const [saved, setSaved] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getSavedAddresses()
      .then((r) => setSaved(r.addresses || []))
      .catch(() => {});
  }, []);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError("");
  };

  const price = useMemo(() => {
    if (pricing.type === "fixed") return naira(pricing.basePrice);
    if (pricing.type === "categorized") {
      const tier = tiers.find((t) => t.name === form.selectedCategory);
      return tier ?
          `${naira(tier.price)} · ${tier.duration}`
        : "Choose an option";
    }
    return "The artisan will quote a price";
  }, [pricing, tiers, form.selectedCategory]);

  const submit = async (e) => {
    e.preventDefault();
    if (tiers.length && !form.selectedCategory)
      return setError("Choose one of the options.");
    if (form.message.trim().length < 10)
      return setError(
        "Tell the artisan a little more about what you need (at least 10 characters).",
      );
    if (!form.preferredDate) return setError("Pick a preferred start date.");
    if (!form.lga)
      return setError("Choose the LGA where the work will happen.");

    setSubmitting(true);
    try {
      await createRequest({
        serviceId: service._id,
        message: form.message.trim(),
        selectedCategory: form.selectedCategory || undefined,
        preferredDate: form.preferredDate,
        budget:
          pricing.type === "negotiate" && form.budget ?
            Number(form.budget)
          : undefined,
        location: {
          lga: form.lga,
          address: form.address.trim(),
          landmark: form.landmark.trim(),
        },
      });
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Request this service"
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="request-form"
            loading={submitting}
          >
            Send request
          </Button>
        </>
      }
    >
      <form id="request-form" onSubmit={submit} className="space-y-4">
        <div className="flex gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
          <img
            src={firstImage(service)}
            onError={useFallbackImage}
            alt=""
            className="w-16 h-16 rounded object-cover bg-gray-100"
          />
          <div className="text-sm min-w-0">
            <p className="font-medium text-gray-900 line-clamp-1">
              {service?.title}
            </p>
            <p className="text-gray-600">by {artisanName(artisan)}</p>
            <p className="text-gray-900 mt-0.5">
              <span className="text-gray-500">
                {PRICING_LABEL[pricing.type]}:
              </span>{" "}
              {price}
            </p>
          </div>
        </div>

        {tiers.length > 0 && (
          <fieldset>
            <legend className="text-sm font-medium text-gray-800 mb-2">
              Choose an option
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {tiers.map((t) => (
                <label
                  key={t.name}
                  className={`border rounded-lg p-3 cursor-pointer text-sm ${
                    form.selectedCategory === t.name ?
                      "border-amber-500 bg-amber-50 ring-1 ring-amber-400"
                    : "border-gray-300 hover:border-gray-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="tier"
                    value={t.name}
                    checked={form.selectedCategory === t.name}
                    onChange={set("selectedCategory")}
                    className="sr-only"
                  />
                  <span className="flex justify-between gap-2 font-medium text-gray-900">
                    {t.name} <span>{naira(t.price)}</span>
                  </span>
                  <span className="block text-xs text-gray-600 mt-0.5">
                    {t.duration}
                    {t.description ? ` · ${t.description}` : ""}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <label
            htmlFor="req-message"
            className="block text-sm font-medium text-gray-800 mb-1"
          >
            What do you need?
          </label>
          <textarea
            id="req-message"
            rows={4}
            maxLength={1000}
            value={form.message}
            onChange={set("message")}
            className={field}
            placeholder="Sizes, colours, materials, anything the artisan should know"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="req-date"
              className="block text-sm font-medium text-gray-800 mb-1"
            >
              <CalendarDays className="inline w-4 h-4 mr-1 text-gray-500" />
              Preferred start date
            </label>
            <input
              id="req-date"
              type="date"
              min={today()}
              value={form.preferredDate}
              onChange={set("preferredDate")}
              className={field}
            />
          </div>
          {pricing.type === "negotiate" && (
            <div>
              <label
                htmlFor="req-budget"
                className="block text-sm font-medium text-gray-800 mb-1"
              >
                Your budget (₦){" "}
                <span className="text-gray-400 font-normal">optional</span>
              </label>
              <input
                id="req-budget"
                type="number"
                min="0"
                inputMode="numeric"
                value={form.budget}
                onChange={set("budget")}
                className={field}
                placeholder="e.g. 40000"
              />
            </div>
          )}
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-gray-800 mb-1">
            <MapPin className="inline w-4 h-4 mr-1 text-gray-500" />
            Where should the work happen?
          </legend>
          {saved.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {saved.map((a) => (
                <button
                  type="button"
                  key={a._id}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      lga: a.lga,
                      address: a.address || "",
                      landmark: a.landmark || "",
                    }))
                  }
                  className="text-xs border border-gray-300 rounded-full px-3 py-1 hover:border-gray-500"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              aria-label="LGA"
              value={form.lga}
              onChange={set("lga")}
              className={field}
            >
              <option value="">Choose an LGA</option>
              {LAGOS_LGAS.map((l) => (
                <option key={lgaName(l)} value={lgaName(l)}>
                  {lgaName(l)}
                </option>
              ))}
            </select>
            <input
              aria-label="Landmark"
              value={form.landmark}
              onChange={set("landmark")}
              maxLength={100}
              className={field}
              placeholder="Nearest landmark (optional)"
            />
          </div>
          <input
            aria-label="Street address"
            value={form.address}
            onChange={set("address")}
            maxLength={200}
            className={field}
            placeholder="Street address (optional, shared with the artisan)"
          />
        </fieldset>

        {error && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3 flex gap-2">
          <FileCheck2 className="w-4 h-4 shrink-0 text-gray-500" />
          <p>
            The artisan has 7 days to accept or decline. If they accept, you'll
            get a sample agreement to confirm from your dashboard. Payment is
            arranged directly with the artisan; bizzbridge never handles money.
          </p>
        </div>
      </form>
    </Modal>
  );
}
