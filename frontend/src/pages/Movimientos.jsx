import { useState, useEffect } from "react"
import {ArrowDownLeft,ArrowUpRight,ArrowLeftRight,Wallet,Plus,Search,ListFilter,X, Trash2, Check} from "lucide-react"
import { getCategories } from "../api/categories"
import { getMetrics } from "../api/metrics"
import {getTransactions,createTransaction,deleteTransaction,settleTransaction} from "../api/transactions"


const summary = [
  {
    title: "Ingresos",
    icon: ArrowDownLeft,
    color: "#6ee7b7",
    field: "ingresos",
  },
  {
    title: "Gastos",
    icon: ArrowUpRight,
    color: "#fda4af",
    field: "gastos",
  },
  {
    title: "Balance mensual",
    icon: Wallet,
    color: "#65cbe5",
    field: "balance",
  },
]

const movementTypes = [
  {
    value: "ingreso",
    label: "Ingreso",
    icon: ArrowDownLeft,
    color: "#6ee7b7",
  },
  {
    value: "gasto",
    label: "Gasto",
    icon: ArrowUpRight,
    color: "#fda4af",
  },
  {
    value: "deuda",
    label: "Deuda",
    icon: ArrowLeftRight,
    color: "#65cbe5",
  },
]

function getToday() {
  const now = new Date()

  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function formatMoney(amount) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(amount)
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-MX")
}

function initialForm() {
  return {
    tipo: "gasto",
    monto: "",
    descripcion: "",
    categoria_id: "",
    contraparte: "",
    direccion_deuda: "debo",
    fecha: getToday(),
  }
}

export default function Movimientos() {
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(initialForm)

  const [categories, setCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [categoriesError, setCategoriesError] = useState("")

  const [month, setMonth] = useState(getToday().slice(0, 7))
  const [transactions, setTransactions] = useState([])
  const [metrics, setMetrics] = useState(null)

  const [loadingTransactions, setLoadingTransactions] = useState(true)
  const [transactionsError, setTransactionsError] = useState("")
  const [metricsError, setMetricsError] = useState("")

  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [refresh, setRefresh] = useState(0)

  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("todos")

  const [confirmation, setConfirmation] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [actionError, setActionError] = useState("")

  useEffect(() => {
    const controller = new AbortController()

    async function loadCategories() {
      try {
        const data = await getCategories(controller.signal)

        if (!controller.signal.aborted) {
          setCategories(data)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setCategoriesError(error.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCategories(false)
        }
      }
    }

    loadCategories()

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadTransactions() {
      setLoadingTransactions(true)
      setTransactionsError("")
      setMetricsError("")
      setMetrics(null)

      const results = await Promise.allSettled([
        getTransactions(month, controller.signal),
        getMetrics(month, controller.signal),
      ])

      if (controller.signal.aborted) return

      const [transactionsResult, metricsResult] = results

      if (transactionsResult.status === "fulfilled") {
        setTransactions(transactionsResult.value)
      } else {
        setTransactions([])
        setTransactionsError(transactionsResult.reason.message)
      }

      if (metricsResult.status === "fulfilled") {
        setMetrics(metricsResult.value)
      } else {
        setMetricsError(metricsResult.reason.message)
      }

      setLoadingTransactions(false)
    }

    loadTransactions()

    return () => controller.abort()
  }, [month, refresh])

  const availableCategories = categories.filter(
    (category) => category.tipo === form.tipo
  )

  function getCategoryName(id) {
    return categories.find(
      (category) => category.id === id
    )?.nombre || "Sin categoría"
  }

  const filteredTransactions = transactions.filter((movement) => {
    const matchesType =
      filter === "todos" || movement.tipo === filter

    const text = [
      movement.descripcion,
      movement.contraparte,
      getCategoryName(movement.categoria_id),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()

    const matchesSearch = text.includes(
      search.trim().toLowerCase()
    )

    return matchesType && matchesSearch
  })

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function changeType(type) {
    setForm((current) => ({
      ...current,
      tipo: type,
      categoria_id: "",
      contraparte: "",
      direccion_deuda: "debo",
    }))
  }

  function openForm() {
    setForm(initialForm())
    setFormError("")
    setSuccessMessage("")
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return

    setFormOpen(false)
    setForm(initialForm())
    setFormError("")
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (saving) return

    setFormError("")
    setSuccessMessage("")

    if (!form.descripcion.trim()) {
      setFormError("Escribe una descripción.")
      return
    }

    if (!Number.isFinite(Number(form.monto)) || Number(form.monto) <= 0) {
      setFormError("Ingresa un monto válido.")
      return
    }

    if (form.tipo === "deuda" && !form.contraparte.trim()) {
      setFormError("Indica la persona involucrada.")
      return
    }

    const transaction = {
      tipo: form.tipo,
      monto: form.monto,
      descripcion: form.descripcion.trim(),
      categoria_id:
        form.tipo !== "deuda" && form.categoria_id
          ? Number(form.categoria_id)
          : null,
      fecha: form.fecha,
      contraparte:
        form.tipo === "deuda"
          ? form.contraparte.trim()
          : null,
      direccion_deuda:
        form.tipo === "deuda"
          ? form.direccion_deuda
          : null,
      texto_original: null,
    }

    setSaving(true)

    try {
      const created = await createTransaction(transaction)

      setMonth(created.fecha.slice(0, 7))
      setRefresh((current) => current + 1)

      setSearch("")
      setFilter("todos")
      setFormOpen(false)
      setForm(initialForm())
      setSuccessMessage("Movimiento registrado correctamente.")
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  function requestConfirmation(action, movement) {
    setActionError("")
    setSuccessMessage("")
    setConfirmation({ action, movement })
  }

  function closeConfirmation() {
    if (processing) return

    setConfirmation(null)
    setActionError("")
  }

  async function handleConfirmation() {
    if (!confirmation || processing) return

    setProcessing(true)
    setActionError("")

    try {
      if (confirmation.action === "delete") {
        await deleteTransaction(confirmation.movement.id)

        setSuccessMessage("Movimiento eliminado correctamente.")
      } else {
        await settleTransaction(confirmation.movement.id)

        setSuccessMessage("Deuda saldada correctamente.")
      }

      setConfirmation(null)
      setRefresh((current) => current + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <section className="finance-page">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">

        <div>
          <span className="section-label">
            Actividad financiera
          </span>

          <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">
            Mis movimientos
          </h1>

          <p className="mt-3 text-sm text-[#91a8b9]">
            Administra tus ingresos, gastos y deudas.
          </p>
        </div>

        <button
          type="button"
          className="finance-primary-button"
          onClick={openForm}
          disabled={formOpen}
        >
          <Plus size={18} />
          Nuevo movimiento
        </button>

      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300"
        >
          {successMessage}
        </div>
      )}

      {formOpen && (

        <article className="finance-card mb-6">

          <div className="flex items-start justify-between gap-4 mb-6">

            <div>
              <h2 className="text-xl font-semibold">
                Nuevo movimiento
              </h2>

              <p className="mt-2 text-sm text-[#91a8b9]">
                Completa los datos de tu operación.
              </p>
            </div>

            <button
              type="button"
              className="header-button"
              onClick={closeForm}
              aria-label="Cerrar formulario"
              disabled={saving}
            >
              <X size={20} />
            </button>

          </div>

          <form onSubmit={handleSubmit}>

            <fieldset disabled={saving}>

              <label className="movement-label">
                Tipo de movimiento
              </label>

              <div className="grid grid-cols-3 gap-3 mt-3 mb-6">

                {movementTypes.map((item) => {
                  const Icon = item.icon
                  const selected = form.tipo === item.value

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => changeType(item.value)}
                      aria-pressed={selected}
                      className={`movement-type-button ${
                        selected ? "movement-type-active" : ""
                      }`}
                      style={{
                        color: item.color,
                        borderColor: selected
                          ? item.color
                          : undefined,
                      }}
                    >
                      <Icon size={24} />
                      <span>{item.label}</span>
                    </button>
                  )
                })}

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                <div>

                  <label
                    htmlFor="movement-amount"
                    className="movement-label"
                  >
                    Monto (MXN)
                  </label>

                  <input
                    id="movement-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max="9999999999.99"
                    value={form.monto}
                    onChange={(event) =>
                      updateField("monto", event.target.value)
                    }
                    placeholder="0.00"
                    className="movement-input"
                    required
                  />

                </div>

                <div>

                  <label
                    htmlFor="movement-date"
                    className="movement-label"
                  >
                    Fecha
                  </label>

                  <input
                    id="movement-date"
                    type="date"
                    value={form.fecha}
                    onChange={(event) =>
                      updateField("fecha", event.target.value)
                    }
                    className="movement-input"
                    required
                  />

                </div>

                <div className="sm:col-span-2">

                  <label
                    htmlFor="movement-description"
                    className="movement-label"
                  >
                    Descripción
                  </label>

                  <input
                    id="movement-description"
                    type="text"
                    maxLength={255}
                    value={form.descripcion}
                    onChange={(event) =>
                      updateField("descripcion", event.target.value)
                    }
                    placeholder="Describe el movimiento..."
                    className="movement-input"
                    required
                  />

                </div>

                {form.tipo !== "deuda" ? (

                  <div className="sm:col-span-2">

                    <label
                      htmlFor="movement-category"
                      className="movement-label"
                    >
                      Categoría
                    </label>

                    <select
                      id="movement-category"
                      value={form.categoria_id}
                      onChange={(event) =>
                        updateField("categoria_id", event.target.value)
                      }
                      className="movement-input"
                      disabled={
                        loadingCategories || Boolean(categoriesError)
                      }
                    >

                      <option value="">
                        {loadingCategories
                          ? "Cargando categorías..."
                          : "Seleccionar categoría"}
                      </option>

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
                      <p role="alert" className="mt-2 text-xs text-red-300">
                        No se pudieron cargar las categorías.
                      </p>
                    )}

                  </div>

                ) : (

                  <>

                    <div>

                      <label
                        htmlFor="movement-debt-direction"
                        className="movement-label"
                      >
                        Tipo de deuda
                      </label>

                      <select
                        id="movement-debt-direction"
                        value={form.direccion_deuda}
                        onChange={(event) =>
                          updateField(
                            "direccion_deuda",
                            event.target.value
                          )
                        }
                        className="movement-input"
                      >
                        <option value="debo">Debo</option>
                        <option value="me_deben">Me deben</option>
                      </select>

                    </div>

                    <div>

                      <label
                        htmlFor="movement-person"
                        className="movement-label"
                      >
                        Persona involucrada
                      </label>

                      <input
                        id="movement-person"
                        type="text"
                        maxLength={100}
                        value={form.contraparte}
                        onChange={(event) =>
                          updateField(
                            "contraparte",
                            event.target.value
                          )
                        }
                        placeholder="Nombre de la persona"
                        className="movement-input"
                        required
                      />

                    </div>

                  </>

                )}

              </div>

            </fieldset>

            {formError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300"
              >
                {formError}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 mt-7 pt-5 border-t border-white/10">

              <button
                type="button"
                className="finance-secondary-button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="finance-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Guardando..."
                  : "Guardar movimiento"}
              </button>

            </div>

          </form>

        </article>

      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

        <h2 className="text-lg font-semibold">
          Resumen mensual
        </h2>

        <input
          type="month"
          aria-label="Mes de consulta"
          value={month}
          onChange={(event) => {
            if (event.target.value) {
              setMonth(event.target.value)
              setSuccessMessage("")
            }
          }}
          className="dashboard-month-input"
        />

      </div>

      {metricsError && (
        <p role="alert" className="mb-4 text-sm text-red-300">
          No se pudieron cargar las métricas: {metricsError}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">

        {summary.map((item) => {
          const Icon = item.icon

          return (
            <article
              key={item.title}
              className="finance-card"
            >

              <div
                className="finance-icon"
                style={{ color: item.color }}
              >
                <Icon size={22} />
              </div>

              <p className="mt-5 text-sm text-[#91a8b9]">
                {item.title}
              </p>

              <h2 className="mt-3 text-3xl font-semibold">
                {metrics
                  ? formatMoney(metrics[item.field])
                  : "—"}
              </h2>

              <p className="mt-3 text-xs text-[#91a8b9]">
                Mes seleccionado
              </p>

            </article>
          )
        })}

      </div>

      <div className="mb-6">

        <h2 className="text-xl font-semibold">
          Historial de movimientos
        </h2>

        <p className="mt-2 text-sm text-[#91a8b9]">
          Detalle de tus operaciones financieras.
        </p>

      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">

        <div className="finance-search flex-1">

          <Search size={18} />

          <input
            type="search"
            placeholder="Buscar movimiento..."
            aria-label="Buscar movimiento"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

        </div>

        <div className="finance-search">

          <ListFilter size={18} />

          <select
            aria-label="Filtrar movimientos por tipo"
            className="bg-transparent outline-none text-sm"
            style={{ colorScheme: "dark" }}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="todos">Todos</option>
            <option value="ingreso">Ingresos</option>
            <option value="gasto">Gastos</option>
            <option value="deuda">Deudas</option>
          </select>

        </div>

      </div>

      <div className="finance-table-container">

        <div className="overflow-x-auto">

          <table className="finance-table">

            <thead>

              <tr>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th className="text-right">Importe</th>
                <th className="text-right">Acciones</th>
              </tr>

            </thead>

            <tbody>

              {loadingTransactions ? (

                <tr>
                  <td colSpan={6}>
                    <p className="py-12 text-center text-[#91a8b9]">
                      Cargando movimientos...
                    </p>
                  </td>
                </tr>

              ) : transactionsError ? (

                <tr>
                  <td colSpan={6}>
                    <div
                      role="alert"
                      className="py-12 text-center text-red-300"
                    >
                      {transactionsError}

                      <button
                        type="button"
                        className="finance-secondary-button mx-auto mt-4"
                        onClick={() =>
                          setRefresh((current) => current + 1)
                        }
                      >
                        Reintentar
                      </button>
                    </div>
                  </td>
                </tr>

              ) : transactions.length === 0 ? (

                <tr>

                  <td colSpan={6}>

                    <div className="flex flex-col items-center justify-center text-center py-14 px-6">

                      <div className="finance-empty-icon">
                        <ArrowLeftRight size={30} />
                      </div>

                      <h3 className="mt-5 text-xl font-semibold">
                        No hay movimientos este mes
                      </h3>

                      <p className="mt-3 max-w-md text-sm text-[#91a8b9] leading-relaxed">
                        Registra tus ingresos, gastos y deudas
                        para comenzar a organizar tus finanzas.
                      </p>

                      <button
                        type="button"
                        className="finance-primary-button mt-6"
                        onClick={openForm}
                        disabled={formOpen}
                      >
                        <Plus size={18} />
                        Registrar movimiento
                      </button>

                    </div>

                  </td>

                </tr>

              ) : filteredTransactions.length === 0 ? (

                <tr>
                  <td colSpan={6}>
                    <div className="py-12 text-center">

                      <p className="text-[#91a8b9]">
                        No se encontraron movimientos.
                      </p>

                      <button
                        type="button"
                        className="finance-secondary-button mx-auto mt-4"
                        onClick={() => {
                          setSearch("")
                          setFilter("todos")
                        }}
                      >
                        Limpiar filtros
                      </button>

                    </div>
                  </td>
                </tr>

              ) : (

                filteredTransactions.map((movement) => {
                  const type = movementTypes.find(
                    (item) => item.value === movement.tipo
                  )

                  return (
                    <tr key={movement.id}>

                      <td>
                        <p className="font-medium">
                          {movement.descripcion || "Sin descripción"}
                        </p>

                        {movement.contraparte && (
                          <p className="mt-1 text-xs text-[#91a8b9]">
                            {movement.contraparte}
                          </p>
                        )}
                      </td>

                      <td>
                        {getCategoryName(movement.categoria_id)}
                      </td>

                      <td>
                        <span
                          className="font-medium"
                          style={{ color: type?.color }}
                        >
                          {type?.label || movement.tipo}
                        </span>

                        {movement.tipo === "deuda" && (
                          <p
                            className={`mt-1 text-xs ${
                              movement.saldada
                                ? "text-emerald-300"
                                : "text-[#91a8b9]"
                            }`}
                          >
                            {movement.saldada
                              ? "Saldada"
                              : movement.direccion_deuda === "debo"
                                ? "Debo"
                                : "Me deben"}
                          </p>
                        )}
                      </td>

                      <td>
                        {formatDate(movement.fecha)}
                      </td>

                      <td
                        className="text-right font-semibold"
                        style={{ color: type?.color }}
                      >
                        {movement.tipo === "ingreso"
                          ? "+"
                          : movement.tipo === "gasto"
                            ? "-"
                            : ""}
                        {formatMoney(movement.monto)}
                      </td>

                      <td>

                        <div className="flex items-center justify-end gap-2">

                          {movement.tipo === "deuda" &&
                            !movement.saldada && (

                              <button
                                type="button"
                                className="movement-action-button movement-settle-button"
                                onClick={() =>
                                  requestConfirmation("settle", movement)
                                }
                                title="Saldar deuda"
                                aria-label={`Saldar ${movement.descripcion}`}
                                disabled={processing}
                              >
                                <Check size={16} />
                                <span>Saldar</span>
                              </button>

                            )}

                          <button
                            type="button"
                            className="movement-action-button movement-delete-button"
                            onClick={() =>
                              requestConfirmation("delete", movement)
                            }
                            title="Eliminar movimiento"
                            aria-label={`Eliminar ${movement.descripcion}`}
                            disabled={processing}
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>

                      </td>

                    </tr>
                  )
                })

              )}

            </tbody>

          </table>

        </div>

      </div>

      {!loadingTransactions && !transactionsError && (
        <p className="mt-4 text-xs text-[#91a8b9]">
          Mostrando {filteredTransactions.length} de{" "}
          {transactions.length} movimientos
        </p>
      )}

      {confirmation && (

        <div className="movement-modal-overlay">

          <div
            className="movement-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-description"
          >

            <div
              className={`movement-confirm-icon ${
                confirmation.action === "delete"
                  ? "movement-delete-button"
                  : "movement-settle-button"
              }`}
            >
              {confirmation.action === "delete"
                ? <Trash2 size={26} />
                : <Check size={26} />}
            </div>

            <h2
              id="confirmation-title"
              className="mt-5 text-xl font-semibold"
            >
              {confirmation.action === "delete"
                ? "¿Eliminar movimiento?"
                : "¿Saldar deuda?"}
            </h2>

            <p
              id="confirmation-description"
              className="mt-3 text-sm text-[#91a8b9] leading-relaxed"
            >
              {confirmation.action === "delete"
                ? "Esta acción eliminará el movimiento de tu historial y no se puede deshacer."
                : "La deuda se marcará como saldada y dejará de aparecer entre tus deudas pendientes."}
            </p>

            <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4">

              <p className="text-sm">
                {confirmation.movement.descripcion}
              </p>

              <p className="mt-2 text-xl font-semibold">
                {formatMoney(confirmation.movement.monto)}
              </p>

            </div>

            {actionError && (
              <p role="alert" className="mt-4 text-sm text-red-300">
                {actionError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 mt-6">

              <button
                type="button"
                className="finance-secondary-button"
                onClick={closeConfirmation}
                disabled={processing}
                autoFocus
              >
                Cancelar
              </button>

              <button
                type="button"
                className={
                  confirmation.action === "delete"
                    ? "movement-danger-button"
                    : "finance-primary-button"
                }
                onClick={handleConfirmation}
                disabled={processing}
              >
                {processing
                  ? "Procesando..."
                  : confirmation.action === "delete"
                    ? "Eliminar movimiento"
                    : "Confirmar deuda saldada"}
              </button>

            </div>

          </div>

        </div>

      )}

    </section>
  )
}