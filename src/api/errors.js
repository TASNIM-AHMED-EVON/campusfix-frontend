/** Turns an axios error into a message that is safe to show to the user. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response) {
    return error.response.data?.message || fallback;
  }
  return 'Cannot reach the server. Please check your connection and try again.';
}
