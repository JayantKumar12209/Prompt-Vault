import { ApiError } from "../api/client";

const DEFAULT_MESSAGE = "Something went wrong. Please try again.";

/**
 * Turns any thrown value into a message that is safe to show to a user.
 * ApiError messages come from the backend's error envelope (or a friendly fallback).
 */
export function getErrorMessage(error: unknown, fallback: string = DEFAULT_MESSAGE): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

export function isApiErrorWithStatus(error: unknown, status: number): boolean {
  return error instanceof ApiError && error.status === status;
}
