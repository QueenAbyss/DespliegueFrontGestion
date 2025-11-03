import React from 'react';
import { Box, LinearProgress, Typography } from '@mui/material';

/**
 * Componente: Cargando
 *
 * Resumen:
 * Muestra una pantalla de carga centrada ocupando el alto
 * completo de la ventana, con una barra de progreso lineal
 * que refleja el porcentaje y un mensaje descriptivo.
 *
 * Props:
 * - message: texto a mostrar debajo de la barra (por defecto 'Cargando...').
 * - progress: porcentaje de avance para la barra (0-100).
 */
const Cargando = ({ message = 'Cargando...', progress = 0 }) => (
  <Box
    sx={{
      display: 'flex',            // Flex box para centrar contenido
      flexDirection: 'column',    // Alineación vertical
      alignItems: 'center',       // Centro horizontal
      justifyContent: 'center',   // Centro vertical
      height: '100vh',            // Ocupa toda la altura de la ventana
      gap: 2,                     // Espacio entre elementos
      width: '80%',               // Ancho proporcional
      mx: 'auto'                  // Margen horizontal automático
    }}
  >
    {/* Barra de progreso lineal determinista */}
    <Box sx={{ width: '100%' }}>
      <LinearProgress
        variant="determinate"
        value={progress}          // Progreso según prop
        sx={{
          '& .MuiLinearProgress-bar': {
            transition: 'width 0.5s ease' // Animación suave al cambiar valor
          }
        }}
      />
    </Box>

    {/* Mensaje con porcentaje */}
    <Typography variant="h6" color="textSecondary">
      {message} ({progress}%)
    </Typography>
  </Box>
);

export default Cargando;
