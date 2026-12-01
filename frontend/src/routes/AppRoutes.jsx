import { Routes, Route, Navigate } from "react-router-dom"

import Login from "../pages/Login"
import Registro from "../pages/Registro"
import Dashboard from "../pages/Dashboard"
import Movimientos from "../pages/Movimientos"
import Categorias from "../pages/Categorias"
import Analisis from "../pages/Analisis"

import RutaProtegida from "../components/RutaProtegida"
import RutaPublica from "../components/RutaPublica"
import Layout from "../components/Layout"

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route element={<RutaPublica />}>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
      </Route>
      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/movimientos" element={<Movimientos />} />
          <Route path="/categorias" element={<Categorias />} />
          <Route path="/analisis" element={<Analisis />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}