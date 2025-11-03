import React, { useState, useEffect } from 'react';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import { useNavigate, Link, Outlet, useLocation } from 'react-router-dom';
import {
    Box,
    AppBar,
    Toolbar,
    Typography,
    Button,
    useMediaQuery,
    ThemeProvider,
    CssBaseline,
    Fab,
} from '@mui/material';
import tema from '../tema'
import {
    Logout,
    Dashboard as DashboardIcon,
    Search as BuscarIcon,
    PlaylistAdd as AgregarIcon,
    People as UsuariosIcon,
} from '@mui/icons-material';
/**
 * Resumen:
 * Renderiza la barra de navegación principal adaptativa dependiendo
 * del tamaño de pantalla y el rol del usuario. Incluye:
 * - Icono y título fijos.
 * - Navegación en escritorio.
 * - Botones flotantes en móvil.
 * - Logout.
 * - Espacio para rutas hijas con Outlet.
 */
export default function MenuPrincipal() {
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const esCelular = useMediaQuery('(max-width:1024px)');

    // Estado para almacenar el rol del usuario
    const [rolUsuario, establecerRolUsuario] = useState(null);

    useEffect(() => {
        // Obtener el usuario actual y su rol desde Supabase
        const obtenerRol = async () => {
            const { data: { user } } = await publicSupabase.auth.getUser();
            if (user) {
                const { data, error } = await publicSupabase
                    .from('usuario')
                    .select('rol')
                    .eq('id', user.id)
                    .single();
                if (!error && data) {
                    establecerRolUsuario(data.rol);
                }
            }
        };
        obtenerRol();
    }, []);

    /**
     * Función para cerrar la sesión y redirigir al login
     */
    const cerrarSesion = async () => {
        await publicSupabase.auth.signOut();
        navegar('/');
    };

    // Definición de elementos del menú con roles permitidos
    const elementosMenu = [
        {
            texto: 'Gestión de Usuarios',
            icono: <UsuariosIcon />,
            ruta: '/menu/usuarios',
            roles: ['coordinador'],
        },
        {
            texto: 'Buscar Proyectos',
            icono: <BuscarIcon />,
            ruta: '/menu/proyectos',
            roles: ['coordinador', 'docente', 'estudiante'],
        },
        {
            texto: 'Agregar Proyecto',
            icono: <AgregarIcon />,
            ruta: '/menu/agregar_proyecto',
            roles: ['docente'],
        },
    ];

    // Filtrar elementos según el rol del usuario actual
    const elementosVisibles = elementosMenu.filter(item =>
        item.roles.includes(rolUsuario)
    );

    return (
        <ThemeProvider theme={tema}>
            <CssBaseline />

            {/* Barra de navegación fija */}
            <AppBar position="fixed" color="primary">
                <Toolbar sx={{ justifyContent: 'space-between' }}>

                    {/* Sección izquierda: icono y título */}
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <DashboardIcon sx={{ mr: 1 }} />
                        <Typography variant="h6">Panel</Typography>
                    </Box>

                    {/* Navegación central para pantallas grandes */}
                    {!esCelular && (
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            {elementosVisibles.map(item => (
                                <Button
                                    key={item.texto}
                                    component={Link}
                                    to={item.ruta}
                                    startIcon={item.icono}
                                    color={
                                        ubicacion.pathname === item.ruta ? 'secondary' : 'inherit'
                                    }
                                    sx={{ textTransform: 'none' }}
                                >
                                    {item.texto}
                                </Button>
                            ))}
                        </Box>
                    )}

                    {/* Botón de logout para pantallas grandes */}
                    {!esCelular && (
                        <Button
                            color="inherit"
                            startIcon={<Logout />}
                            onClick={cerrarSesion}
                            sx={{ textTransform: 'none' }}
                        >
                            Cerrar Sesión
                        </Button>
                    )}
                </Toolbar>
            </AppBar>

            {/* Separador para desplazar el contenido debajo del AppBar */}
            <Toolbar />

            {/* Contenedor principal para rutas hijas */}
            <Box
                component="main"
                sx={{
                    p: 3,
                    mt: 2,
                    backgroundColor: 'background.default',
                    minHeight: 'calc(100vh - 64px)',
                }}
            >
                <Outlet />
            </Box>

            {/* Botones flotantes para pantallas móviles */}
            {esCelular && (
                <Box
                    sx={{
                        position: 'fixed',
                        bottom: 16,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        gap: 2,
                        zIndex: tema.zIndex.appBar + 1,
                    }}
                >
                    {elementosVisibles.map(item => (
                        <Fab
                            key={item.texto}
                            component={Link}
                            to={item.ruta}
                            size="medium"
                            color={
                                ubicacion.pathname === item.ruta ? 'secondary' : 'primary'
                            }
                            aria-label={item.texto}
                        >
                            {item.icono}
                        </Fab>
                    ))}
                    <Fab
                        onClick={cerrarSesion}
                        size="medium"
                        color="error"
                        aria-label="Cerrar Sesión"
                    >
                        <Logout />
                    </Fab>
                </Box>
            )}
        </ThemeProvider>
    );
}
