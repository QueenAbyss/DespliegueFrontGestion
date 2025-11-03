import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  TextField,
} from '@mui/material';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import FormularioCrearUsuario from './formularioCrearUsuario';
import FormularioEditarUsuario from './formularioEditarUsuario';
import { BotonGenerico, TablaGenerica } from '../componentes/ui';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';

const TablaUsuarios = () => {
  // Estado para almacenar la lista de usuarios obtenidos de la base de datos
  const [usuarios, setUsuarios] = useState([]);
  // Estado para indicar si los datos se están cargando
  const [cargando, setCargando] = useState(true);
  // Estado para almacenar cualquier error al obtener datos
  const [error, setError] = useState(null);
  // Estado para el término de búsqueda ingresado por el usuario
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  // Estado para mostrar u ocultar el formulario de creación de usuario
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  // Estado para almacenar el usuario que se está editando
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState(null);
  // Estado para almacenar el rol del usuario autenticado (p.ej. coordinador)
  const [rolUsuario, setRolUsuario] = useState(null);
  // Hook de React Router para navegar entre rutas
  const navegar = useNavigate();

  // Función para verificar si el usuario está autenticado y obtener su rol
  const verificarAuth = async () => {
    // Obtener datos del usuario autenticado desde Supabase
    const { data: { user } } = await publicSupabase.auth.getUser();
    // Si no hay usuario, redirigir a la página de login
    if (!user) return navegar('/');
    // Consultar la tabla "usuario" para obtener el rol del perfil actual
    const { data: perfil } = await publicSupabase
      .from('usuario')
      .select('rol')
      .eq('id', user.id)
      .single();
    // Guardar el rol en el estado
    setRolUsuario(perfil?.rol);
  };

  // Función para consultar y obtener la lista de usuarios desde Supabase
  const obtenerUsuarios = async () => {
    setCargando(true); // Activar indicador de carga
    const { data, error } = await publicSupabase
      .from('usuario')
      .select(`
        id,
        email,
        rol,
        estado,
        persona_id,
        persona:persona_id (nombres, apellidos)
      `);
    // Si ocurre un error, guardarlo
    if (error) setError(error.message);
    else {
      // Transformar los datos para ajustarlos a la forma esperada de la tabla
      setUsuarios(
        data.map(u => ({
          id: u.id,
          persona_id: u.persona_id,
          nombres: u.persona.nombres,
          apellidos: u.persona.apellidos,
          nombreCompleto: `${u.persona.nombres} ${u.persona.apellidos}`,
          correo: u.email,
          rol: u.rol,
          estado: u.estado,
        }))
      );
    }
    setCargando(false); // Desactivar indicador de carga
  };

  // useEffect para ejecutar la verificación de auth y obtener usuarios al montar el componente
  useEffect(() => {
    verificarAuth();
    obtenerUsuarios();
  }, []);

  // Función para cambiar el estado de un usuario (activo / inactivo)
  const cambiarEstado = async fila => {
    // Determinar el nuevo estado a partir del estado actual
    const nuevoEstado = fila.estado === 'activo' ? 'inactivo' : 'activo';
    // Confirmar con el usuario antes de cambiar
    if (!window.confirm(`¿Cambiar estado de "${fila.nombreCompleto}" a "${nuevoEstado}"?`)) return;
    // Actualizar el estado en la base de datos
    const { error } = await publicSupabase
      .from('usuario')
      .update({ estado: nuevoEstado })
      .eq('id', fila.id);
    // Manejar errores o recargar la lista
    if (error) alert('Error al cambiar estado: ' + error.message);
    else obtenerUsuarios();
  };

  // Función para preparar la edición de un usuario
  const manejarEdicion = (valor, fila) => {
    // Si se pasa fila, usarla; si no, buscarla en el estado usuarios
    const filaUsuario = fila ?? usuarios.find(u => u.id === valor);
    setUsuarioEnEdicion(filaUsuario); // Guardar el usuario en edición
  };

  // Definición de columnas para la tabla genérica
  const columnasTabla = [
    { field: 'nombreCompleto', headerName: 'Nombre completo' },
    { field: 'correo', headerName: 'Correo' },
    { field: 'rol', headerName: 'Rol' },
    {
      field: 'estado',
      headerName: 'Estado',
      render: (valor, fila) => (
        // Botón para mostrar y cambiar el estado, con color según el estado actual
        <BotonGenerico
          variant="outlined"
          color={valor === 'activo' ? 'success' : 'error'}
          size="small"
          onClick={() => cambiarEstado(fila)}
          sx={{ px: 2, py: 0.5, fontSize: '0.875rem' }}
        >
          {valor}
        </BotonGenerico>
      ),
    },
  ];

  // Definir acciones disponibles en la tabla según el rol de usuario
  const accionesTabla =
    rolUsuario === 'coordinador'
      ? [{ label: 'Editar', icon: <EditIcon />, handler: manejarEdicion }]
      : null;

  // Renderizado del componente
  return (
    <Box sx={{ p: 3, overflowX: 'auto' }}>

      {/* Sección de búsqueda y botón de agregar usuario */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexDirection: { xs: 'column', sm: 'row' } }}>
        <TextField
          label="Buscar usuario"
          value={terminoBusqueda}
          onChange={e => setTerminoBusqueda(e.target.value)}
          sx={{ flex: 1, maxWidth: 400 }}
        />
        {/* Mostrar botón para agregar solo si el rol es coordinador */}
        {rolUsuario === 'coordinador' && (
          <BotonGenerico startIcon={<AddIcon />} onClick={() => setMostrarFormulario(true)}>
            Agregar usuario
          </BotonGenerico>
        )}
      </Box>

      {/* Componente para crear un nuevo usuario */}
      <FormularioCrearUsuario
        abierto={mostrarFormulario}
        alCerrar={() => setMostrarFormulario(false)}
        alUsuarioCreado={() => {
          setMostrarFormulario(false);
          obtenerUsuarios(); // Refrescar lista tras creación
        }}
      />

      {/* Componente de tabla genérica con datos y acciones */}
      <TablaGenerica
        columns={columnasTabla}
        data={usuarios
          // Filtrar según término de búsqueda
          .filter(u =>
            Object.values(u).some(v =>
              v.toString().toLowerCase().includes(terminoBusqueda.toLowerCase())
            )
          )
          // Ordenar para mostrar primero activos
          .sort((a, b) => {
            if (a.estado === 'activo' && b.estado !== 'activo') return -1;
            if (a.estado !== 'activo' && b.estado === 'activo') return 1;
            return 0;
          })}
        loading={cargando}
        error={error}
        actions={accionesTabla}
      />

      {/* Componente para editar un usuario seleccionado */}
      {usuarioEnEdicion && (
        <FormularioEditarUsuario
          key={usuarioEnEdicion.id}
          abierto={!!usuarioEnEdicion}
          usuario={usuarioEnEdicion}
          alCerrar={() => setUsuarioEnEdicion(null)}
          alUsuarioActualizado={() => {
            setUsuarioEnEdicion(null);
            obtenerUsuarios(); // Refrescar lista tras actualización
          }}
        />
      )}
    </Box>
  );
};

export default TablaUsuarios;
