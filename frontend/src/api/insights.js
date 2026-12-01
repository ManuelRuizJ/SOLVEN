import { apiRequest } from "./client"

export function getInsights(month, signal) {
  const params = new URLSearchParams({ month })

  return apiRequest(`/insights?${params.toString()}`, {
    signal,
  })
}