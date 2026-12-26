"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  PackageCheck,
  Send,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { useToast } from "@/components/ui/ToastProvider";
import type { CollectionRequest, ServiceArea, WasteCategory } from "@/types";

interface SelectedItemDraft {
  category: WasteCategory;
  estimatedWeightKg: string;
  description: string;
  wasteImage: string;
}

const TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

export default function RequestPickupPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedItemDraft>>({});
  const [areaId, setAreaId] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTimeSlot, setPreferredTimeSlot] = useState(TIME_SLOTS[1]);
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<WasteCategory[]>("/categories", { requireAuth: false }),
      apiFetch<ServiceArea[]>("/areas", { requireAuth: false }),
    ])
      .then(([cats, areaList]) => {
        setCategories(cats);
        setAreas(areaList);
        if (areaList.length > 0) setAreaId(areaList[0]._id);
      })
      .catch((err) => showToast(err.message || "Failed to load form options", "error"))
      .finally(() => setLoadingInit(false));
  }, [showToast]);

  const toggleCategory = (cat: WasteCategory) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[cat._id]) {
        delete next[cat._id];
      } else {
        next[cat._id] = {
          category: cat,
          estimatedWeightKg: "5",
          description: "",
          wasteImage: "",
        };
      }
      return next;
    });
  };

  const updateItemField = (
    catId: string,
    field: "estimatedWeightKg" | "description" | "wasteImage",
    value: string
  ) => {
    setSelectedMap((prev) => ({
      ...prev,
      [catId]: {
        ...prev[catId],
        [field]: value,
      },
    }));
  };

  const selectedItems = Object.values(selectedMap);
  const estimatedTotalFee = selectedItems.reduce((sum, item) => {
    const w = parseFloat(item.estimatedWeightKg) || 0;
    return sum + w * item.category.pricePerKg;
  }, 0);

  const selectedArea = areas.find((a) => a._id === areaId);

  const validateAndNext = () => {
    if (step === 1) {
      if (selectedItems.length === 0) {
        showToast("Please select at least one waste category.", "error");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      for (const item of selectedItems) {
        const weight = parseFloat(item.estimatedWeightKg);
        if (Number.isNaN(weight) || weight <= 0) {
          showToast(
            `Please enter a valid positive weight for ${item.category.name}.`,
            "error"
          );
          return;
        }
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!areaId) {
        showToast("Please select an active service area.", "error");
        return;
      }
      if (pickupAddress.trim().length < 5) {
        showToast("Please enter a complete pickup address.", "error");
        return;
      }
      if (!preferredDate) {
        showToast("Please select a preferred pickup date.", "error");
        return;
      }
      setStep(4);
    }
  };

  const handleSubmitRequest = async () => {
    setSubmitting(true);
    try {
      const created = await apiFetch<CollectionRequest>("/customer/requests", {
        method: "POST",
        body: JSON.stringify({
          areaId,
          pickupAddress: pickupAddress.trim(),
          preferredDate,
          preferredTimeSlot,
          instructions: instructions.trim(),
          items: selectedItems.map((item) => ({
            categoryId: item.category._id,
            estimatedWeightKg: parseFloat(item.estimatedWeightKg),
            description: item.description.trim(),
            wasteImage: item.wasteImage.trim(),
          })),
        }),
      });

      showToast(
        `Request ${created.requestNumber} submitted successfully!`,
        "success"
      );
      router.push(`/dashboard/requests/${created._id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to submit collection request.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Request Waste Collection
        </h2>
        <p className="text-sm text-slate-500">
          Follow the 4 quick steps below to schedule a certified waste pickup.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        {[
          { num: 1, label: "Categories" },
          { num: 2, label: "Quantities" },
          { num: 3, label: "Pickup Info" },
          { num: 4, label: "Review & Submit" },
        ].map((s) => (
          <div
            key={s.num}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
              step === s.num
                ? "bg-emerald-600 text-white"
                : step > s.num
                ? "bg-emerald-50 text-emerald-700"
                : "text-slate-400"
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
              {step > s.num ? "✓" : s.num}
            </span>
            <span className="hidden sm:inline">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Step 1: Select Waste Categories */}
      {step === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Step 1: Select Waste Categories
            </h3>
            <p className="text-xs text-slate-500">
              You can select multiple active waste categories in a single pickup
              request.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const isSelected = Boolean(selectedMap[cat._id]);
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all ${
                    isSelected
                      ? "border-emerald-600 bg-emerald-50/40 shadow-md"
                      : "border-slate-200 bg-white hover:border-emerald-300"
                  }`}
                >
                  <div className="relative h-32 w-full bg-slate-100">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover"
                    />
                    {isSelected && (
                      <div className="absolute top-2 right-2 rounded-full bg-emerald-600 p-1 text-white">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      {formatCurrency(cat.pricePerKg)} / kg
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Estimated Waste Quantity */}
      {step === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Step 2: Enter Estimated Waste Quantity
            </h3>
            <p className="text-xs text-slate-500">
              Estimated weight is for initial planning and fee estimation. Your
              assigned Operator will weigh the actual waste at collection.
            </p>
          </div>

          <div className="space-y-5">
            {selectedItems.map((item) => (
              <div
                key={item.category._id}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.category.image}
                      alt={item.category.name}
                      className="h-12 w-12 rounded-xl object-cover"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {item.category.name}
                      </h4>
                      <p className="text-xs text-emerald-700 font-semibold">
                        Rate: {formatCurrency(item.category.pricePerKg)} / kg
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">Est. Subtotal</span>
                    <p className="text-base font-extrabold text-slate-900">
                      {formatCurrency(
                        (parseFloat(item.estimatedWeightKg) || 0) *
                          item.category.pricePerKg
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Estimated Weight (kg) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={item.estimatedWeightKg}
                      onChange={(e) =>
                        updateItemField(
                          item.category._id,
                          "estimatedWeightKg",
                          e.target.value
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Optional Description
                    </label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        updateItemField(
                          item.category._id,
                          "description",
                          e.target.value
                        )
                      }
                      placeholder="e.g. 2 large bags of rinsed PET bottles"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <ImageUploader
                  label="Optional Waste Photo"
                  folder="waste-items"
                  value={item.wasteImage}
                  onChange={(url) =>
                    updateItemField(item.category._id, "wasteImage", url)
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Pickup Information */}
      {step === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Step 3: Pickup Information
            </h3>
            <p className="text-xs text-slate-500">
              Select an active service area and tell us where and when to pick up.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Active Service Area <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  {areas.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Pickup Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="House / Apt / Street address"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Preferred Pickup Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Preferred Time Slot <span className="text-rose-500">*</span>
              </label>
              <select
                value={preferredTimeSlot}
                onChange={(e) => setPreferredTimeSlot(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Additional Instructions (Optional)
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Gate code, parking notes, or special handling instructions..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Step 4: Review & Submit */}
      {step === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Step 4: Review & Submit Request
              </h3>
              <p className="text-xs text-slate-500">
                Verify your categories, quantities, and pickup details before
                submitting.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Est. Weight</th>
                  <th className="px-4 py-3 text-right">Est. Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedItems.map((item) => {
                  const w = parseFloat(item.estimatedWeightKg) || 0;
                  return (
                    <tr key={item.category._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {item.category.name}
                        {item.description && (
                          <p className="text-xs font-normal text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatCurrency(item.category.pricePerKg)}/kg
                      </td>
                      <td className="px-4 py-3 text-slate-600">{w} kg</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(w * item.category.pricePerKg)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-emerald-50">
                <tr>
                  <td colSpan={3} className="px-4 py-3 font-bold text-emerald-900">
                    Estimated Collection Fee
                  </td>
                  <td className="px-4 py-3 text-right text-base font-extrabold text-emerald-700">
                    {formatCurrency(estimatedTotalFee)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">
                Service Area & Address
              </p>
              <p className="mt-1 font-semibold text-slate-800">
                {pickupAddress}
              </p>
              <p className="text-xs text-slate-500">
                {selectedArea?.name}, {selectedArea?.city}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">
                Preferred Schedule
              </p>
              <p className="mt-1 font-semibold text-slate-800">{preferredDate}</p>
              <p className="text-xs text-slate-500">{preferredTimeSlot}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1 || submitting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={validateAndNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Continue
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmitRequest}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        )}
      </div>
    </div>
  );
}
