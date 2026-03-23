import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "./cookieOptions";

const apiRoot = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

// Support either:
// - NEXT_PUBLIC_API_URL=https://host (recommended)
// - NEXT_PUBLIC_API_URL=https://host/api/v1 (legacy)
const baseUrl = apiRoot.endsWith("/api/v1") ? apiRoot : `${apiRoot}/api/v1`;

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
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result?.error?.status === 401) {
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
              Cookies.remove("access_token");
              Cookies.remove("refresh_token");
              if (typeof window !== "undefined") {
                window.location.href = "/login";
              }
              throw new Error("Refresh failed");
            }
          } catch (error) {
            Cookies.remove("access_token");
            Cookies.remove("refresh_token");
            if (typeof window !== "undefined") {
              window.location.href = "/login";
            }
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
      Cookies.remove("access_token");
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,

  tagTypes: ["Auth", "Items", "Users"],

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
    
    getChatHistory: builder.query({
     query: () => '/chat/history',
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
  usePostChatMutation,
  usePostChatStreamMutation,
  useGetConversationQuery,
  useGetChatHistoryQuery,
  useUploadDocumentMutation,
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
} = apiSlice;