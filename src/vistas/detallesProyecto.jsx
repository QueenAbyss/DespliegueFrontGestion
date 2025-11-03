import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    Box,
    Typography,
    Divider,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Link,
    Chip,
    Stack
} from '@mui/material';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import { BotonGenerico } from '../componentes/ui';
import FormularioEstadoProyecto from './formularioEstadoProyecto';
import FormularioAvancesProyecto from './formularioAvancesProyecto';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { exportarProyectoPDF } from '../utilidades/exportarPDF';
import DownloadIcon from '@mui/icons-material/Download';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DescriptionIcon from '@mui/icons-material/Description';
import ImageIcon from '@mui/icons-material/Image';
import VideoFileIcon from '@mui/icons-material/VideoFile';
import AudioFileIcon from '@mui/icons-material/AudioFile';
import ArchiveIcon from '@mui/icons-material/Archive';
import Cargando from '../componentes/cargando';
import { urlBackend } from './src/config/envs';

const FUSEKI_ENDPOINT =`${urlBackend}/pgc_dataset/query`;
const BASE_URI = 'http://example.org/pgc#';

const opcionesEstado = ['Formulación', 'Evaluación', 'Activo', 'Inactivo', 'Finalizado'];

const dividirArray = (valor) => {
    if (!valor || !valor.value) return [];
    return valor.value.split('|').filter(item => item.trim() !== '');
};

// Función para obtener el ícono según el tipo de archivo
const obtenerIconoArchivo = (tipoArchivo, nombreArchivo) => {
    if (!tipoArchivo) return <InsertDriveFileIcon />;
    
    if (tipoArchivo.includes('pdf')) return <PictureAsPdfIcon />;
    if (tipoArchivo.includes('image')) return <ImageIcon />;
    if (tipoArchivo.includes('video')) return <VideoFileIcon />;
    if (tipoArchivo.includes('audio')) return <AudioFileIcon />;
    if (tipoArchivo.includes('zip') || tipoArchivo.includes('compressed')) return <ArchiveIcon />;
    if (tipoArchivo.includes('word') || nombreArchivo?.endsWith('.docx') || nombreArchivo?.endsWith('.doc')) return <DescriptionIcon />;
    
    return <InsertDriveFileIcon />;
};

// Función para formatear el tamaño del archivo
const formatearTamañoArchivo = (bytes) => {
    if (!bytes || bytes === '0') return 'Tamaño desconocido';
    
    const size = parseInt(bytes);
    if (size === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(size) / Math.log(k));
    
    return parseFloat((size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Función para obtener el tipo de archivo legible
const obtenerTipoArchivoLegible = (tipoArchivo, nombreArchivo) => {
    if (!tipoArchivo) return 'Archivo';
    
    if (tipoArchivo.includes('pdf')) return 'PDF';
    if (tipoArchivo.includes('image')) return 'Imagen';
    if (tipoArchivo.includes('video')) return 'Video';
    if (tipoArchivo.includes('audio')) return 'Audio';
    if (tipoArchivo.includes('zip') || tipoArchivo.includes('compressed')) return 'Comprimido';
    if (tipoArchivo.includes('word') || nombreArchivo?.endsWith('.docx') || nombreArchivo?.endsWith('.doc')) return 'Documento Word';
    if (tipoArchivo.includes('excel') || nombreArchivo?.endsWith('.xlsx') || nombreArchivo?.endsWith('.xls')) return 'Excel';
    if (tipoArchivo.includes('text') || nombreArchivo?.endsWith('.txt')) return 'Texto';
    
    return tipoArchivo.split('/')[1] || 'Archivo';
};

// Función para procesar objetivos
const procesarObjetivos = (resultado) => {
    if (!resultado.objetivosDescripciones) return [];
    
    const uris = dividirArray(resultado.objetivosURIs);
    const descripciones = dividirArray(resultado.objetivosDescripciones);
    const fechasInicio = dividirArray(resultado.objetivosFechasInicio);
    const fechasFin = dividirArray(resultado.objetivosFechasFin);
    
    return descripciones.map((descripcion, index) => ({
        id: uris[index] || `objetivo-${index}`,
        uri: uris[index] || null,
        descripcion: descripcion,
        fechaInicio: fechasInicio[index] || '',
        fechaFin: fechasFin[index] || '',
        cronograma: `Del ${fechasInicio[index] || 'N/A'} al ${fechasFin[index] || 'N/A'}`
    }));
};

// Función para procesar avances
const procesarAvances = (resultado) => {
    if (!resultado.avancesDescripciones) return [];
    
    const uris = dividirArray(resultado.avancesURIs);
    const descripciones = dividirArray(resultado.avancesDescripciones);
    const fechas = dividirArray(resultado.avancesFechas);
    const estados = dividirArray(resultado.avancesEstados);
    const porcentajes = dividirArray(resultado.avancesPorcentajes);
    
    return descripciones.map((descripcion, index) => ({
        id: uris[index] || `avance-${index}`,
        uri: uris[index] || null,
        descripcion: descripcion,
        fecha: fechas[index] || '',
        estado: estados[index] || 'No especificado',
        porcentaje: porcentajes[index] || '0',
        documentos: []
    }));
};

// Función para procesar integrantes con grados desde la ontología
const procesarIntegrantesOntologia = (resultado) => {
    if (!resultado.integrantes) return [];
    
    const nombres = dividirArray(resultado.integrantes);
    const grados = dividirArray(resultado.integrantesGrados);
    
    return nombres.map((nombre, index) => {
        const partesNombre = nombre.split(' ');
        const nombresStr = partesNombre.slice(0, -1).join(' ');
        const apellidosStr = partesNombre.slice(-1).join(' ');
        
        return {
            id: `integrante-${index}`,
            persona: {
                nombres: nombresStr,
                apellidos: apellidosStr,
                grado: grados[index] || 'No especificado (Ontología)'
            },
            fuente: 'ontologia'
        };
    });
};

// Función para enriquecer integrantes con datos de Supabase
const enriquecerIntegrantesConSupabase = async (integrantesOntologia) => {
    try {
        console.log('🔍 Buscando grados en Supabase para integrantes...');
        
        const integrantesEnriquecidos = await Promise.all(
            integrantesOntologia.map(async (integrante) => {
                try {
                    // Buscar en Supabase por nombre y apellido
                    const { data, error } = await publicSupabase
                        .from('persona')
                        .select('grado')
                        .ilike('nombres', `%${integrante.persona.nombres}%`)
                        .ilike('apellidos', `%${integrante.persona.apellidos}%`)
                        .single();

                    if (!error && data && data.grado) {
                        console.log(`✅ Encontrado grado en Supabase para ${integrante.persona.nombres} ${integrante.persona.apellidos}: ${data.grado}`);
                        return {
                            ...integrante,
                            persona: {
                                ...integrante.persona,
                                grado: data.grado
                            },
                            fuente: 'supabase'
                        };
                    } else {
                        console.log(`⚠️ No se encontró grado en Supabase para ${integrante.persona.nombres} ${integrante.persona.apellidos}, usando ontología: ${integrante.persona.grado}`);
                        return integrante;
                    }
                } catch (err) {
                    console.warn(`⚠️ Error al buscar en Supabase para ${integrante.persona.nombres} ${integrante.persona.apellidos}:`, err.message);
                    return integrante;
                }
            })
        );

        return integrantesEnriquecidos;
    } catch (error) {
        console.error('❌ Error al enriquecer integrantes con Supabase:', error);
        return integrantesOntologia;
    }
};

// FUNCIÓN DE FALLBACK - Obtiene documentos directamente desde Supabase
const obtenerDocumentosDesdeSupabase = async (avances) => {
    try {
        console.log('🔄 Obteniendo documentos directamente desde Supabase...');
        
        const { data: documentos, error } = await publicSupabase
            .from('documentos_storage')
            .select('*')
            .order('id', { ascending: false });

        if (error) {
            console.error('❌ Error al obtener documentos de Supabase:', error);
            return avances;
        }

        console.log('📄 Documentos encontrados en Supabase:', documentos);

        // Mapear documentos a avances usando avance_ontologia_id
        const avancesConDocumentos = avances.map(avance => {
            const avanceId = avance.uri ? avance.uri.split('#').pop() : avance.id;
            
            const documentosAvance = documentos.filter(doc => 
                doc.avance_ontologia_id === avanceId
            ).map(doc => ({
                id: doc.id.toString(),
                nombre: doc.nombre_archivo || 'Documento sin nombre',
                tipo: doc.tipo_archivo || 'application/octet-stream',
                url: doc.url_archivo || '',
                tamaño: doc.tamaño?.toString() || '0',
                fechaSubida: doc.created_at || '',
                idSupabase: doc.id.toString()
            }));

            console.log(`✅ Avance ${avanceId} tiene ${documentosAvance.length} documentos desde Supabase`);
            
            return {
                ...avance,
                documentos: documentosAvance
            };
        });

        return avancesConDocumentos;
    } catch (error) {
        console.error('❌ Error en fallback de Supabase:', error);
        return avances;
    }
};

// Función para obtener todos los documentos de una vez (más eficiente)
const obtenerTodosLosDocumentos = async (avances) => {
    try {
        const avancesConURIs = avances.filter(avance => avance.uri);
        if (avancesConURIs.length === 0) return avances;

        const avanceIds = avancesConURIs.map(avance => avance.uri.split('#').pop());
        
        console.log(`🔍 Buscando documentos para avances:`, avanceIds);
        
        // CONSULTA SPARQL MEJORADA - Busca documentos relacionados con avances
        const sparqlQuery = `
            PREFIX : <${BASE_URI}>
            PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
            PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
            
            SELECT ?avanceId ?documento ?nombre ?tipo ?url ?tamaño ?fecha ?idSupabase
            WHERE {
                ?avance :tieneEvidencia ?documento .
                ?documento a :DocumentoEvidencia .
                
                BIND(REPLACE(STR(?avance), "${BASE_URI}", "") AS ?avanceId)
                
                # Propiedades del documento
                OPTIONAL { ?documento :nombreArchivo ?nombre . }
                OPTIONAL { ?documento :nombre ?nombre . }
                OPTIONAL { ?documento rdfs:label ?nombre . }
                
                OPTIONAL { ?documento :urlArchivo ?url . }
                OPTIONAL { ?documento :url ?url . }
                
                OPTIONAL { ?documento :tipoArchivo ?tipo . }
                OPTIONAL { ?documento :tipo ?tipo . }
                
                OPTIONAL { ?documento :tamañoArchivo ?tamaño . }
                OPTIONAL { ?documento :tamaño ?tamaño . }
                OPTIONAL { ?documento :size ?tamaño . }
                
                OPTIONAL { ?documento :fechaSubida ?fecha . }
                OPTIONAL { ?documento :fecha ?fecha . }
                OPTIONAL { ?documento :fechaCreacion ?fecha . }
                
                OPTIONAL { ?documento :idSupabase ?idSupabase . }
                
                FILTER(?avanceId IN (${avanceIds.map(id => `"${id}"`).join(', ')}))
            }
            ORDER BY ?avanceId ?fecha
        `;

        console.log('🔍 Consulta SPARQL para todos los documentos:', sparqlQuery);

        const response = await fetch(FUSEKI_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            },
            body: `query=${encodeURIComponent(sparqlQuery)}`
        });

        if (response.ok) {
            const data = await response.json();
            console.log('📄 Todos los documentos encontrados en ontología:', data.results.bindings);
            
            const documentosPorAvance = {};
            
            data.results.bindings.forEach(doc => {
                const avanceId = doc.avanceId?.value;
                if (avanceId) {
                    if (!documentosPorAvance[avanceId]) {
                        documentosPorAvance[avanceId] = [];
                    }
                    
                    const documentoData = {
                        id: doc.documento.value.split('#').pop(),
                        nombre: doc.nombre?.value || 'Sin nombre',
                        tipo: doc.tipo?.value || 'Desconocido',
                        url: doc.url?.value || '',
                        tamaño: doc.tamaño?.value || '0',
                        fechaSubida: doc.fecha?.value || '',
                        idSupabase: doc.idSupabase?.value || ''
                    };
                    
                    documentosPorAvance[avanceId].push(documentoData);
                    console.log(`📋 Asignando documento a avance ${avanceId}:`, documentoData);
                }
            });

            console.log('📂 Documentos organizados por avance:', documentosPorAvance);

            // Si no encontramos documentos en la ontología, intentamos buscar en Supabase directamente
            if (Object.keys(documentosPorAvance).length === 0) {
                console.log('🔄 No se encontraron documentos en ontología, buscando en Supabase...');
                return await obtenerDocumentosDesdeSupabase(avances);
            }

            // Asignar documentos a cada avance
            const avancesConDocumentos = avances.map(avance => {
                const avanceKey = avance.uri ? avance.uri.split('#').pop() : avance.id;
                const documentos = documentosPorAvance[avanceKey] || [];
                console.log(`✅ Avance ${avanceKey} tiene ${documentos.length} documentos`);
                
                return {
                    ...avance,
                    documentos: documentos
                };
            });

            return avancesConDocumentos;
        } else {
            console.error('❌ Error en respuesta de Fuseki para todos los documentos');
            // Fallback: buscar en Supabase directamente
            return await obtenerDocumentosDesdeSupabase(avances);
        }
    } catch (error) {
        console.error('❌ Error al obtener todos los documentos:', error);
        // Fallback: buscar en Supabase directamente
        return await obtenerDocumentosDesdeSupabase(avances);
    }
};

const manejarExportarPDF = (proyecto) => {
    try {
        if (!proyecto) {
            alert('No hay datos del proyecto para exportar');
            return;
        }

        const datosProyecto = {
            ...proyecto,
            integrantes: proyecto.integrantes || [],
            objetivos: proyecto.objetivos || [],
            avances: proyecto.avances || [],
            estado: proyecto.estado || []
        };
        
        exportarProyectoPDF(datosProyecto);
        
    } catch (error) {
        console.error('❌ Error al exportar PDF:', error);
        alert('Error al generar el PDF. Por favor, intente nuevamente.');
    }
};

// Función para debuggear la base de datos
const debugBaseDeDatos = async () => {
    try {
        console.log('🔍 Debug: Verificando datos en Supabase...');
        
        // Verificar documentos en Supabase
        const { data: documentos, error } = await publicSupabase
            .from('documentos_storage')
            .select('*');

        if (error) {
            console.error('❌ Error al obtener documentos:', error);
        } else {
            console.log('📊 Documentos en tabla documentos_storage:', documentos);
            
            documentos.forEach(doc => {
                console.log(`📄 Documento: ${doc.nombre_archivo} | Avance ID: ${doc.avance_ontologia_id} | URL: ${doc.url_archivo}`);
            });
        }

        // Verificar personas en Supabase
        const { data: personas, error: errorPersonas } = await publicSupabase
            .from('persona')
            .select('*');

        if (errorPersonas) {
            console.error('❌ Error al obtener personas:', errorPersonas);
        } else {
            console.log('👥 Personas en Supabase:', personas);
            
            personas.forEach(persona => {
                console.log(`👤 Persona: ${persona.nombres} ${persona.apellidos} | Grado: ${persona.grado}`);
            });
        }
    } catch (error) {
        console.error('❌ Error en debug:', error);
    }
};

export default function DetallesProyecto() {
    const { id } = useParams();
    const proyectoId = id;

    const [proyecto, setProyecto] = useState(null);
    const [rolUsuario, setRolUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [abrirFormularioEstado, setAbrirFormularioEstado] = useState(false);
    const [abrirFormularioHito, setAbrirFormularioHito] = useState(false);

    const debugProyectoOntologia = async () => {
        try {
            const proyectoURI = `<${BASE_URI}${proyectoId}>`;
            console.log("🔍 DEBUG: URI del proyecto:", proyectoURI);

            // Consulta para ver todos los avances y sus documentos
            const debugQuery = `
                PREFIX : <${BASE_URI}>
                SELECT ?avance ?descripcion ?documento ?nombre ?url
                WHERE {
                    ?avance a :Avance ;
                            :estaRelacionadoConProyecto ${proyectoURI} ;
                            :descripcionAvance ?descripcion .
                    OPTIONAL {
                        ?avance :tieneEvidencia ?documento .
                        ?documento a :DocumentoEvidencia .
                        OPTIONAL { ?documento :nombreArchivo ?nombre . }
                        OPTIONAL { ?documento :nombre ?nombre . }
                        OPTIONAL { ?documento rdfs:label ?nombre . }
                        OPTIONAL { ?documento :urlArchivo ?url . }
                        OPTIONAL { ?documento :url ?url . }
                    }
                }
                ORDER BY ?avance
            `;

            const response = await fetch(FUSEKI_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json'
                },
                body: `query=${encodeURIComponent(debugQuery)}`
            });

            if (response.ok) {
                const data = await response.json();
                console.log("🔍 DEBUG - Avances y documentos:", data.results.bindings);
                
                // Mostrar información específica sobre documentos
                const avancesConDocumentos = data.results.bindings.filter(item => item.documento);
                console.log(`📊 Total de documentos encontrados: ${avancesConDocumentos.length}`);
                avancesConDocumentos.forEach(doc => {
                    console.log(`📄 Documento: ${doc.nombre?.value} - URL: ${doc.url?.value}`);
                });

                // Mostrar también la estructura de un documento específico si existe
                if (avancesConDocumentos.length > 0) {
                    const primerDocumento = avancesConDocumentos[0].documento.value;
                    const documentoId = primerDocumento.split('#').pop();
                    
                    const describeQuery = `
                        PREFIX : <${BASE_URI}>
                        DESCRIBE :${documentoId}
                    `;
                    
                    const describeResponse = await fetch(FUSEKI_ENDPOINT, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                            'Accept': 'application/json'
                        },
                        body: `query=${encodeURIComponent(describeQuery)}`
                    });

                    if (describeResponse.ok) {
                        const describeData = await describeResponse.json();
                        console.log(`🔍 Estructura del documento ${documentoId}:`, describeData);
                    }
                }
            }
        } catch (error) {
            console.error("❌ DEBUG Error:", error);
        }
    };

    const obtenerProyectoOntologia = async () => {
        setCargando(true);
        
        try {
            await debugProyectoOntologia();
            await debugBaseDeDatos();

            const proyectoURI = `<${BASE_URI}${proyectoId}>`;
            
            const sparqlQuery = `
                PREFIX : <${BASE_URI}>
                PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
                PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

                SELECT DISTINCT 
                    ?proyecto ?titulo ?area ?presupuesto ?observaciones ?docente 
                    ?fechaInicio ?fechaFin ?fechaCreacion ?institucion ?institucionNombre
                    
                    (GROUP_CONCAT(DISTINCT ?integranteNombre; SEPARATOR="|") AS ?integrantes)
                    (GROUP_CONCAT(DISTINCT ?integranteGrado; SEPARATOR="|") AS ?integrantesGrados)
                    
                    (GROUP_CONCAT(DISTINCT ?objetivoURI; SEPARATOR="|") AS ?objetivosURIs)
                    (GROUP_CONCAT(DISTINCT ?descripcionObjetivo; SEPARATOR="|") AS ?objetivosDescripciones)
                    (GROUP_CONCAT(DISTINCT ?fechaInicioObjetivo; SEPARATOR="|") AS ?objetivosFechasInicio)
                    (GROUP_CONCAT(DISTINCT ?fechaFinObjetivo; SEPARATOR="|") AS ?objetivosFechasFin)
                    
                    (GROUP_CONCAT(DISTINCT ?avanceURI; SEPARATOR="|") AS ?avancesURIs)
                    (GROUP_CONCAT(DISTINCT ?descripcionAvance; SEPARATOR="|") AS ?avancesDescripciones)
                    (GROUP_CONCAT(DISTINCT ?fechaAvance; SEPARATOR="|") AS ?avancesFechas)
                    (GROUP_CONCAT(DISTINCT ?estadoAvance; SEPARATOR="|") AS ?avancesEstados)
                    (GROUP_CONCAT(DISTINCT ?porcentajeAvance; SEPARATOR="|") AS ?avancesPorcentajes)
                    
                WHERE {
                    ${proyectoURI} a :Proyecto ;
                        :titulo ?titulo ;
                        :area ?area ;
                        :presupuesto ?presupuesto ;
                        :observaciones ?observaciones ;
                        :docente ?docente ;
                        :fechaInicio ?fechaInicio ;
                        :fechaFin ?fechaFin ;
                        :fechaCreacion ?fechaCreacion ;
                        :perteneceA ?institucion .
                    
                    BIND(${proyectoURI} AS ?proyecto)
                    
                    ?institucion :nombreInstitucion ?institucionNombre .
                    
                    OPTIONAL {
                        ${proyectoURI} :tieneIntegrante ?integrante .
                        ?integrante :fullName ?integranteNombre .
                        OPTIONAL { ?integrante :grado ?integranteGrado . }
                    }
                    
                    OPTIONAL {
                        ${proyectoURI} :tieneObjetivo ?objetivoURI .
                        ?objetivoURI :descripcionObjetivo ?descripcionObjetivo .
                        OPTIONAL { ?objetivoURI :fechaInicioObjetivo ?fechaInicioObjetivo . }
                        OPTIONAL { ?objetivoURI :fechaFinObjetivo ?fechaFinObjetivo . }
                    }
                    
                    OPTIONAL {
                        ?avanceURI a :Avance ;
                                :estaRelacionadoConProyecto ${proyectoURI} ;
                                :descripcionAvance ?descripcionAvance .
                        
                        OPTIONAL { ?avanceURI :fechaAvance ?fechaAvance . }
                        OPTIONAL { ?avanceURI :estadoAvance ?estadoAvance . }
                        OPTIONAL { ?avanceURI :porcentajeCompletado ?porcentajeAvance . }
                    }
                }
                GROUP BY ?proyecto ?titulo ?area ?presupuesto ?observaciones ?docente 
                        ?fechaInicio ?fechaFin ?fechaCreacion ?institucion ?institucionNombre
            `;

            const response = await fetch(FUSEKI_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json'
                },
                body: `query=${encodeURIComponent(sparqlQuery)}`
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Error response from Fuseki:', errorText);
                throw new Error(`Error al consultar Fuseki: ${response.status}`);
            }

            const data = await response.json();

            if (data.results.bindings.length === 0) {
                console.warn(`⚠️ Proyecto no encontrado: ${proyectoURI}`);
                setProyecto(null);
                return;
            }

            const resultado = data.results.bindings[0];
            
            let avancesProcesados = procesarAvances(resultado);
            console.log('📋 Avances procesados:', avancesProcesados);
            
            // Obtener documentos para todos los avances de una vez
            avancesProcesados = await obtenerTodosLosDocumentos(avancesProcesados);

            // Obtener integrantes con grados desde la ontología
            const integrantesOntologia = procesarIntegrantesOntologia(resultado);
            console.log('👥 Integrantes procesados desde ontología:', integrantesOntologia);

            // Enriquecer con datos de grado desde Supabase (prioridad a Supabase)
            const integrantesCombinados = await enriquecerIntegrantesConSupabase(integrantesOntologia);
            console.log('👥 Integrantes combinados (Ontología + Supabase):', integrantesCombinados);

            const proyectoData = {
                id: proyectoId,
                titulo: resultado.titulo?.value || 'Sin título',
                area: resultado.area?.value || 'Sin área',
                presupuesto: parseFloat(resultado.presupuesto?.value) || 0,
                observaciones: resultado.observaciones?.value || '',
                docente: resultado.docente?.value || 'Sin docente',
                fechaInicio: resultado.fechaInicio?.value || '',
                fechaFin: resultado.fechaFin?.value || '',
                fechaCreacion: resultado.fechaCreacion?.value || '',
                institucion: {
                    nombre: resultado.institucionNombre?.value || 'Sin institución'
                },
                integrantes: integrantesCombinados,
                objetivos: procesarObjetivos(resultado),
                avances: avancesProcesados,
                estado: []
            };

            console.log("✅ Proyecto procesado con documentos y grados combinados:", proyectoData);
            
            setProyecto(proyectoData);

        } catch (err) {
            console.error('❌ Error al obtener proyecto:', err);
            setProyecto(null);
        } finally {
            setCargando(false);
        }
    };

    const obtenerRolUsuario = async () => {
        try {
            const { data: { user } } = await publicSupabase.auth.getUser();
            if (!user) return;

            const { data, error } = await publicSupabase
                .from('usuario')
                .select('rol')
                .eq('id', user.id)
                .single();
            
            if (!error && data) {
                setRolUsuario(data.rol);
            }
        } catch (error) {
            console.error('Error al obtener rol:', error);
        }
    };

    useEffect(() => {
        obtenerRolUsuario();
        obtenerProyectoOntologia();
    }, [proyectoId]);

    const manejarEstadoGuardado = async () => {
        setAbrirFormularioEstado(false);
        await obtenerProyectoOntologia();
    };

    const manejarAvanceGuardado = async () => {
        setAbrirFormularioHito(false);
        await obtenerProyectoOntologia();
    };

    if (cargando) {
        return <Cargando message="Cargando proyecto desde la ontología…" />;
    }

    if (!proyecto) {
        return (
            <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h6" color="error">
                    No se pudo cargar el proyecto
                </Typography>
                <Typography variant="body2" sx={{ mt: 2 }}>
                    El proyecto con ID "{proyectoId}" no fue encontrado en la ontología.
                </Typography>
                <BotonGenerico 
                    sx={{ mt: 2 }} 
                    onClick={debugProyectoOntologia}
                >
                    Debug: Ver datos en ontología
                </BotonGenerico>
            </Box>
        );
    }

    const {
        titulo,
        area,
        presupuesto,
        observaciones,
        institucion,
        docente,
        integrantes = [],
        estado = [],
        objetivos = [],
        avances = [],
        fechaInicio,
        fechaFin
    } = proyecto;

    return (
        <Box sx={{ pt: 0, px: 4, pb: 4 }}>
            <Box sx={{ mb: 2, p: 1, backgroundColor: '#e8f5e8', borderRadius: 1 }}>
                <Typography variant="body2" color="success.main">
                    📊 Mostrando datos desde la ontología Fuseki
                </Typography>
                <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                    Proyecto ID: {proyectoId} | Objetivos: {objetivos.length} | Avances: {avances.length}
                </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h4">{titulo}</Typography>
                <BotonGenerico
                    onClick={() => manejarExportarPDF(proyecto)}
                    startIcon={<DownloadIcon />}
                    sx={{ bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' } }}
                >
                    Descargar PDF
                </BotonGenerico>
            </Box>
            <Divider sx={{ mb: 2 }} />

            <Typography variant="subtitle1"><strong>Área:</strong> {area}</Typography>
            <Typography variant="subtitle1"><strong>Presupuesto:</strong> {Number(presupuesto).toLocaleString('es-CO', { style: 'currency', currency: 'COP' })}</Typography>
            <Typography variant="subtitle1"><strong>Institución:</strong> {institucion?.nombre || '-'}</Typography>
            <Typography variant="subtitle1"><strong>Docente:</strong> {docente || '-'}</Typography>
            <Typography variant="subtitle1"><strong>Fecha de Inicio:</strong> {fechaInicio || 'No especificada'}</Typography>
            <Typography variant="subtitle1"><strong>Fecha de Fin:</strong> {fechaFin || 'No especificada'}</Typography>
            <Typography variant="subtitle1"><strong>Observaciones:</strong> {observaciones || '-'}</Typography>

            <Typography variant="subtitle1" sx={{ mt: 3 }}><strong>Integrantes:</strong></Typography>
            {integrantes.length > 0 ? (
                <ul>
                    {integrantes.map((item, idx) => (
                        <li key={idx}>
                            {item.persona.nombres} {item.persona.apellidos} 
                            {item.persona.grado && ` — Grado: ${item.persona.grado}`}
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                ({item.fuente === 'supabase' ? 'Desde Supabase' : 'Desde Ontología'})
                            </Typography>
                        </li>
                    ))}
                </ul>
            ) : (
                <Typography variant="body2">No hay integrantes registrados.</Typography>
            )}

            <Box sx={{ mt: 4 }}>
                <Typography variant="h6" gutterBottom><strong>Objetivos y Cronograma</strong></Typography>
                {objetivos.length > 0 ? (
                    objetivos.map(obj => (
                        <Accordion key={obj.id}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Typography sx={{ fontWeight: 'medium' }}>
                                    {obj.descripcion} 
                                </Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography variant="body2">
                                    <strong>Cronograma:</strong> {obj.cronograma}
                                </Typography>
                                <Typography variant="body2" sx={{ mt: 1 }}>
                                    <strong>Fecha Inicio:</strong> {obj.fechaInicio || 'No especificada'}
                                </Typography>
                                <Typography variant="body2">
                                    <strong>Fecha Fin:</strong> {obj.fechaFin || 'No especificada'}
                                </Typography>
                            </AccordionDetails>
                        </Accordion>
                    ))
                ) : (
                    <Typography variant="body2" color="warning.main">
                        ⚠️ No hay objetivos registrados.
                    </Typography>
                )}
            </Box>

            <Box sx={{ mt: 4 }}>
                <Typography variant="h6" gutterBottom>
                    <strong>Avances Registrados</strong>
                </Typography>
                {avances && avances.length > 0 ? (
                    avances.map(avance => (
                        <Accordion key={avance.id} sx={{ mb: 2 }}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Box sx={{ width: '100%' }}>
                                    <Typography sx={{ fontWeight: 'medium' }}>
                                        {avance.descripcion}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {avance.fecha} • {avance.estado} • {avance.porcentaje}% completado
                                    </Typography>
                                    {avance.documentos && avance.documentos.length > 0 && (
                                        <Chip 
                                            label={`${avance.documentos.length} archivo(s)`}
                                            size="small"
                                            color="primary"
                                            variant="outlined"
                                            sx={{ mt: 0.5 }}
                                        />
                                    )}
                                </Box>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Stack spacing={2}>
                                    <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                            Descripción:
                                        </Typography>
                                        <Typography variant="body2">
                                            {avance.descripcion}
                                        </Typography>
                                    </Box>
                                    
                                    <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                                        <Typography variant="body2">
                                            <strong>Estado:</strong> {avance.estado}
                                        </Typography>
                                        <Typography variant="body2">
                                            <strong>Progreso:</strong> {avance.porcentaje}%
                                        </Typography>
                                        <Typography variant="body2">
                                            <strong>Fecha:</strong> {avance.fecha}
                                        </Typography>
                                    </Box>
                                    
                                    {avance.documentos && avance.documentos.length > 0 ? (
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 2 }}>
                                                📎 Evidencias Adjuntas ({avance.documentos.length}):
                                            </Typography>
                                            <Stack spacing={1}>
                                                {avance.documentos.map((doc, index) => (
                                                    <Box 
                                                        key={doc.id || index}
                                                        sx={{ 
                                                            display: 'flex', 
                                                            alignItems: 'center', 
                                                            gap: 2, 
                                                            p: 2,
                                                            backgroundColor: '#f8f9fa',
                                                            borderRadius: 2,
                                                            border: '1px solid #e0e0e0'
                                                        }}
                                                    >
                                                        <Box sx={{ color: 'primary.main' }}>
                                                            {obtenerIconoArchivo(doc.tipo, doc.nombre)}
                                                        </Box>
                                                        <Box sx={{ flexGrow: 1 }}>
                                                            <Link 
                                                                href={doc.url} 
                                                                target="_blank" 
                                                                rel="noopener noreferrer"
                                                                sx={{ 
                                                                    fontWeight: 'medium',
                                                                    textDecoration: 'none',
                                                                    '&:hover': { textDecoration: 'underline' }
                                                                }}
                                                            >
                                                                {doc.nombre}
                                                            </Link>
                                                            <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {obtenerTipoArchivoLegible(doc.tipo, doc.nombre)}
                                                                </Typography>
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {formatearTamañoArchivo(doc.tamaño)}
                                                                </Typography>
                                                                {doc.fechaSubida && (
                                                                    <Typography variant="caption" color="text.secondary">
                                                                        Subido: {new Date(doc.fechaSubida).toLocaleDateString()}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        </Box>
                                                        <BotonGenerico
                                                            size="small"
                                                            variant="outlined"
                                                            onClick={() => window.open(doc.url, '_blank')}
                                                        >
                                                            Descargar
                                                        </BotonGenerico>
                                                    </Box>
                                                ))}
                                            </Stack>
                                        </Box>
                                    ) : (
                                        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                            No hay archivos adjuntos para este avance.
                                        </Typography>
                                    )}
                                </Stack>
                            </AccordionDetails>
                        </Accordion>
                    ))
                ) : (
                    <Typography variant="body2" color="warning.main">
                        ⚠️ No hay avances registrados.
                    </Typography>
                )}
            </Box>

            <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                <BotonGenerico 
                    variant="outlined" 
                    onClick={debugProyectoOntologia}
                >
                    🔍 Debug: Ver ontología
                </BotonGenerico>
                <BotonGenerico 
                    variant="outlined" 
                    onClick={debugBaseDeDatos}
                >
                    🔍 Debug: Ver Supabase
                </BotonGenerico>
            </Box>

            {rolUsuario === 'coordinador' && (
                <BotonGenerico sx={{ mt: 2 }} onClick={() => setAbrirFormularioEstado(true)}>
                    Cambiar Estado (Supabase)
                </BotonGenerico>
            )}
            {rolUsuario === 'estudiante' && (
                <BotonGenerico sx={{ mt: 2 }} onClick={() => setAbrirFormularioHito(true)}>
                    Registrar Hito / Avance (Ontología)
                </BotonGenerico>
            )}

            <FormularioEstadoProyecto
                abierto={abrirFormularioEstado}
                alCerrar={() => setAbrirFormularioEstado(false)}
                proyectoId={proyectoId}
                alGuardar={manejarEstadoGuardado}
                opciones={opcionesEstado}
            />

            <FormularioAvancesProyecto
                abierto={abrirFormularioHito}
                alCerrar={() => setAbrirFormularioHito(false)}
                proyectoId={proyectoId}
                objetivos={objetivos}
                alGuardar={manejarAvanceGuardado}
            />
        </Box>
    );
}