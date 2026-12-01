import { apiRequest } from "./client"

export function getTransactions(month, signal) {
  const params = new URLSearchParams({ month })

  return apiRequest(`/transactions?${params.toString()}`, {
    signal,
  })
}

export function createTransaction(transaction) {
  return apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(transaction),
  })
}

export function deleteTransaction(id) {
  return apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  })
}

export function settleTransaction(id) {
  return apiRequest(`/transactions/${id}/settle`, {
    method: "PATCH",
  })
}

export function parseTransaction(texto) {
  return apiRequest("/transactions/parse", {
    method: "POST",
    body: JSON.stringify({ texto }),
  })
}