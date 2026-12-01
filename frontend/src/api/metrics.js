import { apiRequest } from "./client"

export function getMetrics(month, signal) {
  const params = new URLSearchParams({ month })

  return apiRequest(`/metrics?${params.toString()}`, {
    signal,
  })
}