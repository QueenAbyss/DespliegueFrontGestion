
import React, { useState } from 'react';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import { adminSupabase } from '../servicios/clienteAdminSupabase';
import { useNavigate } from 'react-router-dom';
import { traducirError } from '../utilidades/erroresAutentificacion';
import { BotonGenerico } from '../componentes/ui';
import {
    Box,
    TextField,
    Typography,
    Alert,
    CssBaseline,
    Paper,
    useTheme,
    styled,
    Avatar,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';

// Contenedor estilizado del formulario usando MUI styled
const ContenedorFormulario = styled(Paper)(({ theme }) => ({
    width: '100%',
    maxWidth: 450,
    padding: theme.spacing(5),            // Espaciado interno
    borderRadius: theme.shape.borderRadius * 2,
    boxShadow: theme.shadows[8],           // Sombra profunda
    display: 'flex',
    flexDirection: 'column',               // Disposición vertical
    gap: theme.spacing(3),                 // Espacio entre elementos
    backgroundColor: theme.palette.background.paper, // Contraste sobre fondo
}));

/**
 * Resumen:
 * Formulario de autenticación que verifica el estado del usuario en la tabla de
 * usuarios (activo/inactivo) y luego autentica con Supabase. Muestra errores traducidos
 * y un indicador de carga durante el proceso.
 */
const IniciarSesion = () => {
    const tema = useTheme();                   // Tema MUI
    const [correo, setCorreo] = useState('');  // Estado email
    const [contrasena, setContrasena] = useState(''); // Estado password
    const [cargando, setCargando] = useState(false);  // Loading
    const [error, setError] = useState(null);         // Error message
    const navegar = useNavigate();                   // Navegación

    const manejarInicioSesion = async (e) => {
        e.preventDefault(); setCargando(true); setError(null);
        // Verificar perfil activo
        const { data: perfil, error: errorPerfil } = await adminSupabase
            .from('usuario')
            .select('estado')
            .eq('email', correo)
            .single();
        if (errorPerfil) {
            setError('Error al verificar tu cuenta.');
            setCargando(false); return;
        }
        if (!perfil || perfil.estado !== 'activo') {
            setError('Tu cuenta está inactiva. Contacta al administrador.');
            setCargando(false);
            return;
        }
        // Autenticación Supabase
        const { error: errorAuth } = await publicSupabase.auth.signInWithPassword({
            email: correo,
            password: contrasena
        });
        if (errorAuth) { setError(traducirError(errorAuth)); setCargando(false); return; }
        // Redirigir
        navegar('/menu', { replace: true });
    };

    return (
        <Box sx={{ position: 'relative', minHeight: '100vh' }}>
            <CssBaseline />
            {/* Fondo con imagen */}
            <Box sx={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url('/fondo.jpg')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(4px)',
                zIndex: 1
            }} />

            {/* Contenedor del formulario y avatar superpuesto */}
            <Box component="form" onSubmit={manejarInicioSesion} sx={{
                position: 'relative',
                zIndex: 2,
                display: 'grid',
                placeItems: 'center',
                minHeight: '100vh',
                p: 2
            }}>
                <Box sx={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: 450
                }}>
                    {/* Avatar superpuesto a mitad */}
                    <Avatar sx={{
                        position: 'absolute',
                        top: 0,
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        bgcolor: tema.palette.secondary.main,
                        width: 64,
                        height: 64
                    }}>
                        <PersonIcon fontSize="large" />
                    </Avatar>

                    {/* Formulario con espacio para avatar */}
                    <ContenedorFormulario sx={{ pt: 6 }}>
                        <Typography variant="h4" align="center" fontWeight={600}>Iniciar Sesión</Typography>
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField label="Correo electrónico"
                            type="email"
                            value={correo}
                            onChange={(e) => setCorreo(e.target.value)}
                            required
                            fullWidth
                            disabled={cargando} />
                        <TextField label="Contraseña"
                            type="password"
                            value={contrasena}
                            onChange={(e) => setContrasena(e.target.value)}
                            required
                            fullWidth
                            disabled={cargando} />
                        <BotonGenerico type="submit"
                            fullWidth
                            loading={cargando}
                            loadingText="Ingresando..."
                            sx={{ mt: 1, py: 1.5, fontWeight: 500, borderRadius: 3 }}>Entrar</BotonGenerico>
                    </ContenedorFormulario>
                </Box>
            </Box>
        </Box>
    );
};

export default IniciarSesion;
