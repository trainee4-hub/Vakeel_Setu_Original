import { adminRequest, extractList, extractRecord, idPath, paginateResponse } from "../../utils/adminUtils";

export async function getAdminCoupons({
  status = "all",
  search = "",
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", String(status));
  if (search) params.set("search", String(search));
  if (page) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));

  const response = await adminRequest(`/admin/coupons?${params.toString()}`);
  const items = extractList(response, ["coupons", "data"]);
  return paginateResponse(items, response?.pagination, page, limit);
}

export async function createAdminCoupon(payload) {
  const response = await adminRequest("/admin/coupons", {
    method: "POST",
    body: payload,
  });
  return extractRecord(response, ["coupon", "data"]);
}

export async function updateAdminCoupon(id, payload) {
  const response = await adminRequest(`/admin/coupons/${idPath(id)}`, {
    method: "PATCH",
    body: payload,
  });
  return extractRecord(response, ["coupon", "data"]);
}

export async function toggleAdminCouponStatus(id, isActive) {
  const response = await adminRequest(`/admin/coupons/${idPath(id)}/status`, {
    method: "PATCH",
    body: { isActive: Boolean(isActive) },
  });
  return extractRecord(response, ["coupon", "data"]);
}

export async function deleteAdminCoupon(id) {
  return adminRequest(`/admin/coupons/${idPath(id)}`, {
    method: "DELETE",
  });
}

export async function getCouponRedemptions(id, { page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (page) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));

  const response = await adminRequest(
    `/admin/coupons/${idPath(id)}/redemptions?${params.toString()}`,
  );
  const items = extractList(response, ["redemptions", "data"]);
  return paginateResponse(items, response?.pagination, page, limit);
}
