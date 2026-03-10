import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "./cookieOptions";

const baseQuery = fetchBaseQuery({
  baseUrl:
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1` ||
    "http://116.202.210.102:5030/api/v1",

  prepareHeaders: (headers) => {
    const token = Cookies.get("access_token");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    headers.set("Content-Type", "application/json");

    return headers;
  },
});

// Track if a refresh is in progress to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let refreshPromise = null;

// Base query with automatic token refresh
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  // If we get a 401 Unauthorized, try to refresh the token
  if (result?.error?.status === 401) {
    const refreshToken = Cookies.get("refresh_token");

    if (refreshToken) {
      // If already refreshing, wait for that to complete
      if (isRefreshing && refreshPromise) {
        try {
          await refreshPromise;
          // Retry the original query with new token
          result = await baseQuery(args, api, extraOptions);
        } catch {
          // Refresh failed, return original error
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
  usePostChatMutation,
  usePostChatStreamMutation,
  useGetConversationQuery,
  useGetChatHistoryQuery,
  useUploadDocumentMutation,
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
} = apiSlice;