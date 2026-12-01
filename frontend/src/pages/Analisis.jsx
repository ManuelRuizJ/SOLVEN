import { useState, useEffect } from "react"
import {TrendingUp,TrendingDown,PiggyBank,Percent,Wallet,ArrowLeftRight,Sparkles,Target, RefreshCw} from "lucide-react"
import {ResponsiveContainer,BarChart,Bar,CartesianGrid,XAxis,YAxis,PieChart,Pie,Cell,Tooltip,Legend} from "recharts"

import { getMetrics } from "../api/metrics"
import { getInsights } from "../api/insights"

const colors = [
  "#65cbe5",
  "#6ee7b7",
  "#fda4af",
  "#facc75",
  "#a78bfa",
  "#60a5fa",
  "#fb923c",
  "#94a3b8",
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

export default function Analisis() {
  const [month, setMonth] = useState(getCurrentMonth)

  const [metrics, setMetrics] = useState(null)
  const [insights, setInsights] = useState(null)

  const [loadingMetrics, setLoadingMetrics] = useState(true)
  const [loadingInsights, setLoadingInsights] = useState(true)

  const [metricsError, setMetricsError] = useState("")
  const [insightsError, setInsightsError] = useState("")

  useEffect(() => {
    const controller = new AbortController()

    async function loadMetrics() {
      setLoadingMetrics(true)
      setMetricsError("")
      setMetrics(null)

      try {
        const data = await getMetrics(month, controller.signal)

        if (!controller.signal.aborted) {
          setMetrics(data)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setMetricsError(error.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMetrics(false)
        }
      }
    }

    async function loadInsights() {
      setLoadingInsights(true)
      setInsightsError("")
      setInsights(null)

      try {
        const data = await getInsights(month, controller.signal)

        if (!controller.signal.aborted) {
          setInsights(data)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setInsightsError(error.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingInsights(false)
        }
      }
    }

    loadMetrics()
    loadInsights()

    return () => controller.abort()

  }, [month])

  async function refreshInsights() {
  if (loadingInsights) return

  setLoadingInsights(true)
  setInsightsError("")

  try {
    const data = await getInsights(month, undefined, true)
    setInsights(data)
  } catch (error) {
    setInsightsError(error.message)
  } finally {
    setLoadingInsights(false)
  }
}
  
  const savingsRate =
    metrics && metrics.ingresos > 0
      ? (metrics.balance / metrics.ingresos) * 100
      : null

  const summary = [
    {
      title: "Ingresos",
      icon: TrendingUp,
      color: "#6ee7b7",
      value: metrics?.ingresos,
    },
    {
      title: "Gastos",
      icon: TrendingDown,
      color: "#fda4af",
      value: metrics?.gastos,
    },
    {
      title: "Balance",
      icon: PiggyBank,
      color: "#65cbe5",
      value: metrics?.balance,
    },
  ]

  const indicators = [
    {
      title: "Tasa de ahorro",
      icon: Percent,
      value: savingsRate == null
        ? "—"
        : `${savingsRate.toFixed(1)}%`,
    },
    {
      title: "Me deben",
      icon: Wallet,
      value: formatCurrency(metrics?.deudas?.me_deben),
      color: "#6ee7b7",
    },
    {
      title: "Debo",
      icon: ArrowLeftRight,
      value: formatCurrency(metrics?.deudas?.debo),
      color: "#fda4af",
    },
  ]

  const comparisonData = metrics
    ? [
        {
          name: "Ingresos",
          total: metrics.ingresos,
          color: "#6ee7b7",
        },
        {
          name: "Gastos",
          total: metrics.gastos,
          color: "#fda4af",
        },
      ]
    : []

  const categoryData = metrics?.gastos_por_categoria ?? []

  const tooltipStyle = {
    backgroundColor: "#102330",
    border: "1px solid #294653",
    borderRadius: "12px",
    color: "#eaf3fa",
  }

  return (
    <section className="finance-page">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">

        <div>

          <span className="section-label">
            Inteligencia financiera
          </span>

          <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">
            Análisis financiero
          </h1>

          <p className="mt-3 text-sm text-[#91a8b9]">
            Comprende el comportamiento de tus finanzas.
          </p>

        </div>

        <input
          type="month"
          value={month}
          disabled={loadingInsights}
          onChange={(event) => {
            if (event.target.value) {
              setMonth(event.target.value)
            }
          }}
          className="dashboard-month-input"
          aria-label="Seleccionar mes"
        />

      </div>

      {metricsError && (
        <div
          role="alert"
          className="finance-card mb-6 text-sm text-red-300"
        >
          No se pudieron cargar las métricas: {metricsError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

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

              <h2
                className="mt-3 text-3xl font-semibold"
                style={{ color: item.color }}
              >
                {loadingMetrics
                  ? "Cargando..."
                  : formatCurrency(item.value)}
              </h2>

              <p className="mt-3 text-xs text-[#91a8b9]">
                Mes seleccionado
              </p>

            </article>
          )
        })}

      </div>

      <article className="finance-card mb-6">

        <h2 className="text-xl font-semibold">
          Ingresos y gastos
        </h2>

        <p className="mt-2 text-sm text-[#91a8b9]">
          Comparación financiera del mes seleccionado.
        </p>

        <div className="analysis-chart mt-7">

          {metrics ? (

            <ResponsiveContainer width="100%" height="100%">

              <BarChart data={comparisonData}>

                <CartesianGrid
                  stroke="#294653"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="name"
                  stroke="#91a8b9"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  stroke="#91a8b9"
                  tickLine={false}
                  axisLine={false}
                  width={65}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: "#eaf3fa" }}
                  formatter={(value) => [
                    formatCurrency(value),
                    "Importe",
                  ]}
                  cursor={{ fill: "rgba(101,203,229,0.04)" }}
                />

                <Bar
                  dataKey="total"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={100}
                >
                  {comparisonData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  ))}
                </Bar>

              </BarChart>

            </ResponsiveContainer>

          ) : (

            <div className="analysis-chart-empty">

              <div className="analysis-grid-lines" />

              <div className="analysis-empty-message">

                <TrendingUp
                  size={28}
                  className="text-[#65cbe5] mx-auto mb-3"
                />

                <h3 className="text-sm font-medium">
                  {loadingMetrics
                    ? "Cargando métricas..."
                    : "Datos no disponibles"}
                </h3>

              </div>

            </div>

          )}

        </div>

      </article>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        <article className="finance-card">

          <h2 className="text-xl font-semibold">
            Distribución de gastos
          </h2>

          <p className="mt-2 text-sm text-[#91a8b9]">
            Gastos por categoría.
          </p>

          <div className="analysis-donut-container">

            {categoryData.length > 0 ? (

              <ResponsiveContainer width="100%" height="100%">

                <PieChart>

                  <Pie
                    data={categoryData}
                    dataKey="total"
                    nameKey="categoria"
                    innerRadius="50%"
                    outerRadius="75%"
                    paddingAngle={3}
                    stroke="none"
                  >

                    {categoryData.map((item, index) => (
                      <Cell
                        key={item.categoria}
                        fill={colors[index % colors.length]}
                      />
                    ))}

                  </Pie>

                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: "#eaf3fa" }}
                    formatter={(value) => formatCurrency(value)}
                  />

                  <Legend
                    wrapperStyle={{ fontSize: "12px" }}
                  />

                </PieChart>

              </ResponsiveContainer>

            ) : (

              <div className="analysis-empty-donut">

                <div className="text-center">

                  <p className="text-sm font-medium">
                    {loadingMetrics
                      ? "Cargando..."
                      : metrics
                        ? "Sin gastos"
                        : "Sin datos"}
                  </p>

                  <p className="mt-1 text-xs text-[#91a8b9]">
                    {metrics
                      ? "En este mes"
                      : "Por el momento"}
                  </p>

                </div>

              </div>

            )}

          </div>

        </article>

        <article className="finance-card">

          <h2 className="text-xl font-semibold">
            Indicadores financieros
          </h2>

          <p className="mt-2 text-sm text-[#91a8b9]">
            Tasa de ahorro y deudas pendientes.
          </p>

          <div className="mt-6">

            {indicators.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className="analysis-indicator"
                >

                  <div
                    className="finance-icon shrink-0"
                    style={{ color: item.color }}
                  >
                    <Icon size={19} />
                  </div>

                  <span className="flex-1 text-sm text-[#91a8b9]">
                    {item.title}
                  </span>

                  <span
                    className="text-lg font-semibold"
                    style={{ color: item.color }}
                  >
                    {loadingMetrics ? "—" : item.value}
                  </span>

                </div>
              )
            })}

          </div>

          <p className="mt-4 text-xs text-[#91a8b9]">
            Las deudas pendientes incluyen todos los periodos.
          </p>

        </article>

      </div>

      <article className="finance-card mt-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <div className="finance-icon shrink-0">
            <Sparkles size={24} />
          </div>

          <div>

            <h2 className="text-xl font-semibold">
              Recomendaciones financieras
            </h2>

            <p className="mt-1 text-sm text-[#91a8b9]">
              Consejos personalizados para mejorar tus finanzas.
            </p>

          </div>

        </div>

        <button
          type="button"
          className="finance-secondary-button"
          onClick={refreshInsights}
          disabled={loadingInsights || loadingMetrics}
        >
          <RefreshCw
            size={16}
            className={loadingInsights ? "animate-spin" : ""}
          />

          {loadingInsights ? "Actualizando..." : "Actualizar"}

        </button>

      </div>

        {loadingInsights ? (

          <p className="mt-6 text-sm text-[#91a8b9]">
            Cargando recomendaciones...
          </p>

        ) : insightsError ? (

          <p role="alert" className="mt-6 text-sm text-red-300">
            No se pudieron cargar las recomendaciones: {insightsError}
          </p>

        ) : insights ? (

          <>

            <div className="mt-6 text-sm leading-relaxed whitespace-pre-wrap">
              {insights.contenido}
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-4">

              <div className="finance-icon shrink-0">
                <Target size={22} />
              </div>

              <div className="flex-1">

                <p className="text-xs text-[#91a8b9]">
                  Meta de ahorro recomendada
                </p>

                <p className="mt-2 text-xl font-semibold text-[#6ee7b7]">
                  {formatCurrency(insights.meta_ahorro)}
                </p>

              </div>

            </div>

            {insights.generado_en && (
              <p className="mt-5 text-xs text-[#91a8b9]">
                Generado el{" "}
                {new Date(insights.generado_en).toLocaleDateString("es-MX")}
              </p>
            )}

          </>

        ) : (

          <p className="mt-6 text-sm text-[#91a8b9]">
            No hay recomendaciones disponibles.
          </p>

        )}

      </article>

    </section>
  )
}