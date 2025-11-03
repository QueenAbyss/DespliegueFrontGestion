import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import Cargando from './cargando';

/**
 * Componente: RutasPublicas
 *
 * Resumen:
 * Gestiona el acceso a rutas públicas basadas en el estado de sesión de Supabase.
 * - Mientras se valida la sesión muestra un indicador de carga.
 * - Si el usuario ya está autenticado, redirige al menú principal.
 * - Si no está autenticado, renderiza las rutas hijas (login, registro, etc.).
 */
export default function RutasPublicas() {
    // Estado para almacenar la sesión (undefined = aún cargando)
    const [sesion, setSesion] = React.useState(undefined);

    React.useEffect(() => {
        // 1) Obtener la sesión inicial de Supabase
        publicSupabase.auth.getSession().then(({ data }) => {
            setSesion(data.session);
        });

        // 2) Escuchar cambios en la autenticación
        const { data: { subscription } } = publicSupabase.auth.onAuthStateChange(
            (_evento, nuevaSesion) => {
                setSesion(nuevaSesion);
            }
        );

        // Limpiar la suscripción al desmontarse el componente
        return () => subscription.unsubscribe();
    }, []);

    // Mientras aún no se sabe si hay sesión
    if (sesion === undefined) {
        return <Cargando />;   // Muestra indicador de carga completo
    }

    // Si ya hay sesión activa, redirige al menú principal
    if (sesion) {
        return <Navigate to="/menu" replace />;
    }

    // Si NO hay sesión, renderiza las rutas hijas (login, registro, etc.)
    return <Outlet />;
}