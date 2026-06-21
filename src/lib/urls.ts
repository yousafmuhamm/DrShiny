/** Base URL for building absolute links (emails, API callbacks). */
export function baseUrl(): string {
  return (
    process.env.BOOKING_BASE_URL?.replace(/\/$/, "") || "http://localhost:3000"
  );
}
