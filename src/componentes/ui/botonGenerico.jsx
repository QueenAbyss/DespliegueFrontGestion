import React from 'react';
import { Button, CircularProgress, Box } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * Componente: BotonGenerico
 *
 * Resumen:
 * Botón reutilizable basado en MUI que soporta estado de carga,
 * íconos al inicio y al final, variantes y estilos personalizables.
 * Ideal para acciones que requieren feedback de carga.
 *
 * Props principales:
 * - children: contenido interno del botón (texto o elementos React).
 * - loading: muestra un spinner cuando es true y deshabilita el botón.
 * - loadingText: texto que se muestra junto al spinner.
 * - startIcon, endIcon: íconos antes o después del contenido.
 * - variant: estilo del botón ('contained', 'outlined', 'text').
 * - color: color según la paleta de MUI.
 * - sx: objeto de estilos adicionales para el sistema sx de MUI.
 */
const BotonGenerico = ({
  children,
  loading = false,
  loadingText = 'Cargando...',
  startIcon,
  endIcon,
  variant = 'contained',
  color = 'primary',
  sx = {},
  ...props
}) => (
  <Button
    variant={variant}                // Tipo de botón
    color={color}                    // Color del tema
    disabled={loading}               // Deshabilitado en estado de carga
    startIcon={!loading && startIcon} // Ícono inicial si no está cargando
    endIcon={!loading && endIcon}     // Ícono final si no está cargando
    sx={{
      borderRadius: 4,               // Bordes redondeados
      py: 1,                         // Padding vertical
      px: 3,                         // Padding horizontal
      textTransform: 'none',         // Sin transformación de texto
      fontWeight: 500,               // Peso de fuente seminegrita
      boxShadow: variant === 'contained' ? 2 : 0,      // Sombra en contained
      '&:hover': {
        boxShadow: variant === 'contained' ? 4 : 0,    // Sombra al hover
      },
      ...sx                          // Estilos adicionales
    }}
    {...props}                       // Props extra pasados al botón
  >
    {loading ? (
      // Contenido cuando está en carga: spinner + texto
      <Box display="flex" alignItems="center" gap={1}>
        <CircularProgress size={20} color="inherit" />
        {loadingText}
      </Box>
    ) : (
      // Contenido normal
      children
    )}
  </Button>
);

// Validación de tipos para props
BotonGenerico.propTypes = {
  loading: PropTypes.bool,                                  // Indicador de carga
  loadingText: PropTypes.string,                            // Texto al cargar
  startIcon: PropTypes.node,                                // Ícono inicial
  endIcon: PropTypes.node,                                  // Ícono final
  variant: PropTypes.oneOf(['contained', 'outlined', 'text']),
  color: PropTypes.oneOf(['primary', 'secondary', 'error', 'warning', 'info', 'success']),
  sx: PropTypes.object,                                     // Estilos SX adicionales
  children: PropTypes.node.isRequired                        // Contenido obligatorio
};

export default BotonGenerico;