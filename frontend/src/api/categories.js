import { apiRequest } from "./client"

export function getCategories(signal) {
  return apiRequest("/categories", {
    signal,
  })
}