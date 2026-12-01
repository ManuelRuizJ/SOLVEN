import { apiRequest } from "./client"

export function getInsights(month, signal, regenerar = false) {
  const params = new URLSearchParams({ month })

  if (regenerar) {
    params.set("regenerar", "true")
  }

  return apiRequest(`/insights?${params.toString()}`, {
    signal,
  })
}