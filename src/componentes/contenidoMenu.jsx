import React from 'react';
import { Box, Typography } from '@mui/material';

//Contenido del menu con mensaje de bienvenida
const ContenidoMenu = () => (
  <Box
    sx={{
      p: 3,               // Padding alrededor del contenido
    }}
  >
    {/* Título principal de bienvenida */}
    <Typography
      variant="h4"       // Tamaño de fuente grande para encabezado
      component="h1"     // Marcar semánticamente como encabezado de página
    >
      Bienvenido al sistema para gestión de proyectos
    </Typography>
  </Box>
);

export default ContenidoMenu;