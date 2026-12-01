import { useState, useEffect } from "react"
import {ArrowDownLeft,ArrowUpRight,ArrowLeftRight,Wallet,Plus,Search,ListFilter,X} from "lucide-react"

import { getCategories } from "../api/categories"
const summary = [
  {
    title: "Ingresos",
    icon: ArrowDownLeft,
    color: "#6ee7b7",
  },
  {
    title: "Gastos",
    icon: ArrowUpRight,
    color: "#fda4af",
  },
  {
    title: "Balance mensual",
    icon: Wallet,
    color: "#65cbe5",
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

  const availableCategories = categories.filter(
    (category) => category.tipo === form.tipo
  )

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
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setForm(initialForm())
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
            >
              <X size={20} />
            </button>

          </div>

          <form onSubmit={(event) => event.preventDefault()}>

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
                    disabled={loadingCategories || Boolean(categoriesError)}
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

                  {!loadingCategories &&
                    !categoriesError &&
                    availableCategories.length === 0 && (
                      <p className="mt-2 text-xs text-[#91a8b9]">
                        No hay categorías disponibles de este tipo.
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

            <div className="flex flex-wrap justify-end gap-3 mt-7 pt-5 border-t border-white/10">

              <button
                type="button"
                className="finance-secondary-button"
                onClick={closeForm}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="finance-primary-button"
                title="Pendiente de integración con transacciones"
                disabled
              >
                Guardar movimiento
              </button>

            </div>

            <p className="mt-4 text-xs text-[#91a8b9] text-right">
              Guardado pendiente de integración con el backend.
            </p>

          </form>

        </article>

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
                —
              </h2>

              <p className="mt-3 text-xs text-[#91a8b9]">
                Este mes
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
            disabled
          />

        </div>

        <button
          type="button"
          className="finance-secondary-button"
          disabled
        >
          <ListFilter size={18} />
          Filtros
        </button>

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
              </tr>

            </thead>

            <tbody>

              <tr>

                <td colSpan={5}>

                  <div className="flex flex-col items-center justify-center text-center py-14 px-6">

                    <div className="finance-empty-icon">
                      <ArrowLeftRight size={30} />
                    </div>

                    <h3 className="mt-5 text-xl font-semibold">
                      Tu actividad financiera
                    </h3>

                    <p className="mt-3 max-w-md text-sm text-[#91a8b9] leading-relaxed">
                      Aquí podrás consultar tus ingresos,
                      gastos y deudas.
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

            </tbody>

          </table>

        </div>

      </div>

    </section>
  )
}