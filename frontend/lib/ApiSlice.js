import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "./cookieOptions";
import { redirectToAuthUnlessOnSignIn } from "./authRedirect";

const apiRoot = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

// Support either:
// - NEXT_PUBLIC_API_URL=https://host (recommended)
// - NEXT_PUBLIC_API_URL=https://host/api/v1 (legacy)
const baseUrl = apiRoot.endsWith("/api/v1") ? apiRoot : `${apiRoot}/api/v1`;

export const API_BASE_URL = baseUrl;

export const getDocumentViewUrl = (documentId) =>
  `${API_BASE_URL}/documents/${documentId}/view`;

export const getDocumentUrlEndpoint = (documentId) =>
  `${API_BASE_URL}/documents/${documentId}/url`;

const baseQuery = fetchBaseQuery({
  baseUrl,
  prepareHeaders: (headers) => {
    const token = Cookies.get("access_token");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    headers.set("Content-Type", "application/json");

    return headers;
  },
});

let isRefreshing = false;
let refreshPromise = null;

/** Auth endpoints whose 401 must not trigger token-refresh or session_ended redirect */
function isExpected401FromAuthCredentialRequest(args) {
  if (!args || typeof args !== "object") return false;
  const method = String(args.method || "GET").toUpperCase();
  if (method !== "POST") return false;
  const url = args.url || "";
  // login / register — wrong credentials; logout — already-invalid token, treat as clean logout
  return url === "/auth/login" || url === "/auth/register" || url === "/auth/logout";
}

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result?.error?.status === 401) {
    if (isExpected401FromAuthCredentialRequest(args)) {
      return result;
    }
    const refreshToken = Cookies.get("refresh_token");

    if (refreshToken) {
      if (isRefreshing && refreshPromise) {
        try {
          await refreshPromise;
          result = await baseQuery(args, api, extraOptions);
        } catch {
          return result;
        }
      } else {
        // Start refresh process
        isRefreshing = true;
        refreshPromise = (async () => {
          try {
            // Call refresh endpoint
            const refreshResult = await baseQuery(
              {
                url: "/auth/refresh",
                method: "POST",
                body: { refresh_token: refreshToken },
              },
              api,
              extraOptions
            );

            if (refreshResult?.data) {
              // Update tokens in cookies
              Cookies.set("access_token", refreshResult.data.access_token, getAuthCookieOptions());
              Cookies.set("refresh_token", refreshResult.data.refresh_token, getRefreshCookieOptions());
              return true; // Success
            } else {
              redirectToAuthUnlessOnSignIn();
              throw new Error("Refresh failed");
            }
          } catch (error) {
            redirectToAuthUnlessOnSignIn();
            throw error;
          } finally {
            isRefreshing = false;
            refreshPromise = null;
          }
        })();

        try {
          await refreshPromise;
          result = await baseQuery(args, api, extraOptions);
        } catch {
          return result;
        }
      }
    } else {
      redirectToAuthUnlessOnSignIn();
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,

  tagTypes: ["Auth", "Items", "Users", "Documents", "Audio", "Branches", "Tenants", "AdminUsers", "AuditLogs", "BranchDocuments", "DashboardStats", "UsageStats", "MyUsage", "ChatHistory"],

  endpoints: (builder) => ({
    // ─── AUTH ─────────────────────────

    loginUser: builder.mutation({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["Auth"],
    }),

    registerUser: builder.mutation({
      query: (userData) => ({
        url: "/auth/register",
        method: "POST",
        body: userData,
      }),
    }),

    logoutUser: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      invalidatesTags: ["Auth"],
    }),

    getMe: builder.query({
      query: () => "/auth/me",
      providesTags: ["Auth"],
    }),

    refreshMe: builder.mutation({
      query: (refreshToken) => ({
        url: "/auth/refresh",
        method: "POST",
        body: { refresh_token: refreshToken },
      }),
    }),

    getAcceptInvite: builder.query({
      query: (token) => ({
        url: "/auth/accept-invite",
        params: { token },
      }),
    }),

    postSetPassword: builder.mutation({
      query: (body) => ({
        url: "/auth/set-password",
        method: "POST",
        body,
      }),
    }),

    postForgotPassword: builder.mutation({
      query: (body) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),

    postResetPassword: builder.mutation({
      query: (body) => ({
        url: "/auth/reset-password",
        method: "POST",
        body,
      }),
    }),

    verifyOtp: builder.mutation({
      query: (body) => ({
        url: "/auth/verify-otp",
        method: "POST",
        body,
      }),
    }),

    updateOtpPreference: builder.mutation({
      query: (body) => ({
        url: "/auth/me/otp-preference",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Auth"],
    }),

    // ─── USAGE (customer) ─────────────────────────

    getMyUsage: builder.query({
      query: () => "/usage/my-usage",
      providesTags: [{ type: "MyUsage", id: "ME" }],
    }),

    // ─── ADMIN ─────────────────────────

    getDashboardStats: builder.query({
      query: () => "/admin/dashboard-stats",
      providesTags: [{ type: "DashboardStats", id: "STATS" }],
    }),

    getBranchDetail: builder.query({
      query: (branchId) => `/admin/branches/${branchId}`,
      providesTags: (result, error, branchId) => [
        { type: "Branches", id: branchId },
        { type: "Branches", id: "LIST" },
      ],
    }),

    getBranches: builder.query({
      query: () => "/admin/branches",
      providesTags: (result) => {
        const branches = result?.branches ?? [];
        return [
          ...branches.map((branch) => ({ type: "Branches", id: branch.id })),
          { type: "Branches", id: "LIST" },
        ];
      },
    }),

    createBranch: builder.mutation({
      query: (body) => ({
        url: "/admin/branches",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Branches", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),

    updateBranch: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/branches/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "Branches", id: arg.id },
        { type: "Branches", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),
    deleteBranch: builder.mutation({
      query: (id) => ({
        url: `/admin/branches/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Branches", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),

    getTenants: builder.query({
      query: () => "/admin/tenants",
      providesTags: (result) => {
        const tenants = result?.tenants ?? [];
        return [
          ...tenants.map((tenant) => ({ type: "Tenants", id: tenant.id })),
          { type: "Tenants", id: "LIST" },
        ];
      },
    }),

    createTenant: builder.mutation({
      query: (body) => ({
        url: "/admin/tenants",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Tenants", id: "LIST" },
        { type: "Branches", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),

    updateTenant: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/tenants/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "Tenants", id: arg.id },
        { type: "Tenants", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),
    deleteTenant: builder.mutation({
      query: (id) => ({
        url: `/admin/tenants/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Tenants", id: "LIST" },
        { type: "Branches", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),

    getTenantUsers: builder.query({
      query: (tenantId) => `/admin/tenants/${tenantId}/users`,
      providesTags: (result, error, tenantId) => {
        const users = result?.users ?? [];
        return [
          ...users.map((user) => ({ type: "AdminUsers", id: user.id })),
          { type: "AdminUsers", id: `TENANT-${tenantId}` },
        ];
      },
    }),

    updateUser: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/users/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "AdminUsers", id: arg.id },
        { type: "AdminUsers", id: `TENANT-${arg.tenant_id}` },
        { type: "Tenants", id: arg.tenant_id },
        { type: "Tenants", id: "LIST" },
      ],
    }),
    hardDeleteUser: builder.mutation({
      query: ({ id, tenantId }) => ({
        url: `/admin/users/${id}`,
        method: "DELETE",
        params: { tenant_id: tenantId },
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "AdminUsers", id: arg.id },
        { type: "AdminUsers", id: `TENANT-${arg.tenantId}` },
        { type: "Tenants", id: arg.tenantId },
        { type: "Tenants", id: "LIST" },
      ],
    }),

    inviteUser: builder.mutation({
      query: (body) => ({
        url: "/admin/invite-user",
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "AdminUsers", id: `TENANT-${arg.tenant_id}` },
        { type: "Tenants", id: arg.tenant_id },
        { type: "Tenants", id: "LIST" },
        { type: "DashboardStats", id: "STATS" },
      ],
    }),

    getAuditLogs: builder.query({
      query: (params = {}) => ({
        url: "/admin/audit-logs",
        params: {
          limit: 100,
          ...params,
        },
      }),
      providesTags: [{ type: "AuditLogs", id: "LIST" }],
    }),

    getUsageStats: builder.query({
      query: (days = 30) => ({
        url: "/admin/usage-stats",
        params: { days },
      }),
      providesTags: [{ type: "UsageStats", id: "STATS" }],
    }),

    // ─── BRANCH DOCUMENTS (Admin) ─────────────────────────
    getBranchDocuments: builder.query({
      query: (branchId) => `/admin/branches/${branchId}/documents`,
      providesTags: (result, error, branchId) => [
        { type: "BranchDocuments", id: branchId },
        { type: "BranchDocuments", id: "LIST" },
      ],
    }),

    uploadBranchDocument: builder.mutation({
      query: ({ branchId, formData }) => ({
        url: `/admin/branches/${branchId}/documents/upload`,
        method: "POST",
        body: formData,
        formData: true,
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "BranchDocuments", id: arg.branchId },
        { type: "BranchDocuments", id: "LIST" },
      ],
    }),

    deleteBranchDocument: builder.mutation({
      query: ({ branchId, documentId }) => ({
        url: `/admin/branches/${branchId}/documents/${documentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result, error, arg) => [
        { type: "BranchDocuments", id: arg.branchId },
        { type: "BranchDocuments", id: "LIST" },
      ],
    }),

    // ─── CHAT ─────────────────────────

    postChat: builder.mutation({
      query: (chatData) => ({
        url: "/chat/",
        method: "POST",
        body: chatData,
      }),
    }),

    postChatStream: builder.mutation({
      query: (chatData) => ({
        url: "/chat/stream",
        method: "POST",
        body: chatData,
      }),
    }),

    getConversation: builder.query({
      query: (conversationId) => `/chat/${conversationId}`,
}),

    deleteConversation: builder.mutation({
      query: (conversationId) => ({
        url: `/chat/${conversationId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["ChatHistory"],
    }),
    
    getChatHistory: builder.query({
      query: () => "/chat/history",
      providesTags: ["ChatHistory"],
    }),
    
uploadDocument: builder.mutation({
  query: (formData) => ({
    url: '/documents/upload',
    method: 'POST',
    body: formData,
    formData: true,
  }),
  invalidatesTags: ['Documents'],
}),

getDocuments: builder.query({
  query: () => '/documents',
  providesTags: ['Documents'],
}),

deleteDocument: builder.mutation({
  query: (documentId) => ({
    url: `/documents/${documentId}`,
    method: 'DELETE',
  }),
  invalidatesTags: ['Documents'],
}),

uploadAudio: builder.mutation({
  query: (formData) => ({
    url: '/audio/upload',
    method: 'POST',
    body: formData,
    formData: true,
  }),
  invalidatesTags: ['Audio'],
}),

getAudio: builder.query({
  query: () => '/audio',
  providesTags: ['Audio'],
}),

// Poll audio document status
getAudioStatus: builder.query({
  query: (documentId) => `/audio/${documentId}/transcript`,
  providesTags: (result, error, id) => [{ type: 'Audio', id }],
}),

deleteAudio: builder.mutation({
  query: (documentId) => ({
    url: `/audio/${documentId}`,
    method: 'DELETE',
  }),
  invalidatesTags: ['Audio'],
}),
  }),
});

export const {
  useLoginUserMutation,
  useRegisterUserMutation,
  useLogoutUserMutation,
  useGetMeQuery,
  useRefreshMeMutation,
  useGetAcceptInviteQuery,
  usePostSetPasswordMutation,
  usePostForgotPasswordMutation,
  usePostResetPasswordMutation,
  useVerifyOtpMutation,
  useUpdateOtpPreferenceMutation,
  useGetMyUsageQuery,
  useGetDashboardStatsQuery,
  useGetBranchDetailQuery,
  useGetBranchesQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useDeleteBranchMutation,
  useGetTenantsQuery,
  useCreateTenantMutation,
  useUpdateTenantMutation,
  useDeleteTenantMutation,
  useGetTenantUsersQuery,
  useUpdateUserMutation,
  useHardDeleteUserMutation,
  useInviteUserMutation,
  useGetAuditLogsQuery,
  useGetUsageStatsQuery,
  useGetBranchDocumentsQuery,
  useUploadBranchDocumentMutation,
  useDeleteBranchDocumentMutation,
  usePostChatMutation,
  usePostChatStreamMutation,
  useGetConversationQuery,
  useDeleteConversationMutation,
  useGetChatHistoryQuery,
  useUploadDocumentMutation,
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
  useUploadAudioMutation,
  useGetAudioQuery,
  useGetAudioStatusQuery,
  useDeleteAudioMutation,
} = apiSlice;
