import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    IconButton,
    Alert,
    Stack,
    Box
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import BotonGenerico from './botonGenerico';

/**
 * Componente: FormularioGenerico
 *
 * Resumen:
 * Ventana modal basada en MUI que encapsula un formulario genérico,
 * incluyendo título, alerta de error, indicación de carga y acciones.
 * Reutilizable para distintos formularios, simplificando su implementación.
 *
 * Props:
 * - open: booleano que controla la visibilidad del diálogo.
 * - title: título que se muestra en la cabecera.
 * - error: mensaje de error a mostrar en un Alert si existe.
 * - loading: booleano para deshabilitar el submit y mostrar spinner.
 * - onClose: función para cerrar el diálogo.
 * - onSubmit: función que se ejecuta al enviar el formulario.
 * - children: campos e elementos propios del formulario.
 */
export default function FormularioGenerico({
    open,
    title,
    error,
    loading,
    onClose,
    onSubmit,
    children
}) {
    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            {/* Cabecera con título y botón de cierre */}
            <DialogTitle
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    bgcolor: 'primary.dark',
                    color: 'common.white',
                    py: 2,
                    px: 3
                }}
            >
                <Box component="span" sx={{ fontSize: '1.25rem', fontWeight: 600 }}>
                    {title}
                </Box>
                <IconButton onClick={onClose} sx={{ color: 'common.white' }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>

            {/* Contenido del formulario */}
            <DialogContent sx={{ pt: 6, pb: 4, px: 4 }}>
                <form onSubmit={onSubmit}>
                    <Stack spacing={3} sx={{ mt: 2 }}>
                        {/* Mostrar alerta de error si hay mensaje */}
                        {error && (
                            <Alert severity="error" variant="outlined">
                                {error}
                            </Alert>
                        )}

                        {/* Campos personalizados pasados como children */}
                        {children}

                        {/* Botón de envío con indicador de carga */}
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                            <BotonGenerico
                                type="submit"
                                loading={loading}
                                sx={{ minWidth: 120 }}
                            >
                                {loading ? 'Procesando...' : title}
                            </BotonGenerico>
                        </Box>
                    </Stack>
                </form>
            </DialogContent>
        </Dialog>
    );
}
