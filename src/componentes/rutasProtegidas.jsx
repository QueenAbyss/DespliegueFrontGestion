import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import Cargando from './cargando';

/**
 * Componente: RutasProtegidas
 *
 * Resumen:
 * Controla el acceso a rutas protegidas comprobando la sesión de usuario en Supabase.
 * Mientras se valida la sesión muestra un indicador de carga. Si no hay sesión,
 * redirige al login; si existe sesión, renderiza las rutas hijas.
 */
export default function RutasProtegidas() {
    // Estado para almacenar la sesión (undefined = aún cargando)
    const [sesion, setSesion] = React.useState(undefined);

    React.useEffect(() => {
        // Obtener la sesión inicial de Supabase
        publicSupabase.auth.getSession().then(({ data }) => {
            setSesion(data.session);
        });

        // Escuchar cambios en el estado de autenticación
        const { data: { subscription } } = publicSupabase.auth.onAuthStateChange(
            (_evento, nuevaSesion) => {
                setSesion(nuevaSesion);
            }
        );

        // Limpiar la suscripción al desmontarse el componente
        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // Mientras no sabemos si existe sesión, mostramos el componente de carga
    if (sesion === undefined) {
        return <Cargando />;
    }

    // Si no hay sesión, redirige al login (ruta '/')
    if (!sesion) {
        return <Navigate to="/" replace />;
    }

    // Si hay sesión válida, renderiza las rutas hijas definidas en el router
    return <Outlet />;
}