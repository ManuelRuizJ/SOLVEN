import { useState, useRef, useEffect } from "react"
import {ArrowDownLeft,ArrowUpRight,ChartNoAxesCombined,Sparkles,ArrowUp,Wallet,Info} from "lucide-react"

import useAuth from "../hooks/useAuth"
import { getMetrics } from "../api/metrics"

const suggestions = [
  {
    title: "Registrar un gasto",
    description: "Controla tus gastos diarios",
    prompt: "Gasté $80 en café",
    icon: ArrowDownLeft,
  },
  {
    title: "Registrar un ingreso",
    description: "Organiza tus ingresos",
    prompt: "Recibí $500",
    icon: ArrowUpRight,
  },
  {
    title: "Mi progreso financiero",
    description: "Consulta tu actividad del mes",
    prompt: "¿Cómo voy este mes?",
    icon: ChartNoAxesCombined,
  },
  {
    title: "Consejos financieros",
    description: "Mejora tus hábitos financieros",
    prompt: "Dame consejos financieros",
    icon: Sparkles,
  },
]

const currencyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
})
function formatCurrency(value) {
  return value == null ? "—" : currencyFormatter.format(value)
}
function getCurrentMonth() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")

  return `${year}-${month}`
}

export default function Dashboard() {
  const { user } = useAuth()

  const [message, setMessage] = useState("")
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [month, setMonth] = useState(getCurrentMonth)

  const inputRef = useRef(null)

  const firstName =
    user?.nombre?.trim().split(/\s+/)[0] || "Usuario"

  useEffect(() => {
    const controller = new AbortController()

    async function loadMetrics() {
      setLoading(true)
      setError("")
      setMetrics(null)

      try {
        const data = await getMetrics(
          month,
          controller.signal
        )

        if (!controller.signal.aborted) {
          setMetrics(data)
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message)
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadMetrics()

    return () => controller.abort()

  }, [month, user?.id])

  const summary = [
    {
      title: "Ingresos",
      value: metrics?.ingresos,
      icon: ArrowDownLeft,
      color: "#6ee7b7",
    },
    {
      title: "Gastos",
      value: metrics?.gastos,
      icon: ArrowUpRight,
      color: "#fda4af",
    },
    {
      title: "Balance",
      value: metrics?.balance,
      icon: Wallet,
      color: "#65cbe5",
    },
  ]

  function selectSuggestion(prompt) {
    setMessage(prompt)
    inputRef.current?.focus()
  }

  return (
    <section className="assistant-page">

      <div className="assistant-content">

        <div className="w-full max-w-[760px] mx-auto">

          <div className="flex flex-col items-center text-center">

            <span className="section-label">
              SOLVEN
            </span>

            <h1 className="mt-5 text-4xl sm:text-6xl font-semibold tracking-tight">
              Hola, {firstName}.
            </h1>

            <p className="mt-5 text-sm sm:text-lg text-[#91a8b9] leading-relaxed">
              ¿Cómo van tus finanzas hoy?
            </p>

          </div>

          <div className="mt-8">

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">

              <h2 className="text-sm font-semibold">
                Resumen financiero
              </h2>

              <input
                type="month"
                value={month}
                onChange={(event) => {
                  if (event.target.value) {
                    setMonth(event.target.value)
                  }
                }}
                className="dashboard-month-input"
                aria-label="Seleccionar mes"
              />

            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 text-sm text-red-300"
              >
                No se pudieron cargar las métricas: {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

              {summary.map((item) => {
                const Icon = item.icon

                return (
                  <article
                    key={item.title}
                    className="dashboard-metric-card"
                  >

                    <div className="flex items-center gap-2">

                      <Icon
                        size={19}
                        style={{ color: item.color }}
                      />

                      <span className="text-xs text-[#91a8b9]">
                        {item.title}
                      </span>

                    </div>

                    <p
                      className="mt-4 text-xl font-semibold"
                      style={{ color: item.color }}
                    >
                      {loading
                        ? "Cargando..."
                        : formatCurrency(item.value)}
                    </p>

                    <p className="mt-2 text-xs text-[#91a8b9]">
                      Mes seleccionado
                    </p>

                  </article>
                )
              })}

            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">

            {suggestions.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => selectSuggestion(item.prompt)}
                  className="assistant-suggestion text-left"
                >

                  <div className="flex items-center gap-4">

                    <div className="assistant-suggestion-icon">
                      <Icon size={22} />
                    </div>

                    <div className="flex-1 min-w-0">

                      <h2 className="text-sm font-semibold">
                        {item.title}
                      </h2>

                      <p className="mt-1 text-xs text-[#91a8b9]">
                        {item.description}
                      </p>

                    </div>

                  </div>

                </button>
              )
            })}

          </div>

        </div>

      </div>

      <div className="assistant-composer">

        <div className="w-full max-w-[760px] mx-auto">

          <div className="assistant-input-container">

            <input
              ref={inputRef}
              type="text"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Cuéntame sobre tus finanzas..."
              aria-label="Mensaje para el asistente financiero"
              className="assistant-message-input"
            />

            <button
              type="button"
              className="assistant-send-button"
              aria-label="Enviar mensaje"
              title="Asistente pendiente de integración"
              disabled
            >
              <ArrowUp size={22} />
            </button>

          </div>

          <div className="flex items-center justify-center gap-2 mt-4 text-xs text-[#91a8b9]">

            <Info size={14} className="shrink-0" />

            <p>
              Asistente financiero en desarrollo :P.
            </p>

          </div>

        </div>

      </div>

    </section>
  )
}