import { useState, useEffect } from "react"
import {ArrowDownLeft,ArrowUpRight,Layers,Lightbulb,Tag} from "lucide-react"
import { getCategories } from "../api/categories"

const categoryGroups = [
  {
    title: "Ingresos",
    type: "ingreso",
    description: "Organiza las diferentes fuentes de tu dinero.",
    icon: ArrowDownLeft,
    color: "#6ee7b7",
  },
  {
    title: "Gastos",
    type: "gasto",
    description: "Identifica en qué utilizas tu dinero.",
    icon: ArrowUpRight,
    color: "#fda4af",
  },
]

export default function Categorias() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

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
          setError(err.message)
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadCategories()

    return () => controller.abort()

  }, [])

  return (
    <section className="finance-page">

      <div className="mb-8">

        <span className="section-label">
          Organización
        </span>

        <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">
          Mis categorías
        </h1>

        <p className="mt-3 text-sm text-[#91a8b9]">
          Consulta y clasifica tus ingresos y gastos.
        </p>

      </div>

      {error && (
        <div
          role="alert"
          className="finance-card mb-6 text-sm text-red-300"
        >
          No se pudieron cargar las categorías: {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

        {categoryGroups.map((item) => {
          const Icon = item.icon

          const groupCategories = categories.filter(
            (category) => category.tipo === item.type
          )

          return (
            <article
              key={item.type}
              className="finance-card"
            >

              <div className="flex items-center gap-4">

                <div
                  className="finance-icon"
                  style={{ color: item.color }}
                >
                  <Icon size={24} />
                </div>

                <div className="flex-1">

                  <h2 className="text-lg font-semibold">
                    {item.title}
                  </h2>

                  <p className="mt-1 text-xs text-[#91a8b9]">
                    Categorías disponibles
                  </p>

                </div>

                <span className="text-2xl font-semibold">
                  {loading || error
                    ? "—"
                    : groupCategories.length}
                </span>

              </div>

              <div className="border-t border-white/10 mt-6" />

              <p className="mt-5 text-sm text-[#91a8b9]">
                {item.description}
              </p>

              {loading ? (

                <div className="flex items-center justify-center min-h-[180px]">

                  <p className="text-sm text-[#91a8b9]">
                    Cargando categorías...
                  </p>

                </div>

              ) : error ? (

                <div className="flex items-center justify-center min-h-[180px]">

                  <p className="text-sm text-[#91a8b9]">
                    Categorías no disponibles.
                  </p>

                </div>

              ) : groupCategories.length > 0 ? (

                <div className="space-y-3 mt-5">

                  {groupCategories.map((category) => (

                    <div
                      key={category.id}
                      className="flex items-center gap-3 p-4 rounded-xl border border-white/10 bg-white/[0.03]"
                    >

                      <Tag
                        size={18}
                        style={{ color: item.color }}
                      />

                      <span className="text-sm font-medium">
                        {category.nombre}
                      </span>

                    </div>

                  ))}

                </div>

              ) : (

                <div className="flex flex-col items-center justify-center text-center min-h-[220px] px-3 py-8">

                  <div
                    className="finance-empty-icon"
                    style={{ color: item.color }}
                  >
                    <Layers size={30} />
                  </div>

                  <h3 className="mt-5 text-lg font-semibold">
                    Sin categorías
                  </h3>

                  <p className="mt-3 text-sm text-[#91a8b9]">
                    No hay categorías disponibles de este tipo.
                  </p>

                </div>

              )}

            </article>
          )
        })}

      </div>

      <div className="finance-card flex items-start gap-4 mt-6">

        <div className="finance-icon shrink-0">
          <Lightbulb size={22} />
        </div>

        <div>

          <h2 className="text-sm font-semibold">
            Organiza mejor tus finanzas
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#91a8b9]">
            Clasificar tus movimientos te ayudará a identificar
            tus hábitos de consumo y comprender mejor
            cómo utilizas tu dinero.
          </p>

        </div>

      </div>

    </section>
  )
}