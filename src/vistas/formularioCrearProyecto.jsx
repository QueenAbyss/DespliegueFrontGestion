import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  Checkbox,
  ListItemText,
  IconButton
} from '@mui/material';
import { Autocomplete } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

import { BotonGenerico } from '../componentes/ui';
import { useCamposFormulario } from '../hook/useCamposFormulario.js';
import { adminSupabase } from '../servicios/clienteAdminSupabase.js';
import { publicSupabase } from '../servicios/clientePublicoSupabase.js';
import Cargando from '../componentes/cargando';
import { urlBackend } from './src/config/envs';


// ============================
// CONFIGURACIÓN FUSEKI CORREGIDA
// ============================
const FUSEKI_ENDPOINT = `${urlBackend}/pgc_dataset/update`;
const BASE_URI = 'http://example.org/pgc#';

// Página para agregar un nuevo proyecto con objetivos e integrantes
export default function PaginaAgregarProyecto() {
  const navegar = useNavigate();

  // Estado del formulario
  const [formulario, manejarCambioFormulario, reiniciarFormulario] = useCamposFormulario({
    titulo: '',
    area: '',
    presupuesto: '',
    institucion_id: '',
    fechaInicio: '',
    fechaFin: '',
    objetivos: [{ descripcion: '', fechaInicio: '', fechaFin: '' }],
    integrantes: [],
    observaciones: ''
  });

  const [cargando, setCargando] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState('');
  const [instituciones, setInstituciones] = React.useState([]);
  const [personas, setPersonas] = React.useState([]);
  const [usuarioActual, setUsuarioActual] = React.useState(null);
  const [datosDocente, setDatosDocente] = React.useState(null);

  // Cargar instituciones, personas y datos del usuario actual
  React.useEffect(() => {
    const obtenerDatos = async () => {
      try {
        console.log("Cargando datos iniciales...");
        
        // Obtener usuario actual
        const { data: { user }, error: errorUsuario } = await publicSupabase.auth.getUser();
        if (errorUsuario || !user) {
          throw new Error('No has iniciado sesión correctamente.');
        }
        
        setUsuarioActual(user);
        console.log("Usuario autenticado:", user);

        // Obtener datos del docente (usuario actual) desde Supabase
        const { data: datosPersona, error: errorPersona } = await adminSupabase
          .from('persona')
          .select('id, nombres, apellidos, identificacion')
          .eq('id', user.id)
          .single();

        if (errorPersona) {
          console.error('Error cargando datos del docente:', errorPersona);
        } else if (datosPersona) {
          setDatosDocente(datosPersona);
          console.log("Datos del docente:", datosPersona);
        }

        // Obtener instituciones y personas
        const [{ data: datosInstituciones, error: errorInstituciones }, 
                { data: datosPersonas, error: errorPersonas }] = await Promise.all([
          adminSupabase.from('institucion').select('id, nombre').order('nombre'),
          adminSupabase.from('persona').select('id, nombres, apellidos, identificacion, usuario(rol)').order('nombres')
        ]);
        
        if (errorInstituciones) {
          console.error('Error cargando instituciones:', errorInstituciones);
        }
        if (errorPersonas) {
          console.error('Error cargando personas:', errorPersonas);
        }
        
        if (datosInstituciones) {
          console.log(`Instituciones cargadas: ${datosInstituciones.length}`);
          setInstituciones(datosInstituciones);
        }
        
        if (datosPersonas) {
          const estudiantes = datosPersonas.filter(p => p.usuario?.rol === 'estudiante');
          console.log(`Personas cargadas: ${estudiantes.length} estudiantes`);
          setPersonas(estudiantes);
        }
      } catch (error) {
        console.error('Error en carga inicial:', error);
        setError('Error al cargar los datos iniciales');
      }
    };
    
    obtenerDatos();
  }, []);

  // Agregar objetivo
  const manejarAgregarObjetivo = () => {
    reiniciarFormulario({
      ...formulario,
      objetivos: [...formulario.objetivos, { descripcion: '', fechaInicio: '', fechaFin: '' }]
    });
  };

  // Eliminar objetivo
  const manejarEliminarObjetivo = (indice) => {
    const nuevos = formulario.objetivos.filter((_, i) => i !== indice);
    reiniciarFormulario({ ...formulario, objetivos: nuevos });
  };

  // Cambiar objetivo
  const manejarCambioObjetivo = (indice, campo, valor) => {
    const nuevos = formulario.objetivos.map((obj, i) =>
      i === indice ? { ...obj, [campo]: valor } : obj
    );
    reiniciarFormulario({ ...formulario, objetivos: nuevos });
  };

  // Función para obtener la fecha mínima para fecha fin
  const obtenerFechaMinima = (fechaInicio) => {
    if (!fechaInicio) return '';
    
    const fecha = new Date(fechaInicio);
    fecha.setDate(fecha.getDate() + 1);
    
    return fecha.toISOString().split('T')[0];
  };

  // Función para manejar cambio de fecha de inicio del proyecto
  const manejarCambioFechaInicioProyecto = (valor) => {
    let nuevaFechaFin = formulario.fechaFin;
    if (formulario.fechaFin && valor && new Date(formulario.fechaFin) < new Date(valor)) {
      nuevaFechaFin = '';
    }
    
    reiniciarFormulario({ 
      ...formulario, 
      fechaInicio: valor,
      fechaFin: nuevaFechaFin
    });
  };

  // Función para manejar cambio de fecha de inicio de objetivo
  const manejarCambioFechaInicioObjetivo = (indice, valor) => {
    const nuevosObjetivos = formulario.objetivos.map((obj, i) => {
      if (i === indice) {
        let nuevaFechaFin = obj.fechaFin;
        if (obj.fechaFin && valor && new Date(obj.fechaFin) < new Date(valor)) {
          nuevaFechaFin = '';
        }
        
        return { 
          ...obj, 
          fechaInicio: valor,
          fechaFin: nuevaFechaFin
        };
      }
      return obj;
    });
    
    reiniciarFormulario({ ...formulario, objetivos: nuevosObjetivos });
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

  // ============================
  // ENVÍO DEL FORMULARIO - COMPLETAMENTE CORREGIDO
  // ============================
  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    setProgress(10);

    try {
      console.log("🚀 Iniciando envío del formulario...");
      
      // VALIDACIONES COMPLETAS
      if (!formulario.titulo.trim()) throw new Error('El título es requerido');
      if (!formulario.area.trim()) throw new Error('El área es requerida');
      if (!formulario.presupuesto) throw new Error('El presupuesto es requerido');
      if (!formulario.institucion_id) throw new Error('La institución es requerida');
      if (!formulario.fechaInicio) throw new Error('La fecha de inicio del proyecto es requerida');
      if (!formulario.fechaFin) throw new Error('La fecha de fin del proyecto es requerida');

      // Validar fechas del proyecto
      if (new Date(formulario.fechaInicio) > new Date(formulario.fechaFin)) {
        throw new Error('La fecha de inicio debe ser anterior a la fecha de fin del proyecto');
      }

      // Validar objetivos
      formulario.objetivos.forEach((obj, i) => {
        if (!obj.descripcion.trim()) throw new Error(`El objetivo ${i + 1} requiere descripción`);
        if (!obj.fechaInicio) throw new Error(`El objetivo ${i + 1} requiere fecha de inicio`);
        if (!obj.fechaFin) throw new Error(`El objetivo ${i + 1} requiere fecha de fin`);
        
        if (new Date(obj.fechaInicio) > new Date(obj.fechaFin)) {
          throw new Error(`El objetivo ${i + 1} tiene fecha de inicio posterior a la fecha de fin`);
        }
      });

      // Verificar usuario autenticado
      if (!usuarioActual) {
        const { data: { user }, error: errorUsuario } = await publicSupabase.auth.getUser();
        if (errorUsuario || !user) throw new Error('No has iniciado sesión correctamente.');
        setUsuarioActual(user);
      }

      console.log("✅ Usuario autenticado:", usuarioActual);
      setProgress(30);

      // OBTENER DATOS DE INSTITUCIÓN Y PERSONAS
      const institucionSeleccionada = instituciones.find(inst => inst.id === formulario.institucion_id);
      const integrantesSeleccionados = personas.filter(p => formulario.integrantes.includes(p.id));

      if (!institucionSeleccionada) throw new Error('Institución no encontrada');

      console.log("✅ Institución seleccionada:", institucionSeleccionada);
      console.log("✅ Integrantes seleccionados:", integrantesSeleccionados);
      console.log("✅ Objetivos:", formulario.objetivos);

      const idProyecto = `Proyecto_${Date.now()}`;
      const proyectoURI = `:${idProyecto}`;

      console.log("✅ Creando proyecto con ID:", idProyecto);
      setProgress(50);

      // Determinar el nombre completo del docente
      let nombreDocente = usuarioActual.email;
      if (datosDocente) {
        nombreDocente = `${datosDocente.nombres} ${datosDocente.apellidos}`;
      }

      // ============================
      // CONSTRUIR SPARQL INSERT - COMPLETAMENTE CORREGIDO
      // ============================
      
      // Preparar triples de integrantes
      let triplesIntegrantes = '';
      if (integrantesSeleccionados.length > 0) {
        integrantesSeleccionados.forEach((persona) => {
          const personaURI = `:Persona_${persona.id}`;
          triplesIntegrantes += `
  ${personaURI} a :Person ;
    :fullName "${escaparParaSPARQL(`${persona.nombres} ${persona.apellidos}`)}" ;
    :email "${persona.id}@example.org" .
  
  ${proyectoURI} :tieneIntegrante ${personaURI} .
`;
        });
      }

      // Preparar triples de objetivos - CORREGIDO: usar :descripcionObjetivo
      let triplesObjetivos = '';
      formulario.objetivos.forEach((obj, i) => {
        const objetivoURI = `:${idProyecto}_Objetivo_${i + 1}`;
        triplesObjetivos += `
  ${objetivoURI} a :Objetivo ;
    :descripcionObjetivo "${escaparParaSPARQL(obj.descripcion)}" ;
    :fechaInicioObjetivo "${obj.fechaInicio}"^^xsd:date ;
    :fechaFinObjetivo "${obj.fechaFin}"^^xsd:date .
  
  ${proyectoURI} :tieneObjetivo ${objetivoURI} .
`;
      });

      // SPARQL INSERT COMPLETO Y CORRECTO
      const sparqlInsert = `
PREFIX : <${BASE_URI}>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

INSERT DATA {
  ${proyectoURI} a :Proyecto ;
    :titulo "${escaparParaSPARQL(formulario.titulo)}" ;
    :area "${escaparParaSPARQL(formulario.area)}" ;
    :presupuesto "${parseFloat(formulario.presupuesto)}"^^xsd:decimal ;
    :observaciones "${escaparParaSPARQL(formulario.observaciones)}" ;
    :docente "${escaparParaSPARQL(nombreDocente)}" ;
    :fechaInicio "${formulario.fechaInicio}"^^xsd:date ;
    :fechaFin "${formulario.fechaFin}"^^xsd:date ;
    :fechaCreacion "${new Date().toISOString()}"^^xsd:dateTime ;
    :creadoPor :Usuario_${usuarioActual.id} ;
    :perteneceA :Institucion_${formulario.institucion_id} .
  
  :Institucion_${formulario.institucion_id} a :Institucion ;
    rdfs:label "${escaparParaSPARQL(institucionSeleccionada.nombre)}"@es ;
    :nombreInstitucion "${escaparParaSPARQL(institucionSeleccionada.nombre)}" .
  
  :Usuario_${usuarioActual.id} a :User ;
    :fullName "${escaparParaSPARQL(nombreDocente)}" ;
    :email "${usuarioActual.email}" ;
    :supabaseId "${usuarioActual.id}" ;
    :username "${usuarioActual.email.split('@')[0]}" .
${triplesIntegrantes}${triplesObjetivos}
}
      `.trim();

      console.log("=== SPARQL INSERT FINAL ===");
      console.log(sparqlInsert);
      console.log("===========================");

      setProgress(80);

      // ENVIAR A FUSEKI
      console.log("📤 Enviando SPARQL a Fuseki...");
      const res = await fetch(FUSEKI_ENDPOINT, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/sparql-update',
          'Accept': 'application/json'
        },
        body: sparqlInsert
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response from Fuseki:', errorText);
        throw new Error(`Error al insertar en Fuseki: ${res.status} ${res.statusText}. Detalles: ${errorText}`);
      }

      const resultText = await res.text();
      console.log("✅ Respuesta exitosa de Fuseki:", resultText);
      console.log("✅ Proyecto insertado exitosamente en Fuseki");
      console.log("✅ ID del proyecto:", idProyecto);
      console.log("✅ Docente guardado:", nombreDocente);
      console.log("✅ Objetivos guardados:", formulario.objetivos.length);
      console.log("✅ Integrantes guardados:", integrantesSeleccionados.length);
      
      setProgress(100);

      // Esperar un momento y navegar
      await new Promise(resolve => setTimeout(resolve, 1500));
      navegar('/menu/proyectos');

    } catch (err) {
      console.error('❌ Error completo al crear proyecto:', err);
      setError(err.message || 'Error al crear el proyecto');
    } finally {
      setCargando(false);
    }
  };

  // ============================
  // VISTA DE CARGA
  // ============================
  if (cargando) {
    return <Cargando message="Registrando proyecto en Fuseki..." progress={progress} />;
  }

  // ============================
  // RENDER PRINCIPAL
  // ============================
  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', px: 4, pb: 4 }} component="form" onSubmit={manejarEnvio}>
      <Typography variant="h4" mb={2}>Agregar Proyecto</Typography>
      
      {/* Información del docente actual */}
      {datosDocente && (
        <Box sx={{ mb: 3, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
          <Typography variant="h6" color="primary">
            Docente Responsable
          </Typography>
          <Typography>
            {datosDocente.nombres} {datosDocente.apellidos} - {usuarioActual?.email}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            (El proyecto será registrado bajo su responsabilidad como docente)
          </Typography>
        </Box>
      )}
      
      {error && (
        <Typography color="error" mb={2} sx={{ p: 2, backgroundColor: '#ffebee', borderRadius: 1 }}>
          {error}
        </Typography>
      )}
      
      <Stack spacing={3}>
        {/* TÍTULO */}
        <TextField 
          label="Título *" 
          name="titulo" 
          value={formulario.titulo} 
          onChange={manejarCambioFormulario} 
          required 
          fullWidth 
        />
        
        {/* ÁREA */}
        <TextField 
          label="Área *" 
          name="area" 
          value={formulario.area} 
          onChange={manejarCambioFormulario} 
          required 
          fullWidth 
        />
        
        {/* PRESUPUESTO */}
        <TextField 
          label="Presupuesto *" 
          name="presupuesto" 
          type="number" 
          value={formulario.presupuesto} 
          onChange={manejarCambioFormulario} 
          required 
          fullWidth 
          inputProps={{ min: 0, step: 0.01 }}
        />

        {/* FECHAS DEL PROYECTO */}
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField 
            label="Fecha Inicio del Proyecto *" 
            name="fechaInicio" 
            type="date" 
            InputLabelProps={{ shrink: true }} 
            value={formulario.fechaInicio} 
            onChange={(e) => manejarCambioFechaInicioProyecto(e.target.value)} 
            required 
            fullWidth 
          />
          <TextField 
            label="Fecha Fin del Proyecto *" 
            name="fechaFin" 
            type="date" 
            InputLabelProps={{ shrink: true }} 
            value={formulario.fechaFin} 
            onChange={manejarCambioFormulario} 
            required 
            fullWidth 
            inputProps={{ 
              min: obtenerFechaMinima(formulario.fechaInicio) 
            }}
            error={formulario.fechaInicio && formulario.fechaFin && new Date(formulario.fechaFin) < new Date(formulario.fechaInicio)}
            helperText={
              formulario.fechaInicio && formulario.fechaFin && new Date(formulario.fechaFin) < new Date(formulario.fechaInicio) 
                ? 'La fecha fin debe ser posterior a la fecha inicio' 
                : ''
            }
          />
        </Box>
        
        {/* OBSERVACIONES */}
        <TextField 
          label="Observaciones" 
          name="observaciones" 
          value={formulario.observaciones} 
          onChange={manejarCambioFormulario} 
          multiline 
          rows={3} 
          fullWidth 
        />

        {/* INSTITUCIÓN */}
        <FormControl fullWidth required>
          <InputLabel>Institución *</InputLabel>
          <Select 
            name="institucion_id" 
            value={formulario.institucion_id} 
            onChange={manejarCambioFormulario} 
            label="Institución *"
          >
            {instituciones.map(inst => (
              <MenuItem key={inst.id} value={inst.id}>
                {inst.nombre}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* INTEGRANTES */}
        <Autocomplete
          multiple
          options={personas}
          disableCloseOnSelect
          getOptionLabel={opt => `${opt.nombres} ${opt.apellidos} — ${opt.identificacion}`}
          filterSelectedOptions
          onChange={(e, value) => reiniciarFormulario({ ...formulario, integrantes: value.map(o => o.id) })}
          renderOption={(props, opt, { selected }) => (
            <li {...props}>
              <Checkbox checked={selected} />
              <ListItemText 
                primary={`${opt.nombres} ${opt.apellidos}`}
                secondary={opt.identificacion}
              />
            </li>
          )}
          renderInput={params => (
            <TextField 
              {...params} 
              label="Integrantes (Estudiantes)" 
              placeholder="Buscar y seleccionar estudiantes integrantes..." 
            />
          )}
          value={personas.filter(p => formulario.integrantes.includes(p.id))}
        />

        {/* OBJETIVOS Y CRONOGRAMA */}
        <Box>
          <Typography variant="h6" gutterBottom>
            Objetivos y Cronograma
          </Typography>
          
          {formulario.objetivos.map((obj, idx) => (
            <Box 
              key={idx} 
              sx={{ 
                display: 'grid', 
                gridTemplateColumns: '2fr 1fr 1fr auto', 
                gap: 2, 
                mb: 2,
                alignItems: 'start'
              }}
            >
              <TextField 
                label={`Objetivo ${idx + 1} *`} 
                value={obj.descripcion} 
                onChange={e => manejarCambioObjetivo(idx, 'descripcion', e.target.value)} 
                required 
                fullWidth 
                multiline
                rows={2}
              />
              <TextField 
                label="Fecha Inicio *" 
                type="date" 
                InputLabelProps={{ shrink: true }} 
                value={obj.fechaInicio} 
                onChange={e => manejarCambioFechaInicioObjetivo(idx, e.target.value)} 
                required 
                fullWidth
              />
              <TextField 
                label="Fecha Fin *" 
                type="date" 
                InputLabelProps={{ shrink: true }} 
                value={obj.fechaFin} 
                onChange={e => manejarCambioObjetivo(idx, 'fechaFin', e.target.value)} 
                required 
                fullWidth
                inputProps={{ 
                  min: obtenerFechaMinima(obj.fechaInicio) 
                }}
                error={obj.fechaInicio && obj.fechaFin && new Date(obj.fechaFin) < new Date(obj.fechaInicio)}
                helperText={
                  obj.fechaInicio && obj.fechaFin && new Date(obj.fechaFin) < new Date(obj.fechaInicio) 
                    ? 'La fecha fin debe ser posterior a la fecha inicio' 
                    : ''
                }
              />
              {formulario.objetivos.length > 1 && (
                <IconButton 
                  onClick={() => manejarEliminarObjetivo(idx)} 
                  color="error"
                  sx={{ mt: 1 }}
                >
                  <DeleteIcon />
                </IconButton>
              )}
            </Box>
          ))}
          
          <BotonGenerico 
            variant="outlined" 
            startIcon={<AddIcon />} 
            onClick={manejarAgregarObjetivo}
            sx={{ mt: 1 }}
          >
            Agregar Objetivo
          </BotonGenerico>
        </Box>

        {/* BOTÓN DE ENVÍO */}
        <BotonGenerico 
          type="submit" 
          loading={cargando} 
          fullWidth 
          size="large"
          sx={{ mt: 2 }}
        >
          Crear Proyecto
        </BotonGenerico>
      </Stack>
    </Box>
  );
}
