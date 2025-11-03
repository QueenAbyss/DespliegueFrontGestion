import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import Cargando from './cargando';

/**
 * Componente: RutasRol
 *
 * Resumen:
 * Controla el acceso a rutas según el rol del usuario almacenado en Supabase.
 * Pasos:
 * 1) Valida la sesión del usuario.
 * 2) Obtiene el rol del usuario desde la tabla 'usuario'.
 * 3) Muestra carga mientras se resuelven sesión y rol.
 * 4) Redirige al login si no hay sesión.
 * 5) Redirige al menú si el rol no está permitido.
 * 6) Monta las rutas hijas si el rol es válido.
 *
 * Props:
 * - allowedRoles: array de roles permitidos para acceder a estas rutas.
 */
export default function RutasRol({ allowedRoles = [] }) {
    // session: undefined mientras cargamos, null si no hay sesión, objeto si hay sesión
    const [session, setSession] = useState(undefined);
    // rolUsuario: undefined mientras cargamos, null si no existe o error, string con rol si se obtiene
    const [rolUsuario, setRolUsuario] = useState(undefined);

    // 1) Vigilar el estado de la sesión
    useEffect(() => {
        // Obtener la sesión inicial de Supabase
        publicSupabase.auth.getSession()
            .then(({ data }) => setSession(data.session));

        // Suscribirse a cambios en autenticación
        const { data: { subscription } } = publicSupabase.auth.onAuthStateChange(
            (_event, nuevaSession) => setSession(nuevaSession)
        );

        // Limpiar suscripción al desmontar
        return () => subscription.unsubscribe();
    }, []);

    // 2) Cuando tengamos sesión, obtenemos el rol
    useEffect(() => {
        // Si aún no sabemos la sesión, no hacemos nada
        if (session === undefined) return;
        // Si no hay sesión, marcamos rol como null
        if (!session) {
            setRolUsuario(null);
            return;
        }

        // Con sesión válida, extraer rol desde Supabase
        (async () => {
            const user = session.user;
            const { data, error } = await publicSupabase
                .from('usuario')    // tabla de usuarios
                .select('rol')      // columna rol
                .eq('id', user.id)  // filtrar por ID de usuario
                .single();          // esperar un solo registro

            if (!error && data) {
                setRolUsuario(data.rol);
            } else {
                setRolUsuario(null);
            }
        })();
    }, [session]);

    // 3) Estado de carga: mientras no tengamos sesión o rol
    if (session === undefined || rolUsuario === undefined) {
        return <Cargando />;
    }

    // 4) Sin sesión → redirigir a login
    if (!session) {
        return <Navigate to="/" replace />;
    }

    // 5) Con sesión pero rol no permitido → redirigir al menú
    if (!allowedRoles.includes(rolUsuario)) {
        return <Navigate to="/menu" replace />;
    }

    // 6) Rol válido → montar las rutas hijas
    return <Outlet />;
}