import { useState, useRef, useEffect } from "react"
import {ArrowDownLeft,ArrowUpRight,ChartNoAxesCombined,Sparkles,ArrowUp,Wallet, Check} from "lucide-react"

import useAuth from "../hooks/useAuth"
import { getMetrics } from "../api/metrics"
import {getInsights} from "../api/insights"
import { getCategories } from "../api/categories"

import { parseTransaction, createTransaction } from "../api/transactions"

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

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,]/g, "")
    .trim()
}

export default function Dashboard() {
  const { user } = useAuth()

  const [message, setMessage] = useState("")
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [month, setMonth] = useState(getCurrentMonth)
  const [refresh, setRefresh] = useState(0)

  const [categories, setCategories] = useState([])
  const [categoriesError, setCategoriesError] = useState("")

  const [submittedMessage, setSubmittedMessage] = useState("")
  const [interpreted, setInterpreted] = useState(null)
  const [assistantReply, setAssistantReply] = useState("")
  const [assistantError, setAssistantError] = useState("")

  const [sending, setSending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const inputRef = useRef(null)
  const responseRef = useRef(null)

  const firstName =
    user?.nombre?.trim().split(/\s+/)[0] || "Usuario"

  const busy = sending || saving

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
  }, [month, user?.id, refresh])

  useEffect(() => {
    const controller = new AbortController()

    async function loadCategories() {
      try {
        const data = await getCategories(controller.signal)

        if (!controller.signal.aborted) {
          setCategories(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setCategoriesError(err.message)
        }
      }
    }

    loadCategories()

    return () => controller.abort()
  }, [user?.id])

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

  const availableCategories = categories.filter(
    (category) => category.tipo === interpreted?.tipo
  )

  function selectSuggestion(prompt) {
    if (busy || interpreted) return

    setMessage(prompt)
    inputRef.current?.focus()
  }

  function updateInterpretation(field, value) {
    setInterpreted((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function changeMovementType(type) {
    setInterpreted((current) => ({
      ...current,
      tipo: type,
      categoria_id: "",
      contraparte: "",
      direccion_deuda: type === "deuda" ? "debo" : null,
    }))
  }

  useEffect(() => {
    if (submittedMessage) {
      responseRef.current?.scrollIntoView({
        block: "nearest",
      })
    }
  }, [submittedMessage, interpreted, assistantReply, assistantError, saved])

  async function handleSend(event) {
    event.preventDefault()

    const text = message.trim()

    if (!text || busy || interpreted) return

    setSending(true)
    setSubmittedMessage(text)
    setMessage("")
    setAssistantReply("")
    setAssistantError("")
    setInterpreted(null)
    setSaved(false)

    try {
      const normalized = normalizeText(text)

      const isProgress = [
        "como voy este mes",
        "mi progreso financiero",
        "resumen financiero",
      ].includes(normalized)

      const isAdvice = [
        "dame consejos financieros",
        "consejos financieros",
      ].includes(normalized)

      if (isProgress) {
        const data = await getMetrics(month)

        const savingsRate = data.ingresos > 0
          ? ((data.balance / data.ingresos) * 100).toFixed(1)
          : null

        setAssistantReply(
          `Este es tu resumen financiero de ${month}:\n\n` +
          `Ingresos: ${formatCurrency(data.ingresos)}\n` +
          `Gastos: ${formatCurrency(data.gastos)}\n` +
          `Balance: ${formatCurrency(data.balance)}\n` +
          (savingsRate !== null
            ? `Tasa de ahorro: ${savingsRate}%\n`
            : "") +
          `\nDeudas pendientes:\n` +
          `Te deben: ${formatCurrency(data.deudas.me_deben)}\n` +
          `Debes: ${formatCurrency(data.deudas.debo)}`
        )

        setMetrics(data)

      } else if (isAdvice) {
        const data = await getInsights(month)

        setAssistantReply(data.contenido)

      } else {
        const data = await parseTransaction(text)

        setInterpreted({
          ...data,
          monto: String(data.monto),
          categoria_id: data.categoria_id ?? "",
          contraparte: data.contraparte ?? "",
          direccion_deuda: data.direccion_deuda ?? null,
        })
      }
    } catch (err) {
      setAssistantError(err.message)
      setMessage(text)
    } finally {
      setSending(false)
    }
  }

  function cancelInterpretation() {
    if (saving) return

    setMessage(submittedMessage)
    setInterpreted(null)
    setSubmittedMessage("")
    setAssistantError("")
    setAssistantReply("")
    setSaved(false)

    inputRef.current?.focus()
  }

  async function handleConfirm(event) {
    event.preventDefault()

    if (!interpreted || busy) return

    setAssistantError("")

    if (!["ingreso", "gasto", "deuda"].includes(interpreted.tipo)) {
      setAssistantError("Selecciona un tipo de movimiento válido.")
      return
    }

    const amount = Number(interpreted.monto)

    if (!Number.isFinite(amount) || amount <= 0) {
      setAssistantError("Ingresa un monto válido.")
      return
    }

    if (!interpreted.descripcion.trim()) {
      setAssistantError("Escribe una descripción.")
      return
    }

    if (interpreted.tipo === "deuda") {
      if (!interpreted.contraparte.trim()) {
        setAssistantError("Indica la persona involucrada.")
        return
      }

      if (!["debo", "me_deben"].includes(interpreted.direccion_deuda)) {
        setAssistantError("Selecciona la dirección de la deuda.")
        return
      }
    }

    const transaction = {
      tipo: interpreted.tipo,
      monto: interpreted.monto,
      descripcion: interpreted.descripcion.trim(),
      categoria_id:
        interpreted.tipo !== "deuda" && interpreted.categoria_id
          ? Number(interpreted.categoria_id)
          : null,
      contraparte:
        interpreted.tipo === "deuda"
          ? interpreted.contraparte.trim()
          : null,
      direccion_deuda:
        interpreted.tipo === "deuda"
          ? interpreted.direccion_deuda
          : null,
      fecha: interpreted.fecha,
      texto_original: interpreted.texto_original || submittedMessage,
    }

    setSaving(true)

    try {
      const created = await createTransaction(transaction)

      setAssistantReply(
        `Registré correctamente tu movimiento de ` +
        `${formatCurrency(created.monto)}: ${created.descripcion}.`
      )

      setMonth(created.fecha.slice(0, 7))
      setRefresh((current) => current + 1)
      setInterpreted(null)
      setSaved(true)
    } catch (err) {
      setAssistantError(err.message)
    } finally {
      setSaving(false)
    }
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
                disabled={busy || Boolean(interpreted)}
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
                  disabled={busy || Boolean(interpreted)}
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

          {submittedMessage && (

            <div
              className="assistant-conversation"
              ref={responseRef}
            >

              <div className="assistant-user-message">
                {submittedMessage}
              </div>

              {sending && (

                <div
                  className="assistant-response-card"
                  role="status"
                >

                  <div className="flex items-center gap-3">

                    <Sparkles
                      size={20}
                      className="animate-pulse text-[#65cbe5]"
                    />

                    <p className="text-sm text-[#91a8b9]">
                      Analizando tu mensaje...
                    </p>

                  </div>

                </div>

              )}

              {assistantReply && (

                <div
                  className="assistant-response-card"
                  role="status"
                >

                  <div className="flex items-center gap-3 mb-4">

                    {saved
                      ? <Check size={21} className="text-emerald-300" />
                      : <Sparkles size={21} className="text-[#65cbe5]" />}

                    <h2 className="text-sm font-semibold">
                      {saved ? "Movimiento registrado" : "SOLVEN"}
                    </h2>

                  </div>

                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {assistantReply}
                  </p>

                </div>

              )}

              {interpreted && (

                <article className="assistant-response-card">

                  <div className="flex items-center gap-3">

                    <Sparkles
                      size={22}
                      className="text-[#65cbe5]"
                    />

                    <h2 className="text-sm font-semibold">
                      Movimiento interpretado
                    </h2>

                  </div>

                  <p className="mt-3 text-sm text-[#91a8b9]">
                    Revisa los datos antes de registrar el movimiento.
                  </p>

                  <form
                    className="mt-6"
                    onSubmit={handleConfirm}
                  >

                    <fieldset
                      disabled={saving}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >

                      <div>

                        <label
                          className="movement-label"
                          htmlFor="ai-type"
                        >
                          Tipo de movimiento
                        </label>

                        <select
                          id="ai-type"
                          className="movement-input"
                          value={interpreted.tipo}
                          onChange={(event) =>
                            changeMovementType(event.target.value)
                          }
                        >
                          <option value="ingreso">Ingreso</option>
                          <option value="gasto">Gasto</option>
                          <option value="deuda">Deuda</option>
                        </select>

                      </div>

                      <div>

                        <label
                          className="movement-label"
                          htmlFor="ai-amount"
                        >
                          Monto (MXN)
                        </label>

                        <input
                          id="ai-amount"
                          type="number"
                          min="0.01"
                          max="9999999999.99"
                          step="0.01"
                          className="movement-input"
                          value={interpreted.monto}
                          onChange={(event) =>
                            updateInterpretation(
                              "monto",
                              event.target.value
                            )
                          }
                          required
                        />

                      </div>

                      <div className="sm:col-span-2">

                        <label
                          className="movement-label"
                          htmlFor="ai-description"
                        >
                          Descripción
                        </label>

                        <input
                          id="ai-description"
                          className="movement-input"
                          maxLength={255}
                          value={interpreted.descripcion}
                          onChange={(event) =>
                            updateInterpretation(
                              "descripcion",
                              event.target.value
                            )
                          }
                          required
                        />

                      </div>

                      {interpreted.tipo !== "deuda" ? (

                        <div className="sm:col-span-2">

                          <label
                            className="movement-label"
                            htmlFor="ai-category"
                          >
                            Categoría
                          </label>

                          <select
                            id="ai-category"
                            className="movement-input"
                            value={interpreted.categoria_id}
                            onChange={(event) =>
                              updateInterpretation(
                                "categoria_id",
                                event.target.value
                              )
                            }
                          >

                            <option value="">
                              Sin categoría
                            </option>

                            {interpreted.categoria_id &&
                              !availableCategories.some(
                                (category) =>
                                  Number(category.id) ===
                                  Number(interpreted.categoria_id)
                              ) && (
                                <option value={interpreted.categoria_id}>
                                  Categoría sugerida (ID {interpreted.categoria_id})
                                </option>
                              )}

                            {availableCategories.map((category) => (
                              <option
                                key={category.id}
                                value={category.id}
                              >
                                {category.nombre}
                              </option>
                            ))}

                          </select>

                          {categoriesError && (
                            <p className="mt-2 text-xs text-red-300">
                              No se pudo consultar el catálogo de categorías.
                            </p>
                          )}

                        </div>

                      ) : (

                        <>

                          <div>

                            <label
                              className="movement-label"
                              htmlFor="ai-direction"
                            >
                              Dirección de la deuda
                            </label>

                            <select
                              id="ai-direction"
                              className="movement-input"
                              value={interpreted.direccion_deuda ?? ""}
                              onChange={(event) =>
                                updateInterpretation(
                                  "direccion_deuda",
                                  event.target.value
                                )
                              }
                              required
                            >
                              <option value="">Seleccionar</option>
                              <option value="debo">Debo</option>
                              <option value="me_deben">Me deben</option>
                            </select>

                          </div>

                          <div>

                            <label
                              className="movement-label"
                              htmlFor="ai-person"
                            >
                              Persona involucrada
                            </label>

                            <input
                              id="ai-person"
                              className="movement-input"
                              maxLength={100}
                              value={interpreted.contraparte}
                              onChange={(event) =>
                                updateInterpretation(
                                  "contraparte",
                                  event.target.value
                                )
                              }
                              required
                            />

                          </div>

                        </>

                      )}

                      <div className="sm:col-span-2">

                        <label
                          className="movement-label"
                          htmlFor="ai-date"
                        >
                          Fecha
                        </label>

                        <input
                          id="ai-date"
                          type="date"
                          className="movement-input"
                          value={interpreted.fecha}
                          onChange={(event) =>
                            updateInterpretation(
                              "fecha",
                              event.target.value
                            )
                          }
                          required
                        />

                      </div>

                    </fieldset>

                    {assistantError && (
                      <p
                        role="alert"
                        className="mt-4 text-sm text-red-300"
                      >
                        {assistantError}
                      </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-3 mt-6 pt-5 border-t border-white/10">

                      <button
                        type="button"
                        className="finance-secondary-button"
                        onClick={cancelInterpretation}
                        disabled={saving}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="finance-primary-button"
                        disabled={saving}
                      >
                        <Check size={18} />

                        {saving
                          ? "Registrando..."
                          : "Confirmar movimiento"}
                      </button>

                    </div>

                  </form>

                </article>

              )}

              {assistantError && !interpreted && (

                <div
                  className="assistant-response-card"
                  role="alert"
                >

                  <div className="flex items-center gap-3">

                    <Info size={20} className="text-red-300" />

                    <h2 className="text-sm font-semibold">
                      No pude procesar tu mensaje
                    </h2>

                  </div>

                  <p className="mt-3 text-sm text-red-300">
                    {assistantError}
                  </p>

                  <p className="mt-3 text-xs text-[#91a8b9]">
                    Puedes intentar nuevamente o registrar el movimiento
                    desde el módulo de Movimientos.
                  </p>

                </div>

              )}

            </div>

          )}

        </div>

      </div>

      <div className="assistant-composer">

        <div className="w-full max-w-[760px] mx-auto">

          <form
            className="assistant-input-container"
            onSubmit={handleSend}
          >

            <input
              ref={inputRef}
              type="text"
              value={message}
              maxLength={500}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Cuéntame sobre tus finanzas..."
              aria-label="Mensaje para el asistente financiero"
              className="assistant-message-input"
              disabled={busy || Boolean(interpreted)}
            />

            <button
              type="submit"
              className="assistant-send-button"
              aria-label="Enviar mensaje"
              disabled={
                !message.trim() ||
                busy ||
                Boolean(interpreted)
              }
            >
              <ArrowUp size={22} />
            </button>

          </form>

       

        </div>

      </div>

    </section>
  )
}