import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {urlBackend} from '../config/envs';
import {
    Box,
    TextField,
    CircularProgress,
    Typography
} from '@mui/material';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import Visibility from '@mui/icons-material/Visibility';
import { TablaGenerica } from '../componentes/ui';

const FUSEKI_ENDPOINT =`${urlBackend}/pgc_dataset/query`;
const BASE_URI = 'http://example.org/pgc#';

const TablaProyectos = () => {
    const [proyectos, setProyectos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [terminoBusqueda, setTerminoBusqueda] = useState('');
    const [rolUsuario, setRolUsuario] = useState(null);
    const navigate = useNavigate();

    // 1) Verificar sesión y obtener rol de usuario
    const verificarAutenticacion = async () => {
        const { data: { user } } = await publicSupabase.auth.getUser();
        if (!user) return navigate('/', { replace: true });

        const { data: perfil, error: errorRol } = await publicSupabase
            .from('usuario')
            .select('rol')
            .eq('id', user.id)
            .single();

        if (errorRol || !perfil) return navigate('/', { replace: true });
        setRolUsuario(perfil.rol);
    };

    // 2) Obtener proyectos desde la ontología Fuseki
    const obtenerProyectosOntologia = async () => {
        setCargando(true);
        setError(null);
        
        try {
            // Consulta SPARQL para obtener todos los proyectos con sus datos
            const sparqlQuery = `
                PREFIX : <${BASE_URI}>
                PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
                PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

                SELECT DISTINCT ?proyecto ?titulo ?area ?presupuesto ?observaciones 
                       ?docente ?fechaInicio ?fechaFin ?fechaCreacion 
                       ?institucion ?institucionNombre
                WHERE {
                    ?proyecto a :Proyecto ;
                        :titulo ?titulo ;
                        :area ?area ;
                        :presupuesto ?presupuesto ;
                        :docente ?docente ;
                        :fechaInicio ?fechaInicio ;
                        :fechaFin ?fechaFin ;
                        :fechaCreacion ?fechaCreacion ;
                        :perteneceA ?institucion .
                    
                    OPTIONAL { ?proyecto :observaciones ?observaciones . }
                    
                    ?institucion :nombreInstitucion ?institucionNombre .
                }
                ORDER BY DESC(?fechaCreacion)
            `;

            console.log("Ejecutando consulta SPARQL:", sparqlQuery);

            const response = await fetch(FUSEKI_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json'
                },
                body: `query=${encodeURIComponent(sparqlQuery)}`
            });

            if (!response.ok) {
                throw new Error(`Error al consultar Fuseki: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log("Respuesta de Fuseki:", data);

            // Procesar los resultados de la consulta SPARQL
            const proyectosFormateados = data.results.bindings.map((binding, index) => {
                const proyecto = binding.proyecto.value;
                const id = proyecto.split('#').pop() || `proyecto-${index}`;
                
                return {
                    id: id,
                    titulo: binding.titulo?.value || 'Sin título',
                    area: binding.area?.value || 'Sin área',
                    presupuesto: binding.presupuesto?.value 
                        ? `$${parseFloat(binding.presupuesto.value).toLocaleString('es-CO')}` 
                        : '$0',
                    observaciones: binding.observaciones?.value || '',
                    docente: binding.docente?.value || 'Sin docente',
                    fechaInicio: binding.fechaInicio?.value || '',
                    fechaFin: binding.fechaFin?.value || '',
                    fechaCreacion: binding.fechaCreacion?.value || '',
                    institucion: binding.institucionNombre?.value || 'Sin institución',
                    estado: 'Activo' // Por defecto, ya que en la ontología no tenemos estados aún
                };
            });

            console.log("Proyectos formateados:", proyectosFormateados);
            setProyectos(proyectosFormateados);

        } catch (err) {
            console.error('Error al obtener proyectos de la ontología:', err);
            setError(`Error al cargar proyectos: ${err.message}`);
        } finally {
            setCargando(false);
        }
    };

    // 3) Obtener proyectos con información de integrantes (opcional)
    const obtenerProyectosConIntegrantes = async () => {
        setCargando(true);
        setError(null);
        
        try {
            // Consulta SPARQL más completa que incluye información de integrantes
            const sparqlQuery = `
                PREFIX : <${BASE_URI}>
                PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
                PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

                SELECT DISTINCT ?proyecto ?titulo ?area ?presupuesto ?observaciones 
                       ?docente ?fechaInicio ?fechaFin ?fechaCreacion 
                       ?institucion ?institucionNombre ?integranteNombre
                WHERE {
                    ?proyecto a :Proyecto ;
                        :titulo ?titulo ;
                        :area ?area ;
                        :presupuesto ?presupuesto ;
                        :docente ?docente ;
                        :fechaInicio ?fechaInicio ;
                        :fechaFin ?fechaFin ;
                        :fechaCreacion ?fechaCreacion ;
                        :perteneceA ?institucion .
                    
                    OPTIONAL { ?proyecto :observaciones ?observaciones . }
                    
                    ?institucion :nombreInstitucion ?institucionNombre .
                    
                    # Integrantes (opcional)
                    OPTIONAL {
                        ?proyecto :tieneIntegrante ?integrante .
                        ?integrante :fullName ?integranteNombre .
                    }
                }
                ORDER BY DESC(?fechaCreacion)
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
                throw new Error(`Error al consultar Fuseki: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            // Agrupar proyectos para evitar duplicados por los integrantes
            const proyectosMap = new Map();
            
            data.results.bindings.forEach((binding, index) => {
                const proyecto = binding.proyecto.value;
                const id = proyecto.split('#').pop() || `proyecto-${index}`;
                
                if (!proyectosMap.has(id)) {
                    proyectosMap.set(id, {
                        id: id,
                        titulo: binding.titulo?.value || 'Sin título',
                        area: binding.area?.value || 'Sin área',
                        presupuesto: binding.presupuesto?.value 
                            ? `$${parseFloat(binding.presupuesto.value).toLocaleString('es-CO')}` 
                            : '$0',
                        observaciones: binding.observaciones?.value || '',
                        docente: binding.docente?.value || 'Sin docente',
                        fechaInicio: binding.fechaInicio?.value || '',
                        fechaFin: binding.fechaFin?.value || '',
                        fechaCreacion: binding.fechaCreacion?.value || '',
                        institucion: binding.institucionNombre?.value || 'Sin institución',
                        estado: 'Activo',
                        integrantes: []
                    });
                }
                
                // Agregar integrante si existe
                if (binding.integranteNombre?.value) {
                    const proyectoActual = proyectosMap.get(id);
                    if (!proyectoActual.integrantes.includes(binding.integranteNombre.value)) {
                        proyectoActual.integrantes.push(binding.integranteNombre.value);
                    }
                }
            });

            const proyectosFormateados = Array.from(proyectosMap.values());
            console.log("Proyectos con integrantes:", proyectosFormateados);
            setProyectos(proyectosFormateados);

        } catch (err) {
            console.error('Error al obtener proyectos de la ontología:', err);
            setError(`Error al cargar proyectos: ${err.message}`);
            
            // Fallback: intentar con la consulta simple
            await obtenerProyectosOntologia();
        } finally {
            setCargando(false);
        }
    };

    // Ejecutar verificación de auth y carga de proyectos al montar el componente
    useEffect(() => {
        verificarAutenticacion();
        obtenerProyectosConIntegrantes(); // Usar la versión con integrantes
    }, []);

    // 4) Filtrado de proyectos en el cliente según el término de búsqueda
    const filtrados = proyectos.filter(fila =>
        Object.values(fila).some(val =>
            String(val).toLowerCase().includes(terminoBusqueda.toLowerCase())
        )
    );

    // Mostrar indicador mientras se determina el rol
    if (!rolUsuario) {
        return (
            <Box sx={{ p: 3, textAlign: 'center' }}>
                <CircularProgress />
                <Typography sx={{ mt: 2 }}>Verificando permisos…</Typography>
            </Box>
        );
    }

    // Definición de columnas para TablaGenérica
    const columnas = [
        { field: 'titulo', headerName: 'Título del Proyecto', flex: 1 },
        { field: 'area', headerName: 'Área' },
        { field: 'presupuesto', headerName: 'Presupuesto', type: 'number' },
        { field: 'institucion', headerName: 'Institución', flex: 1 },
        { field: 'docente', headerName: 'Docente Encargado', flex: 1 },
        { field: 'estado', headerName: 'Estado', flex: 1 },
    ];

    // Definición de acciones disponibles en cada fila de la tabla
    const acciones = [
        {
            icon: <Visibility />,
            label: 'Ver',
            handler: (id) => navigate(`/menu/proyecto/${id}`)
        },
    ];

    // Renderizado del componente con buscador y tabla de proyectos
    return (
        <Box sx={{ p: 3, maxWidth: '100%', overflowX: 'auto' }}>
            {/* Sección de búsqueda */}
            <Box
                sx={{
                    display: 'flex',
                    gap: 2,
                    mb: 3,
                    flexDirection: { xs: 'column', sm: 'row' }
                }}
            >
                <TextField
                    fullWidth
                    label="Buscar proyecto"
                    variant="outlined"
                    value={terminoBusqueda}
                    onChange={e => setTerminoBusqueda(e.target.value)}
                    sx={{ maxWidth: 400 }}
                />
            </Box>

            {/* Información sobre la fuente de datos */}
            <Box sx={{ mb: 2, p: 1, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
                <Typography variant="body2" color="primary">
                    📊 Mostrando proyectos desde la ontología Fuseki
                </Typography>
            </Box>

            {/* Componente TablaGenérica con datos filtrados */}
            <TablaGenerica
                columns={columnas}
                data={filtrados}
                loading={cargando}
                error={error}
                actions={acciones}
                noDataMessage="No se encontraron proyectos en la ontología"
            />
        </Box>
    );
};

export default TablaProyectos;