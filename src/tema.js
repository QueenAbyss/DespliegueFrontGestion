import { createTheme } from '@mui/material/styles';

// Configuración de tema de MUI para toda la aplicación.
const tema = createTheme({
    // Personalización de componentes MUI
    components: {
        MuiButton: {
            defaultProps: {
                disableElevation: true, // Desactiva sombra/elevación por defecto
            },
            styleOverrides: {
                root: {
                    fontWeight: 600, // Hace los botones más visibles con texto seminegrita
                }
            }
        }
    },
    // Definición de paleta de colores
    palette: {
        primary: {
            main: '#005f99',    // Azul oscuro para elementos principales
            light: '#4db6ac',   // Azul verdoso claro (armoniza con fondo)
        },
        secondary: {
            main: '#ffab00',    // Amarillo para resaltados y avatar
            light: '#ffcc80',   // Amarillo claro para hover/estados activos
        },
        background: {
            default: '#ffffff', // Blanco para contenedores y cajas
            paper: '#ffffff',   // Fondo de Paper en formularios
        }
    },
    // Tipografía global
    typography: {
        fontFamily: 'Arial, sans-serif', // Fuente legible y estándar
    },
});

export default tema;