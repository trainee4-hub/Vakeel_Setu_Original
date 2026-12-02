import { API_BASE_URL } from "@shared/services/apiClient";
import { getAuthToken } from "@/utils/auth";

/* =========================================================================
   HEADERS
============================================================================ */

const getJsonHeaders = () => {
  const token =
    getAuthToken();

  return {
    Accept: "application/json",
    "Content-Type": "application/json",

    ...(token
      ? {
          Authorization:
            `Bearer ${token}`,
        }
      : {}),
  };
};

const getUploadHeaders = () => {
  const token =
    getAuthToken();

  return {
    Accept: "application/json",

    ...(token
      ? {
          Authorization:
            `Bearer ${token}`,
        }
      : {}),
  };
};

/* =========================================================================
   RESPONSE
============================================================================ */

const parseResponse = async (
  response,
  {
    method = "REQUEST",
    endpoint = "",
    requestBody = null,
  } = {},
) => {
  let payload = null;

  try {
    payload =
      await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    console.error(
      "[advocateProfileApi] Request failed:",
      {
        method,
        endpoint:
          `${API_BASE_URL}${endpoint}`,
        status:
          response.status,
        statusText:
          response.statusText,
        requestBody,
        response:
          payload,
      },
    );

    const error =
      new Error(
        payload?.message ||
          payload?.error ||
          payload?.errors?.[0]
            ?.message ||
          `Request failed with status ${response.status}`,
      );

    error.status =
      response.status;

    error.data =
      payload;

    error.requestBody =
      requestBody;

    throw error;
  }

  return payload;
};

/* =========================================================================
   GET
============================================================================ */

const get = async (
  endpoint,
) => {
  const response =
    await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "GET",

        credentials:
          "include",

        headers:
          getUploadHeaders(),
      },
    );

  return parseResponse(
    response,
    {
      method: "GET",
      endpoint,
    },
  );
};

/* =========================================================================
   PATCH
============================================================================ */

const patch = async (
  endpoint,
  body,
) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  const response =
    await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "PATCH",

        credentials:
          "include",

        headers: isFormData
          ? getUploadHeaders()
          : getJsonHeaders(),

        body: isFormData
          ? body
          : JSON.stringify(body),
      },
    );

  return parseResponse(
    response,
    {
      method: "PATCH",
      endpoint,
      requestBody:
        body,
    },
  );
};

/* =========================================================================
   POST & DELETE
============================================================================ */

const post = async (
  endpoint,
  body = null,
) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  const response =
    await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "POST",

        credentials:
          "include",

        headers: isFormData
          ? getUploadHeaders()
          : getJsonHeaders(),

        body: isFormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
      },
    );

  return parseResponse(
    response,
    {
      method: "POST",
      endpoint,
      requestBody: body,
    },
  );
};

const del = async (
  endpoint,
) => {
  const response =
    await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "DELETE",

        credentials:
          "include",

        headers:
          getUploadHeaders(),
      },
    );

  return parseResponse(
    response,
    {
      method: "DELETE",
      endpoint,
    },
  );
};

/* =========================================================================
   UPLOAD
============================================================================ */

const upload = async (
  endpoint,
  formData,
) => {
  const response =
    await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "POST",

        credentials:
          "include",

        /*
         * FormData ke saath Content-Type manually
         * mat lagana. Browser boundary set karega.
         */
        headers:
          getUploadHeaders(),

        body:
          formData,
      },
    );

  return parseResponse(
    response,
    {
      method: "POST",
      endpoint,
    },
  );
};

/* =========================================================================
   API
============================================================================ */

export const advocateProfileApi = {
  async getProfile() {
    return get(
      "/advocate/profile",
    );
  },

  async updateProfile(
    payload,
  ) {
    return patch(
      "/advocate/profile",
      payload,
    );
  },

  async uploadPhoto(file) {
    const formData =
      new FormData();

    formData.append(
      "profilePhoto",
      file,
    );

    return upload(
      "/advocate/profile/photo",
      formData,
    );
  },

  async uploadDocuments({
    barCouncilIdCard,
    enrollmentCertificate,
  } = {}) {
    const formData = new FormData();

    if (barCouncilIdCard) {
      formData.append("barCouncilIdCard", barCouncilIdCard);
    }

    if (enrollmentCertificate) {
      formData.append("enrollmentCertificate", enrollmentCertificate);
    }

    return upload(
      "/advocate/profile/documents",
      formData,
    );
  },

  async submitForApproval() {
    return post(
      "/advocate/profile/submit-for-approval",
    );
  },

  async withdrawProfileChange() {
    return post(
      "/advocate/profile/changes/withdraw",
    );
  },

  async discardProfileChange() {
    return del(
      "/advocate/profile/changes",
    );
  },
};

export default advocateProfileApi;