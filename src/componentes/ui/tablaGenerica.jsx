import React from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Typography,
    Box
} from '@mui/material';
import BotonGenerico from './botonGenerico';

/**
 * Componente: TablaGenerica
 *
 * Resumen:
 * Componente reutilizable que renderiza una tabla con estados de carga,
 * manejo de errores y acciones por fila. Permite personalizar columnas,
 * datos, mensajes y callbacks para interacción.
 *
 * Props:
 * - columns: array de objetos { field, headerName, render? } que definen las columnas.
 * - data: array de objetos con los valores a mostrar en cada fila.
 * - loading: booleano que indica si se muestra indicador de carga.
 * - error: cadena con mensaje de error para mostrar si existe.
 * - actions: array de acciones [{ label, icon, color, handler }] para botones en cada fila.
 * - onRowClick: función callback al hacer clic en una fila.
 * - noDataMessage: mensaje a mostrar cuando no hay datos (por defecto 'No se encontraron registros').
 */
const TablaGenerica = ({
    columns,
    data,
    loading,
    error,
    actions,
    onRowClick,
    noDataMessage = 'No se encontraron registros'
}) => (
    // Contenedor de la tabla con estilo de Paper y bordes redondeados
    <TableContainer
        component={Paper}
        elevation={3}
        sx={{ borderRadius: 2, overflow: 'auto', mt: 2 }}
    >
        <Table sx={{ minWidth: 650 }}>
            {/* Cabecera de la tabla */}
            <TableHead>
                <TableRow sx={{ backgroundColor: 'primary.main' }}>
                    {columns.map(col => (
                        <TableCell
                            key={col.field}
                            sx={{ color: 'common.white', fontWeight: 700, py: 1.5 }}
                        >
                            {col.headerName}
                        </TableCell>
                    ))}
                    {/* Columna de acciones si se proveen */}
                    {actions && (
                        <TableCell
                            align="center"
                            sx={{ color: 'common.white', fontWeight: 700, py: 1.5 }}
                        >
                            Acciones
                        </TableCell>
                    )}
                </TableRow>
            </TableHead>

            {/* Cuerpo de la tabla */}
            <TableBody>
                {/* Fila de carga */}
                {loading && (
                    <TableRow>
                        <TableCell
                            colSpan={columns.length + (actions ? 1 : 0)}
                            align="center"
                            sx={{ py: 4 }}
                        >
                            <CircularProgress />
                        </TableCell>
                    </TableRow>
                )}

                {/* Fila de error */}
                {error && (
                    <TableRow>
                        <TableCell
                            colSpan={columns.length + (actions ? 1 : 0)}
                            align="center"
                            sx={{ color: 'error.main', py: 2 }}
                        >
                            <Typography variant="body2">{error}</Typography>
                        </TableCell>
                    </TableRow>
                )}

                {/* Fila cuando no hay datos */}
                {!loading && !error && data.length === 0 && (
                    <TableRow>
                        <TableCell
                            colSpan={columns.length + (actions ? 1 : 0)}
                            align="center"
                            sx={{ py: 3 }}
                        >
                            <Typography variant="body2">{noDataMessage}</Typography>
                        </TableCell>
                    </TableRow>
                )}

                {/* Filas de datos */}
                {!loading && !error && data.map((row, idx) => (
                    <TableRow
                        key={row.id || idx}
                        hover={!!onRowClick}
                        onClick={() => onRowClick && onRowClick(row)}
                        sx={{
                            cursor: onRowClick ? 'pointer' : 'default',
                            backgroundColor: idx % 2 === 0 ? 'background.paper' : 'background.default'
                        }}
                    >
                        {columns.map(col => (
                            <TableCell key={col.field} sx={{ py: 1.25 }}>
                                {/* Renderiza con función custom o muestra valor por defecto */}
                                {col.render ? col.render(row[col.field], row) : row[col.field]}
                            </TableCell>
                        ))}

                        {/* Celda de acciones con botones genéricos */}
                        {actions && (
                            <TableCell align="center" sx={{ py: 1.25 }}>
                                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                                    {actions.map((action, i) => (
                                        <BotonGenerico
                                            key={i}
                                            variant="outlined"
                                            color={action.color}
                                            startIcon={action.icon}
                                            onClick={e => {
                                                e.stopPropagation(); // Previene trigger de onRowClick
                                                action.handler(row.id, row);
                                            }}
                                            sx={{ minWidth: 100 }}
                                        >
                                            {action.label}
                                        </BotonGenerico>
                                    ))}
                                </Box>
                            </TableCell>
                        )}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </TableContainer>
);

export default TablaGenerica;
