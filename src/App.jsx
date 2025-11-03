import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import RutasPublicas from './componentes/rutasPublicas';
import RutasProtegidas from './componentes/rutasProtegidas';

import IniciarSesion from './vistas/iniciarSesion';
import MenuPrincipal from './vistas/menu';
import ContenidoMenu from './componentes/contenidoMenu';
import TablaUsuarios from './vistas/tablaUsuarios';
import TablaProyectos from './vistas/tablaProyectos';
import DetallesProyecto from './vistas/detallesProyecto';
import FormularioCrearProyecto from './vistas/formularioCrearProyecto';
import RutasRol from './componentes/rutasRol';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas */}
        <Route element={<RutasPublicas />}>
          <Route path="/" element={<IniciarSesion />} />
        </Route>

        {/* Rutas protegidas: primero chequeo de sesión */}
        <Route element={<RutasProtegidas />}>
          <Route path="/menu" element={<MenuPrincipal />}>
            <Route index element={<ContenidoMenu />} />

            {/* Usuarios solo “coordinador” */}
            <Route element={<RutasRol allowedRoles={['coordinador']} />}>
              <Route path="usuarios" element={<TablaUsuarios />} />
            </Route>

            {/* Proyectos: coordinador, docente, estudiante */}
            <Route element={<RutasRol allowedRoles={['coordinador', 'docente', 'estudiante']} />}>
              <Route path="proyectos" element={<TablaProyectos />} />
              <Route path="proyecto/:id" element={<DetallesProyecto />} />
            </Route>

            {/* Agregar proyecto solo “docente” */}
            <Route element={<RutasRol allowedRoles={['docente']} />}>
              <Route path="agregar_proyecto" element={<FormularioCrearProyecto />} />
            </Route>

          </Route>
        </Route>

        {/* Cualquier otra → login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;