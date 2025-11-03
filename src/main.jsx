import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import App from './App';
//El tema se esta manejando desde menu.jsx
const theme = createTheme({

});

// Obtener el elemento root y crear el renderizador
const container = document.getElementById('root');
const root = createRoot(container);

// Renderizar la aplicación con la configuración de MUI
root.render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline /> {/* Normaliza estilos básicos y establece el fondo */}
      <App />
    </ThemeProvider>
  </React.StrictMode>
);