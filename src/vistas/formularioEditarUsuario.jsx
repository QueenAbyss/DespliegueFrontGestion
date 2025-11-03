import React, { useEffect, useRef } from 'react';
import {
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from '@mui/material';
import { FormularioGenerico } from '../componentes/ui';
import { useCamposFormulario } from '../hook/useCamposFormulario';
import { adminSupabase } from '../servicios/clienteAdminSupabase';
import { traducirError } from '../utilidades/erroresAutentificacion';

// Componente para editar datos de un usuario existente
export default function FormularioEditarUsuario({ abierto, alCerrar, alUsuarioActualizado, usuario }) {

    // Hook personalizado para manejar campos del formulario
    // inicializa con nombres, apellidos, correo, contraseña y rol
    const [formulario, manejarCambio, reiniciar] = useCamposFormulario({
        nombres: '',
        apellidos: '',
        correo: '',
        contraseña: '',
        rol: ''
    });
    // Estado de carga durante operaciones de actualización
    const [cargando, setCargando] = React.useState(false);
    // Mensaje de error para mostrar al usuario
    const [error, setError] = React.useState('');
    // Referencia para detectar cuándo cambia la prop 'abierto'
    const prevAbierto = useRef(false);

    // Efecto para reiniciar valores del formulario cuando se abre el diálogo
    useEffect(() => {
        if (abierto && !prevAbierto.current && usuario) {
            reiniciar({
                nombres: usuario.nombres || '',
                apellidos: usuario.apellidos || '',
                correo: usuario.correo || '',
                contraseña: '', // Campo vacío para no mostrar la contraseña
                rol: usuario.rol || ''
            });
        }
        prevAbierto.current = abierto;
    }, [abierto, usuario?.id, reiniciar]);

    // Función para manejar el envío del formulario y actualizar en Supabase
    const manejarEnvio = async (e) => {
        e.preventDefault();
        setCargando(true);
        setError('');
        try {
            // 1) Si el correo cambió, actualizar en Auth
            if (formulario.correo !== usuario.email) {
                const { error: err1 } = await adminSupabase.auth.admin.updateUserById(
                    usuario.id,
                    { email: formulario.correo }
                );
                if (err1) throw err1;
            }
            // 2) Si se ingresó nueva contraseña, actualizar también
            if (formulario.contraseña) {
                const { error: err2 } = await adminSupabase.auth.admin.updateUserById(
                    usuario.id,
                    { password: formulario.contraseña }
                );
                if (err2) throw err2;
            }
            // 3) Actualizar rol (y correo si cambió) en tabla 'usuario'
            const actualizacionesUsuario = { rol: formulario.rol };
            if (formulario.correo !== usuario.email) actualizacionesUsuario.email = formulario.correo;
            const { error: err3 } = await adminSupabase
                .from('usuario')
                .update(actualizacionesUsuario)
                .eq('id', usuario.id);
            if (err3) throw err3;
            // 4) Actualizar nombres y apellidos en tabla 'persona'
            const { error: err4 } = await adminSupabase
                .from('persona')
                .update({ nombres: formulario.nombres, apellidos: formulario.apellidos })
                .eq('id', usuario.persona_id);
            if (err4) throw err4;

            // Notificar al componente padre y cerrar el formulario
            alUsuarioActualizado();
            alCerrar();
        } catch (err) {
            // Mostrar mensaje traducido de error
            setError(traducirError(err));
        } finally {
            setCargando(false);
        }
    };

    // Render del formulario genérico con campos para editar usuario
    return (
        <FormularioGenerico
            key={usuario?.id}         // Forzar remount al cambiar usuario
            open={abierto}             // Controla visibilidad
            title="Editar Usuario"    // Título del diálogo
            error={error}              // Mensaje de error
            loading={cargando}         // Indicador de carga
            onClose={alCerrar}         // Cierre sin guardar
            onSubmit={manejarEnvio}    // Envío del formulario
        >
            {/* Campo de texto para nombres */}
            <TextField
                label="Nombres"
                name="nombres"
                value={formulario.nombres}
                onChange={manejarCambio}  // Actualiza formulario.nombres
                required
                fullWidth
            />
            {/* Campo de texto para apellidos */}
            <TextField
                label="Apellidos"
                name="apellidos"
                value={formulario.apellidos}
                onChange={manejarCambio}  // Actualiza formulario.apellidos
                required
                fullWidth
            />
            {/* Campo de texto para correo */}
            <TextField
                label="Correo"
                name="correo"
                type="email"
                value={formulario.correo}
                onChange={manejarCambio}  // Actualiza formulario.correo
                required
                fullWidth
            />
            {/* Campo de texto para nueva contraseña (opcional) */}
            <TextField
                label="Nueva contraseña"
                name="contraseña"
                type="password"
                value={formulario.contraseña}
                onChange={manejarCambio}  // Actualiza formulario.contraseña
                helperText="Dejar vacío para no cambiar"
                fullWidth
            />
            {/* Selector de rol del usuario */}
            <FormControl fullWidth required>
                <InputLabel id="label-rol">Rol</InputLabel>
                <Select
                    labelId="label-rol"
                    id="rol"
                    name="rol"
                    value={formulario.rol}
                    label="Rol"
                    onChange={manejarCambio}  // Actualiza formulario.rol
                >
                    {/* Genera una opción para cada rol disponible */}
                    {['estudiante', 'docente', 'coordinador'].map(r => (
                        <MenuItem key={r} value={r}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>
        </FormularioGenerico>
    );
}