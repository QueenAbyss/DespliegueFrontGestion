import React, { useState } from 'react';
import { urlBackend } from './src/config/envs';

import {
    TextField,
    FormControl,
    FormControlLabel,
    FormLabel,
    RadioGroup,
    Radio,
    FormHelperText,
    List,
    ListItem,
    ListItemText,
    IconButton,
    Stack,
    Typography,
    Alert,
    Snackbar
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import { FormularioGenerico } from '../componentes/ui';
import { BotonGenerico } from '../componentes/ui';
import { useCamposFormulario } from '../hook/useCamposFormulario';
import { adminSupabase } from '../servicios/clienteAdminSupabase';

const FUSEKI_UPDATE_ENDPOINT = `${urlBackend}/pgc_dataset/update`;
const BASE_URI = 'http://example.org/pgc#';

/**
 * Componente para registrar avances (hitos) de un proyecto en la ontología Fuseki
 * y solo los archivos en Supabase Storage
 */
export default function FormularioAvancesProyecto({
    abierto,
    alCerrar,
    proyectoId, // URI del proyecto (ej: Proyecto_1001)
    objetivos,   // Lista de objetivos con sus URIs
    alGuardar,
}) {
    const hoy = new Date().toISOString().slice(0, 10);

    const [fields, handleFieldChange, resetFields] = useCamposFormulario({
        fecha: hoy,
        descripcion: '',
        objetivoSeleccionado: ''
    });

    const [archivos, setArchivos] = useState([]);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const [intentoEnvio, setIntentoEnvio] = useState(false);
    
    // Estados para notificaciones
    const [notificacion, setNotificacion] = useState({
        open: false,
        mensaje: '',
        tipo: 'success'
    });
    const [detallesArchivos, setDetallesArchivos] = useState([]);

    const manejarCambioArchivos = e => {
        setArchivos(prev => [...prev, ...Array.from(e.target.files)]);
    };

    const manejarEliminarArchivo = indice => {
        setArchivos(prev => prev.filter((_, i) => i !== indice));
    };

    // Función para mostrar notificaciones
    const mostrarNotificacion = (mensaje, tipo = 'success') => {
        setNotificacion({
            open: true,
            mensaje,
            tipo
        });
    };

    // Función para cerrar notificación
    const cerrarNotificacion = () => {
        setNotificacion(prev => ({ ...prev, open: false }));
    };

    // Función para generar un ID único para el nuevo avance
    const generarIdAvance = () => {
        return `Avance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    };

    // Función para generar un ID único para documentos
    const generarIdDocumento = () => {
        return `Documento_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    };

    // Función para escapar caracteres especiales en SPARQL
    const escaparParaSPARQL = (texto) => {
        if (!texto) return '';
        return texto
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/\n/g, '\\n')
            .replace(/\r/g, '\\r')
            .replace(/\t/g, '\\t');
    };

    // Función para ejecutar consulta SPARQL UPDATE en Fuseki
    const ejecutarUpdateSPARQL = async (sparqlUpdate) => {
        try {
            console.log('=== SPARQL UPDATE ===');
            console.log(sparqlUpdate);
            console.log('====================');
            
            const response = await fetch(FUSEKI_UPDATE_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/sparql-update',
                },
                body: sparqlUpdate
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Error response from Fuseki:', errorText);
                throw new Error(`Error al guardar en Fuseki: ${response.status}. ${errorText}`);
            }

            const resultText = await response.text();
            console.log('✅ SPARQL UPDATE ejecutado exitosamente:', resultText);
            return true;
        } catch (error) {
            console.error('❌ Error en ejecutarUpdateSPARQL:', error);
            throw error;
        }
    };

    // Función para subir archivo a Supabase Storage y guardar referencia en documentos_storage
    const subirArchivoSupabase = async (archivo, avanceId, indice) => {
        try {
            const nombreArchivo = `avance_${avanceId}_${Date.now()}_${archivo.name.replace(/\s+/g, '_')}`;
            console.log(`📤 Subiendo archivo ${indice + 1}: ${archivo.name} a Supabase...`);
            
            // 1. Subir archivo a storage
            const { data, error: uploadError } = await adminSupabase.storage
                .from('documentos')
                .upload(nombreArchivo, archivo);

            if (uploadError) {
                console.error(`❌ Error subiendo archivo ${archivo.name} a Supabase:`, uploadError);
                throw new Error(`Error al subir archivo ${archivo.name}: ${uploadError.message}`);
            }

            // 2. Obtener URL pública del archivo
            const { data: urlData } = adminSupabase.storage
                .from('documentos')
                .getPublicUrl(nombreArchivo);

            // 3. Guardar referencia en la tabla documentos_storage
            const { data: documentoInsertado, error: dbError } = await adminSupabase
                .from('documentos_storage')
                .insert({
                    nombre_archivo: archivo.name,
                    url_archivo: urlData.publicUrl,
                    tipo_archivo: archivo.type || 'application/octet-stream',
                    tamaño: archivo.size,
                    avance_ontologia_id: avanceId // Guardamos el ID de la ontología como referencia
                })
                .select()
                .single();

            if (dbError) {
                console.error(`❌ Error guardando referencia del archivo ${archivo.name} en Supabase:`, dbError);
                throw new Error(`Error al guardar referencia del archivo: ${dbError.message}`);
            }

            console.log(`✅ Archivo ${archivo.name} subido y registrado exitosamente en Supabase`);
            
            return {
                documento_id: documentoInsertado.id,
                url_archivo: urlData.publicUrl,
                nombre_archivo: archivo.name,
                tipo_archivo: archivo.type || 'application/octet-stream',
                tamaño: archivo.size,
                exito: true
            };
        } catch (error) {
            console.error(`❌ Error en subirArchivoSupabase para ${archivo.name}:`, error);
            return {
                nombre_archivo: archivo.name,
                exito: false,
                error: error.message
            };
        }
    };

    // Función para extraer ID limpio de URI (para ontología)
    const extraerIdLimpioDeURI = (uri) => {
        if (!uri) return null;
        
        // Para URIs como "http://example.org/pgc#Proyecto_1001" extraer "Proyecto_1001"
        if (uri.includes('#')) {
            return uri.split('#')[1];
        }
        // Si ya es un ID limpio como "Proyecto_1001", devolverlo tal cual
        return uri;
    };

    const manejarEnvio = async e => {
        e.preventDefault();
        setIntentoEnvio(true);
        setError('');
        setDetallesArchivos([]);

        const { fecha, descripcion, objetivoSeleccionado } = fields;

        // Validaciones
        if (!fecha) {
            setError('La fecha es obligatoria.');
            return;
        }
        if (!descripcion.trim()) {
            setError('La descripción es obligatoria.');
            return;
        }
        if (!objetivoSeleccionado) {
            setError('Debes seleccionar un objetivo.');
            return;
        }

        setCargando(true);

        try {
            console.log('🚀 Iniciando registro de avance...');
            console.log('Proyecto URI:', proyectoId);
            console.log('Objetivo seleccionado:', objetivoSeleccionado);

            // Generar ID único para el nuevo avance en ontología
            const avanceId = generarIdAvance();
            
            console.log('✅ ID de avance generado para ontología:', avanceId);

            // Obtener información del objetivo seleccionado
            const objetivoSeleccionadoObj = objetivos.find(obj => {
                return obj.id === objetivoSeleccionado || 
                       obj.uri === objetivoSeleccionado ||
                       (obj.id && obj.id.includes(objetivoSeleccionado)) ||
                       (obj.uri && objetivoSeleccionado.includes(obj.uri));
            });
            
            if (!objetivoSeleccionadoObj) {
                console.error('❌ Objetivo no encontrado:', objetivoSeleccionado);
                throw new Error('Objetivo seleccionado no encontrado');
            }

            console.log('✅ Objetivo encontrado:', objetivoSeleccionadoObj);

            // Extraer IDs limpios para ontología
            const proyectoIdLimpio = extraerIdLimpioDeURI(proyectoId);
            const objetivoIdLimpio = extraerIdLimpioDeURI(objetivoSeleccionadoObj.uri || objetivoSeleccionadoObj.id);

            console.log('🔤 IDs para ontología - Proyecto:', proyectoIdLimpio, 'Objetivo:', objetivoIdLimpio);

            if (!proyectoIdLimpio) {
                throw new Error('No se pudo determinar el ID del proyecto para la ontología');
            }

            // Escapar descripción para SPARQL
            const descripcionEscapada = escaparParaSPARQL(descripcion);

            // 1. PRIMERO: Guardar el avance en la ontología Fuseki
            console.log('🧠 Guardando avance en ontología...');

            const sparqlUpdate = `
PREFIX : <${BASE_URI}>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

INSERT DATA {
    :${avanceId} a :Avance ;
        rdfs:label "Avance del proyecto ${proyectoIdLimpio}"@es ;
        :descripcionAvance "${descripcionEscapada}" ;
        :fechaAvance "${fecha}"^^xsd:date ;
        :fechaCreacionAvance "${new Date().toISOString()}"^^xsd:dateTime ;
        :estadoAvance "Completado" ;
        :porcentajeCompletado "50.0"^^xsd:decimal ;
        :estaRelacionadoConProyecto :${proyectoIdLimpio} ;
        :contribuyeAObjetivo :${objetivoIdLimpio} .
}
            `.trim();

            console.log('📤 Enviando SPARQL UPDATE para avance...');
            await ejecutarUpdateSPARQL(sparqlUpdate);
            console.log('✅ Avance insertado exitosamente en ontología');

            // 2. LUEGO: Subir archivos a Supabase Storage si los hay
            const resultadosArchivos = [];
            if (archivos.length > 0) {
                console.log(`📎 Subiendo ${archivos.length} archivos a Supabase Storage...`);
                
                for (let i = 0; i < archivos.length; i++) {
                    const archivo = archivos[i];
                    try {
                        const resultadoArchivo = await subirArchivoSupabase(archivo, avanceId, i);
                        resultadosArchivos.push(resultadoArchivo);

                        // Si el archivo se subió exitosamente, también lo registramos en la ontología
                        if (resultadoArchivo.exito) {
                            const documentoId = generarIdDocumento();
                            const nombreEscapado = escaparParaSPARQL(archivo.name);
                            const tipoArchivo = archivo.type || 'application/octet-stream';
                            
                            const documentoUpdate = `
PREFIX : <${BASE_URI}>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

INSERT DATA {
    :${documentoId} a :DocumentoEvidencia ;
        rdfs:label "${nombreEscapado}"@es ;
        :nombreArchivo "${nombreEscapado}" ;
        :tipoArchivo "${tipoArchivo}" ;
        :urlArchivo "${resultadoArchivo.url_archivo}" ;
        :fechaSubida "${new Date().toISOString()}"^^xsd:dateTime ;
        :tamañoArchivo "${archivo.size}"^^xsd:integer ;
        :idSupabase "${resultadoArchivo.documento_id}"^^xsd:integer .
    
    :${avanceId} :tieneEvidencia :${documentoId} .
}
                            `.trim();

                            console.log(`📤 Registrando documento ${i + 1} en ontología...`);
                            await ejecutarUpdateSPARQL(documentoUpdate);
                            console.log(`✅ Documento ${i + 1} registrado en ontología`);
                        }
                    } catch (errorArchivo) {
                        console.error(`❌ Error procesando archivo ${archivo.name}:`, errorArchivo);
                        resultadosArchivos.push({
                            nombre_archivo: archivo.name,
                            exito: false,
                            error: errorArchivo.message
                        });
                    }
                }

                // Mostrar resumen de archivos subidos
                const archivosExitosos = resultadosArchivos.filter(a => a.exito).length;
                const archivosFallidos = resultadosArchivos.filter(a => !a.exito).length;
                
                console.log(`📊 Resumen archivos: ${archivosExitosos} exitosos, ${archivosFallidos} fallidos`);
                
                if (archivosFallidos > 0) {
                    mostrarNotificacion(
                        `Avance guardado pero ${archivosFallidos} archivo(s) no se pudieron subir`,
                        'warning'
                    );
                } else if (archivosExitosos > 0) {
                    mostrarNotificacion(
                        `Avance guardado con ${archivosExitosos} archivo(s) subidos exitosamente`,
                        'success'
                    );
                }

                setDetallesArchivos(resultadosArchivos);
            } else {
                // No hay archivos, solo notificación de éxito del avance
                mostrarNotificacion('✅ Avance registrado exitosamente en la ontología', 'success');
            }

            // Reseteamos formulario
            resetFields({ fecha: hoy, descripcion: '', objetivoSeleccionado: '' });
            setArchivos([]);
            setIntentoEnvio(false);

            console.log('✅✅✅ Proceso completado exitosamente');

            if (alGuardar) {
                alGuardar();
            }
            // Cerramos después de un breve delay para que se vea la notificación
            setTimeout(() => alCerrar(), 2000);

        } catch (err) {
            console.error('❌ Error registrando avance:', err);
            
            mostrarNotificacion(
                err.message || 'Error al registrar el avance. Verifica que la ontología esté disponible.',
                'error'
            );
            
            setError(err.message || 'Error al registrar el avance. Verifica que la ontología esté disponible.');
        } finally {
            setCargando(false);
        }
    };

    const manejarCerrar = () => {
        setIntentoEnvio(false);
        resetFields({ fecha: hoy, descripcion: '', objetivoSeleccionado: '' });
        setArchivos([]);
        setError('');
        setDetallesArchivos([]);
        alCerrar();
    };

    return (
        <>
            <FormularioGenerico
                open={abierto}
                title="Registrar Hito / Avance"
                error={error}
                loading={cargando}
                onClose={manejarCerrar}
                onSubmit={manejarEnvio}
            >
                <Stack spacing={2}>
                    {/* Campo de fecha */}
                    <TextField
                        name="fecha"
                        label="Fecha"
                        type="date"
                        value={fields.fecha}
                        onChange={handleFieldChange}
                        InputLabelProps={{ shrink: true }}
                        required
                        error={intentoEnvio && !fields.fecha}
                        helperText={intentoEnvio && !fields.fecha ? 'La fecha es obligatoria' : ''}
                    />

                    {/* Campo de descripción */}
                    <TextField
                        name="descripcion"
                        label="Descripción"
                        multiline
                        rows={4}
                        value={fields.descripcion}
                        onChange={handleFieldChange}
                        required
                        error={intentoEnvio && !fields.descripcion.trim()}
                        helperText={intentoEnvio && !fields.descripcion.trim() ? 'La descripción es obligatoria' : ''}
                        placeholder="Describe el avance o hito alcanzado en el proyecto..."
                    />

                    {/* Selección de objetivo */}
                    <FormControl component="fieldset" required error={intentoEnvio && !fields.objetivoSeleccionado}>
                        <FormLabel component="legend">Seleccione un objetivo *</FormLabel>
                        {objetivos && objetivos.length > 0 ? (
                            <RadioGroup
                                name="objetivoSeleccionado"
                                value={fields.objetivoSeleccionado}
                                onChange={e => handleFieldChange({ target: { name: 'objetivoSeleccionado', value: e.target.value } })}
                            >
                                {objetivos.map(obj => (
                                    <FormControlLabel
                                        key={obj.id || obj.uri}
                                        value={obj.uri || obj.id}
                                        control={<Radio />}
                                        label={
                                            <div>
                                                <Typography variant="body1">{obj.descripcion}</Typography>
                                                <Typography variant="caption" color="textSecondary">
                                                    {obj.cronograma}
                                                </Typography>
                                            </div>
                                        }
                                    />
                                ))}
                            </RadioGroup>
                        ) : (
                            <Typography variant="body2" color="error">
                                No hay objetivos disponibles para este proyecto. Primero debe agregar objetivos al proyecto.
                            </Typography>
                        )}
                        {intentoEnvio && !fields.objetivoSeleccionado && (
                            <FormHelperText error>Debes seleccionar un objetivo</FormHelperText>
                        )}
                    </FormControl>

                    {/* Botón para subir evidencias */}
                    <BotonGenerico
                        variant="outlined"
                        startIcon={<AddCircleIcon />}
                        onClick={() => document.getElementById('input-archivos').click()}
                        sx={{ width: 'fit-content' }}
                        type="button"
                    >
                        Subir evidencias
                        <input
                            id="input-archivos"
                            type="file"
                            hidden
                            multiple
                            onChange={manejarCambioArchivos}
                        />
                    </BotonGenerico>

                    {/* Lista de archivos seleccionados */}
                    {archivos.length > 0 && (
                        <>
                            <Typography variant="subtitle2">Archivos a subir:</Typography>
                            <List dense>
                                {archivos.map((file, idx) => (
                                    <ListItem
                                        key={idx}
                                        secondaryAction={
                                            <IconButton 
                                                edge="end" 
                                                onClick={() => manejarEliminarArchivo(idx)}
                                                size="small"
                                            >
                                                <DeleteIcon />
                                            </IconButton>
                                        }
                                    >
                                        <ListItemText 
                                            primary={file.name} 
                                            secondary={`${(file.size / 1024).toFixed(2)} KB`}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </>
                    )}

                    {/* Información adicional */}
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
                        💡 La información del avance se guardará en la ontología Fuseki, y los archivos se almacenarán en Supabase Storage.
                    </Typography>
                </Stack>
            </FormularioGenerico>

            {/* Notificaciones Snackbar */}
            <Snackbar 
                open={notificacion.open} 
                autoHideDuration={6000} 
                onClose={cerrarNotificacion}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert 
                    onClose={cerrarNotificacion} 
                    severity={notificacion.tipo}
                    variant="filled"
                >
                    {notificacion.mensaje}
                </Alert>
            </Snackbar>
        </>
    );
}