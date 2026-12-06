"use client";

/**
 * GetSmart API — Auth Hooks
 * TanStack Query hooks untuk semua operasi autentikasi.
 *
 * saveTokens / clearTokens adalah server actions yang bisa dipanggil dari client.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { queryKeys } from "@/libs/api";
import { gsPublicGet, gsPublicPost, gsPost, gsGet, gsPut } from "@/libs/api/gsAction";
import { saveTokens, clearTokens } from "@/libs/api/getsmart";
import { suppressAnalyticsVisit } from "@/libs/analytics";
import { decodeGsJWT, getDashboardPath } from "@/libs/gs-jwt";
import type {
  GsAuthResponse,
  GsLoginInput,
  GsRegisterInput,
  GsForgotPasswordInput,
  GsResetPasswordInput,
  GsResendActivationInput,
  GsActivationVerifyInput,
  GsRefreshTokenInput,
  GsForgotPasswordVerifyResponse,
  GsGoogleGetAuthUrlInput,
  GsGoogleGetAuthUrlResponse,
  GsGoogleCallbackInput,
  GsGoogleCallbackResponse,
  GsGoogleCompleteProfileInput,
  GsGoogleLoginInput,
  GsUser,
  GsMessageResponse,
  GsUpdateProfileInput,
} from "@/types/gs-auth";

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────

export function useGsCurrentUser(options?: { enabled?: boolean }) {
  return useQuery<GsUser, Error>({
    queryKey: queryKeys.gsAuth.me(),
    queryFn: async () => {
      const resp = await gsGet<{ user?: GsUser }>("/auth/me");
      return (resp as any).user ?? (resp as unknown as GsUser);
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 menit
    ...options,
  });
}

// ─── PUT /api/auth/me ──────────────────────────────────────────────────────────

export function useGsUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation<GsUser, Error, GsUpdateProfileInput>({
    mutationFn: async (input) => {
      const resp = await gsPut<{ user?: GsUser }>("/auth/me", input);
      return (resp as any).user ?? (resp as unknown as GsUser);
    },
    onSuccess: (data) => {
      // Update cache TanStack Query untuk user profile
      queryClient.setQueryData(queryKeys.gsAuth.me(), data);
    },
  });
}

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

export function useGsLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation<GsAuthResponse, Error, GsLoginInput>({
    mutationFn: (input) => gsPublicPost<GsAuthResponse>("/auth/login", input),
    onSuccess: async (data) => {
      // Simpan token ke httpOnly cookie via server action
      await saveTokens(data.tokens);

      // Backend sudah mengirim PLATFORM_VISIT saat login
      if (typeof window !== "undefined") {
        suppressAnalyticsVisit(window.sessionStorage);
      }

      // Simpan user ke cache TanStack Query
      queryClient.setQueryData(queryKeys.gsAuth.me(), data.user);

      // Decode JWT untuk menentukan dashboard berdasar role
      const payload = decodeGsJWT(data.tokens.accessToken);
      const path = getDashboardPath(payload?.role ?? data.user.role);

      router.push(path);
      router.refresh();
    },
  });
}

// ─── POST /api/auth/login/google ──────────────────────────────────────────────

export function useGsGoogleLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation<GsAuthResponse, Error, GsGoogleLoginInput>({
    mutationFn: (input) =>
      gsPublicPost<GsAuthResponse>("/auth/login/google", input),
    onSuccess: async (data) => {
      // Simpan token ke httpOnly cookie via server action
      await saveTokens(data.tokens);

      // Backend sudah mengirim PLATFORM_VISIT saat login
      if (typeof window !== "undefined") {
        suppressAnalyticsVisit(window.sessionStorage);
      }

      // Simpan user ke cache TanStack Query
      queryClient.setQueryData(queryKeys.gsAuth.me(), data.user);

      // Decode JWT untuk menentukan dashboard berdasar role
      const payload = decodeGsJWT(data.tokens.accessToken);
      const path = getDashboardPath(payload?.role ?? data.user.role);

      router.push(path);
      router.refresh();
    },
  });
}

// ─── POST /api/auth/register ──────────────────────────────────────────────────

export function useGsRegister() {
  return useMutation<GsAuthResponse, Error, GsRegisterInput>({
    mutationFn: (input) =>
      gsPublicPost<GsAuthResponse>("/auth/register", input),
  });
}

// ─── POST /api/auth/logout ────────────────────────────────────────────────────

export function useGsLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        await gsPost<void>("/auth/logout");
      } finally {
        // Selalu bersihkan token lokal meskipun request gagal
        await clearTokens();
      }
    },
    onSuccess: () => {
      queryClient.clear();
      router.push("/login");
      router.refresh();
    },
    onError: async () => {
      queryClient.clear();
      router.push("/login");
      router.refresh();
    },
  });
}

// ─── POST /api/auth/forgot-password ──────────────────────────────────────────

export function useGsForgotPassword() {
  return useMutation<GsMessageResponse, Error, GsForgotPasswordInput>({
    mutationFn: (input) =>
      gsPublicPost<GsMessageResponse>("/auth/forgot-password", input),
  });
}

// ─── POST /api/auth/reset-password ───────────────────────────────────────────

export function useGsResetPassword() {
  return useMutation<GsMessageResponse, Error, GsResetPasswordInput>({
    mutationFn: (input) =>
      gsPublicPost<GsMessageResponse>("/auth/reset-password", input),
  });
}

// ─── POST /api/auth/activation/resend ────────────────────────────────────────

export function useGsResendActivation() {
  return useMutation<GsMessageResponse, Error, GsResendActivationInput>({
    mutationFn: (input) =>
      gsPublicPost<GsMessageResponse>("/auth/activation/resend", input),
  });
}

// ─── GET /api/auth/activation/verify?token=... ──────────────────────────────

export function useGsActivationVerify(input: GsActivationVerifyInput) {
  return useQuery<GsAuthResponse, Error>({
    queryKey: queryKeys.gsAuth.activationVerify(input.token),
    queryFn: () =>
      gsPublicGet<GsAuthResponse>(
        `/auth/activation/verify?token=${encodeURIComponent(input.token)}`,
      ),
    enabled: !!input.token,
    retry: false,
  });
}

// ─── GET /api/auth/forgot-password/verify?token=... ─────────────────────────

export function useGsForgotPasswordVerify(input: GsActivationVerifyInput) {
  return useQuery<GsForgotPasswordVerifyResponse, Error>({
    queryKey: queryKeys.gsAuth.forgotPasswordVerify(input.token),
    queryFn: () =>
      gsPublicGet<GsForgotPasswordVerifyResponse>(
        `/auth/forgot-password/verify?token=${encodeURIComponent(input.token)}`,
      ),
    enabled: !!input.token,
    retry: false,
  });
}

// ─── POST /api/auth/refresh ──────────────────────────────────────────────────

export function useGsRefreshToken() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation<GsAuthResponse, Error, GsRefreshTokenInput>({
    mutationFn: (input) => gsPublicPost<GsAuthResponse>("/auth/refresh", input),
    onSuccess: async (data) => {
      // Save tokens to httpOnly cookie via server action
      if (data?.tokens) {
        await saveTokens(data.tokens);
      }

      // Try to fetch current user and update cache so UI (sidebar) shows user
      try {
        const resp = await gsGet<{ user?: GsUser }>("/auth/me");
        const me = (resp as any).user ?? (resp as unknown as GsUser);
        queryClient.setQueryData(queryKeys.gsAuth.me(), me);
      } catch (err) {
        // If fetching user fails, clear tokens to avoid inconsistent state
        console.error(
          "useGsRefreshToken: failed to fetch /auth/me after refresh",
          err,
        );
        await clearTokens();
      }

      // Trigger a client refresh so server components re-run with updated cookies
      try {
        router.refresh();
      } catch (err) {
        /* ignore */
      }
    },
  });
}

// ─── GET /api/auth/google/url ────────────────────────────────────────────────

export function useGsGoogleAuthUrl(input: GsGoogleGetAuthUrlInput) {
  return useQuery<GsGoogleGetAuthUrlResponse, Error>({
    queryKey: queryKeys.gsAuth.googleAuthUrl(input.redirectUri),
    queryFn: () =>
      gsPublicGet<GsGoogleGetAuthUrlResponse>(
        `/auth/google/url?redirectUri=${encodeURIComponent(input.redirectUri)}`,
      ),
    enabled: !!input.redirectUri,
    retry: false,
  });
}

// ─── POST /api/auth/google/callback ──────────────────────────────────────────

export function useGsGoogleCallback() {
  return useMutation<GsGoogleCallbackResponse, Error, GsGoogleCallbackInput>({
    mutationFn: (input) =>
      gsPublicPost<GsGoogleCallbackResponse>("/auth/google/callback", input),
  });
}

// ─── POST /api/auth/google/complete-profile ──────────────────────────────────

export function useGsGoogleCompleteProfile() {
  return useMutation<GsAuthResponse, Error, GsGoogleCompleteProfileInput>({
    mutationFn: (input) =>
      gsPublicPost<GsAuthResponse>("/auth/google/complete-profile", input),
  });
}
