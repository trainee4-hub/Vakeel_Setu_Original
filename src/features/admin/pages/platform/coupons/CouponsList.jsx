import { useCallback, useEffect, useState } from "react";
import PageHeader from "@shared/components/ui/PageHeader";
import Card from "@shared/components/ui/Card";
import Pagination from "@shared/components/ui/Pagination";
import ConfirmModal from "@shared/components/ui/ConfirmModal";
import { EmptyState } from "@shared/components/feedback/EmptyState";
import { ErrorState } from "@shared/components/feedback/ErrorState";
import { CardGridSkeleton } from "@shared/components/feedback/LoadingSkeleton";
import { Button, Icon } from "@shared/components/ui/Button";
import { useToast } from "@shared/components/ui/Toast";
import { formatDateTime } from "../../../utils/adminUtils";
import {
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  toggleAdminCouponStatus,
  deleteAdminCoupon,
  getCouponRedemptions,
} from "../../../services/platform/adminCouponsApi";

const INITIAL_FORM = {
  code: "",
  description: "",
  discountType: "PERCENT",
  percentOff: "",
  flatAmount: "",
  maxDiscount: "",
  perUserLimit: "1",
  isActive: true,
};

function formatRupees(val) {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

function getDiscountLabel(coupon) {
  if (coupon?.label) return coupon.label;
  if (coupon?.discountType === "PERCENT") {
    const cap = coupon?.maxDiscount ? ` (up to ₹${coupon.maxDiscount})` : "";
    return `${coupon.percentOff}% off${cap}`;
  }
  return `₹${coupon?.flatAmount ?? 0} flat off`;
}

export default function CouponsList() {
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState({ items: [], pagination: {} });
  const [reloadKey, setReloadKey] = useState(0);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [couponToDelete, setCouponToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Usage / Redemptions modal state
  const [usageCoupon, setUsageCoupon] = useState(null);
  const [redemptionsData, setRedemptionsData] = useState({ items: [], pagination: {} });
  const [redemptionsPage, setRedemptionsPage] = useState(1);
  const [redemptionsLoading, setRedemptionsLoading] = useState(false);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminCoupons({
        status: statusFilter,
        search: searchQuery,
        page,
        limit: 15,
      });
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load coupons.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons, reloadKey]);

  const loadRedemptions = useCallback(async (couponId, targetPage = 1) => {
    if (!couponId) return;
    setRedemptionsLoading(true);
    try {
      const res = await getCouponRedemptions(couponId, { page: targetPage, limit: 15 });
      setRedemptionsData(res);
    } catch (err) {
      toast.show(err?.message || "Failed to load coupon usage.", "error");
    } finally {
      setRedemptionsLoading(false);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setForm({
      code: coupon.code || "",
      description: coupon.description || "",
      discountType: coupon.discountType || "PERCENT",
      percentOff: coupon.percentOff != null ? String(coupon.percentOff) : "",
      flatAmount: coupon.flatAmount != null ? String(coupon.flatAmount) : "",
      maxDiscount: coupon.maxDiscount != null ? String(coupon.maxDiscount) : "",
      perUserLimit: coupon.perUserLimit != null ? String(coupon.perUserLimit) : "1",
      isActive: Boolean(coupon.isActive),
    });
    setFormError("");
    setFormOpen(true);
  };

  const openUsageModal = (coupon) => {
    setUsageCoupon(coupon);
    setRedemptionsPage(1);
    setRedemptionsData({ items: [], pagination: {} });
    loadRedemptions(coupon.id, 1);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const code = form.code.trim().toUpperCase();
    if (!code) {
      setFormError("Coupon code is required.");
      return;
    }

    const perUserLimit = Number(form.perUserLimit);
    if (!Number.isInteger(perUserLimit) || perUserLimit < 1) {
      setFormError("Uses per user must be a whole number >= 1.");
      return;
    }

    const payload = {
      ...(editingCoupon && Number(editingCoupon.timesUsed || 0) > 0 ? {} : { code }),
      description: form.description.trim(),
      discountType: form.discountType,
      perUserLimit,
      isActive: Boolean(form.isActive),
    };

    if (form.discountType === "PERCENT") {
      const pct = Number(form.percentOff);
      if (!Number.isInteger(pct) || pct < 1 || pct > 99) {
        setFormError("Percentage off must be a whole number between 1 and 99.");
        return;
      }
      payload.percentOff = pct;
      if (form.maxDiscount !== "" && form.maxDiscount != null) {
        const cap = Number(form.maxDiscount);
        if (!Number.isFinite(cap) || cap <= 0) {
          setFormError("Max discount must be greater than 0.");
          return;
        }
        payload.maxDiscount = cap;
      } else {
        payload.maxDiscount = null;
      }
    } else {
      const flat = Number(form.flatAmount);
      if (!Number.isFinite(flat) || flat <= 0) {
        setFormError("Flat discount amount must be greater than 0.");
        return;
      }
      payload.flatAmount = flat;
    }

    setSaving(true);
    try {
      if (editingCoupon) {
        await updateAdminCoupon(editingCoupon.id, payload);
        toast.show("Coupon updated.", "success");
      } else {
        await createAdminCoupon(payload);
        toast.show("Coupon created.", "success");
      }
      setFormOpen(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      const msg = err?.data?.message || err?.message || "Failed to save coupon.";
      setFormError(msg);
      toast.show(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (coupon) => {
    const nextStatus = !coupon.isActive;
    try {
      await toggleAdminCouponStatus(coupon.id, nextStatus);
      toast.show(`Coupon ${nextStatus ? "activated" : "deactivated"}.`, "success");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.show(err?.message || "Failed to update coupon status.", "error");
    }
  };

  const handleDelete = async () => {
    if (!couponToDelete) return;
    setDeleting(true);
    try {
      await deleteAdminCoupon(couponToDelete.id);
      toast.show("Coupon deleted.", "success");
      setCouponToDelete(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.show(err?.message || "Failed to delete coupon.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const isCodeLocked = Boolean(editingCoupon && Number(editingCoupon.timesUsed || 0) > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Consultancy Coupons"
          description="Create and manage promo codes for consultancy bookings."
        />
        <Button variant="primary" icon="add" onClick={openCreateModal}>
          Create Coupon
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {["all", "active", "inactive"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
              setPage(1);
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search code or description..."
              className="w-full sm:w-64 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
            />
            <Button type="submit" variant="secondary" className="!py-1.5 !text-xs">
              Search
            </Button>
          </form>
        </div>
      </Card>

      {/* List */}
      {loading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState
          title="Could not load coupons"
          message={error}
          actionLabel="Retry"
          onAction={() => setReloadKey((k) => k + 1)}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="local_offer"
          title="No coupons found"
          message="Create a consultancy coupon to offer discounts to users."
        />
      ) : (
        <Card className="overflow-hidden border border-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Per-user limit</th>
                  <th className="px-4 py-3">Times used</th>
                  <th className="px-4 py-3">Total discount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.items.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {coupon.code}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[220px] truncate">
                      {coupon.description || "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700 whitespace-nowrap">
                      {getDiscountLabel(coupon)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {coupon.perUserLimit ?? 1}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {coupon.timesUsed ?? 0}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {formatRupees(coupon.totalDiscountGiven)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(coupon)}
                        aria-label={`Toggle ${coupon.code} status`}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          coupon.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            coupon.isActive ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {coupon.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openUsageModal(coupon)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Usage
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(coupon)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setCouponToDelete(coupon)}
                          className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 p-4">
            <Pagination
              pagination={data.pagination}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        </Card>
      )}

      {/* CREATE / EDIT MODAL */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => !saving && setFormOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingCoupon ? `Edit Coupon (${editingCoupon.code})` : "Create Coupon"}
              </h3>
              <button
                type="button"
                onClick={() => !saving && setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Coupon Code
                </label>
                <input
                  type="text"
                  value={form.code}
                  disabled={isCodeLocked}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. FIRST50"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-amber-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                />
                {isCodeLocked && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    Code cannot be changed after first use.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Description
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. 50% off up to ₹200"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Discount Type
                </label>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="discountType"
                      value="PERCENT"
                      checked={form.discountType === "PERCENT"}
                      onChange={() => setForm((f) => ({ ...f, discountType: "PERCENT" }))}
                    />
                    <span>Percentage (%)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="discountType"
                      value="FLAT"
                      checked={form.discountType === "FLAT"}
                      onChange={() => setForm((f) => ({ ...f, discountType: "FLAT" }))}
                    />
                    <span>Flat amount (₹)</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {form.discountType === "PERCENT" ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Percentage Off (1–99)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={form.percentOff}
                        onChange={(e) => setForm((f) => ({ ...f, percentOff: e.target.value }))}
                        placeholder="50"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Max Discount ₹ (optional)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.maxDiscount}
                        onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))}
                        placeholder="200"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Flat Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.flatAmount}
                      onChange={(e) => setForm((f) => ({ ...f, flatAmount: e.target.value }))}
                      placeholder="100"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Uses Per User
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.perUserLimit}
                    onChange={(e) => setForm((f) => ({ ...f, perUserLimit: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                <span>Active (visible in Available offers)</span>
              </label>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving..." : editingCoupon ? "Save Changes" : "Create Coupon"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USAGE / REDEMPTIONS MODAL */}
      {usageCoupon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setUsageCoupon(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Coupon Usage — <span className="font-mono">{usageCoupon.code}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {usageCoupon.timesUsed ?? 0} redemptions · Total discount{" "}
                  {formatRupees(usageCoupon.totalDiscountGiven)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUsageCoupon(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              {redemptionsLoading ? (
                <CardGridSkeleton count={2} />
              ) : redemptionsData.items.length === 0 ? (
                <EmptyState
                  icon="receipt_long"
                  title="No redemptions yet"
                  message="This coupon has not been redeemed on any paid consultancy yet."
                />
              ) : (
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">User</th>
                      <th className="px-3 py-2">Booking / Payment Ref</th>
                      <th className="px-3 py-2">Discount</th>
                      <th className="px-3 py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {redemptionsData.items.map((r, idx) => (
                      <tr key={r.id || idx}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {r.user?.fullName || "User"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {r.user?.email || "—"}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-700">
                          {r.bookingId || r.consultancyRequestId || r.paymentId || "—"}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-emerald-700">
                          {formatRupees(r.discount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-500">
                          {formatDateTime(r.createdAt || r.redeemedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {redemptionsData.pagination?.totalPages > 1 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <Pagination
                  pagination={redemptionsData.pagination}
                  onPageChange={(p) => {
                    setRedemptionsPage(p);
                    loadRedemptions(usageCoupon.id, p);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      <ConfirmModal
        open={Boolean(couponToDelete)}
        title="Delete Coupon"
        message={`Are you sure you want to delete coupon "${couponToDelete?.code}"? It will disappear from Available offers, while past redemption history is kept.`}
        confirmLabel="Delete Coupon"
        variant="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setCouponToDelete(null)}
      />
    </div>
  );
}
