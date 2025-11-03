import React, { useState } from 'react';
import { TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import { FormularioGenerico } from '../componentes/ui';
import { useCamposFormulario } from '../hook/useCamposFormulario';

/**
 * Componente para gestionar el estado de un proyecto,
 * utilizando el hook personalizado useCamposFormulario
 * para manejar los campos de estado y observación.
 */
export default function FormularioEstadoProyecto({
    abierto,       // Controla visibilidad del diálogo
    alCerrar,      // Función para cerrar el formulario
    proyectoId,    // ID del proyecto al que se asocia el estado
    opciones,      // Lista de opciones de estado disponibles
    alGuardar      // Callback al guardar el nuevo estado
}) {
    // Inicializamos los campos con el hook:
    // [0] fields: objeto con valores de formulario
    // [1] handleFieldChange: función para enlazar inputs
    // [2] resetFields: reinicia valores (o acepta nuevos)
    const [fields, handleFieldChange, resetFields] = useCamposFormulario({
        estado: '',         // Valor inicial de la selección de estado
        observacion: ''     // Valor inicial de la observación (opcional)
    });

    // Indicador de carga al enviar datos
    const [cargando, setCargando] = useState(false);
    // Mensaje de error para validación o fallos de servidor
    const [error, setError] = useState('');
    // Marca si ya se intentó enviar para mostrar ayuda
    const [intentoEnvio, setIntentoEnvio] = useState(false);

    /**
     * Envía el formulario: valida campos, inserta en Supabase y notifica padre
     */
    const manejarEnvio = async (e) => {
        e.preventDefault();
        setIntentoEnvio(true);
        setError('');

        const { estado, observacion } = fields;

        // Validación: estado es obligatorio
        if (!estado) {
            setError('Seleccione un estado');
            return;
        }

        setCargando(true);
        try {
            // Obtener usuario autenticado
            const { data: { user }, error: errorUsuario } = await publicSupabase.auth.getUser();
            if (errorUsuario || !user) throw new Error('No se encontró usuario autenticado.');

            // Insertar registro en estado_proyecto
            const { error: errorInsert } = await publicSupabase
                .from('estado_proyecto')
                .insert({
                    proyecto_id: proyectoId,
                    coordinador_id: user.id,
                    estado,
                    observacion: observacion.trim() || null
                });
            if (errorInsert) throw errorInsert;

            // Notificar componente padre y resetear formulario
            alGuardar();
            resetFields({ estado: '', observacion: '' });
            setIntentoEnvio(false);
            alCerrar();
        } catch (err) {
            console.error('Error al guardar estado:', err);
            setError(err.message || 'Error al guardar el estado');
        } finally {
            setCargando(false);
        }
    };

    /**
     * Al cerrar el diálogo: reinicia formulario y errores
     */
    const manejarCierre = () => {
        resetFields({ estado: '', observacion: '' });
        setError('');
        setIntentoEnvio(false);
        alCerrar();
    };

    return (
        <FormularioGenerico
            open={abierto}
            title="Nuevo Estado"
            error={error}
            loading={cargando}
            onClose={manejarCierre}
            onSubmit={manejarEnvio}
        >
            {/* Selector para elegir estado del proyecto */}
            <FormControl fullWidth sx={{ mb: 2 }} error={intentoEnvio && !fields.estado}>
                <InputLabel id="estado-label">Estado</InputLabel>
                <Select
                    labelId="estado-label"
                    name="estado"
                    value={fields.estado}
                    label="Estado"
                    onChange={handleFieldChange}
                >
                    <MenuItem value="" disabled>
                        Escoja un estado
                    </MenuItem>
                    {opciones.map(opt => (
                        <MenuItem key={opt} value={opt}>
                            {opt}
                        </MenuItem>
                    ))}
                </Select>
                {intentoEnvio && !fields.estado && (
                    <p style={{ color: '#d32f2f', margin: '4px 14px 0' }}>Seleccione un estado</p>
                )}
            </FormControl>

            {/* Campo de texto para observaciones (opcional) */}
            <TextField
                name="observacion"
                label="Observación (opcional)"
                value={fields.observacion}
                onChange={handleFieldChange}
                fullWidth
                multiline
                rows={3}
            />
        </FormularioGenerico>
    );
}
