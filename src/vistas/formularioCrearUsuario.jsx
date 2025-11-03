import React from 'react';
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import { FormularioGenerico } from '../componentes/ui';
import { useCamposFormulario } from '../hook/useCamposFormulario';
import { adminSupabase } from '../servicios/clienteAdminSupabase';
import { publicSupabase } from '../servicios/clientePublicoSupabase';
import { traducirError } from '../utilidades/erroresAutentificacion';

// Componente para crear un nuevo usuario con roles y datos asociados
export default function FormularioCrearUsuario({ abierto, alCerrar, alUsuarioCreado }) {
  // Hook personalizado para manejar estado de campos del formulario
  const [formulario, manejarCambio, reiniciar] = useCamposFormulario({
    correo: '',               // Email del usuario
    identificacion: '',       // Documento de identidad
    nombres: '',              // Nombres de la persona
    apellidos: '',            // Apellidos de la persona
    rol: '',                  // Rol: estudiante, docente o coordinador
    grado: ''                 // Grado escolar (solo para estudiantes)
  });
  // Indicador de carga durante operaciones asíncronas
  const [cargando, setCargando] = React.useState(false);
  // Mensaje de error para mostrar validaciones o fallos de servidor
  const [error, setError] = React.useState('');

  // Función para manejar el envío del formulario
  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError(''); // Resetear mensaje de error

    // Validación previa: verificar que la identificación no exista en personas
    const { data: existentes, error: errorFetch } = await publicSupabase
      .from('persona')
      .select('id')
      .eq('identificacion', formulario.identificacion)
      .limit(1);

    if (errorFetch) {
      setError('Error al verificar la identificación.');
      return;
    }
    if (existentes && existentes.length) {
      setError('El número de identificación ya está registrado.');
      return;
    }

    setCargando(true);
    try {
      // 1) Crear usuario en Auth de Supabase con contraseña por defecto
      const { data: nuevoAuth, error: errorAuth } = await adminSupabase.auth.admin.createUser({
        email: formulario.correo,
        password: formulario.identificacion,
        options: { email_confirm: true } // Confirmar correo automáticamente
      });
      if (errorAuth) throw errorAuth;

      // 2) Forzar confirmación de correo en Auth
      const { error: errorConfirm } = await adminSupabase.auth.admin.updateUserById(
        nuevoAuth.user.id,
        { email_confirm: true }
      );
      if (errorConfirm) throw errorConfirm;

      // 3) Preparar parámetros para RPC que inserta datos en tablas relacionadas
      const parametrosRpc = {
        id_auth: nuevoAuth.user.id,
        correo: formulario.correo,
        identificacion: formulario.identificacion,
        nombres: formulario.nombres,
        apellidos: formulario.apellidos,
        rol: formulario.rol.toLowerCase(),
        // Incluir grado si el rol es estudiante
        ...(formulario.rol === 'estudiante' && { grado: formulario.grado })
      };

      // Llamar a función remota para crear registros en 'persona' y 'usuario'
      const { error: errorRpc } = await adminSupabase.rpc('crear_nuevo_usuario', parametrosRpc);
      if (errorRpc) throw errorRpc;

      // Notificar al componente padre y reiniciar formulario
      alUsuarioCreado();
      reiniciar();
      alCerrar();
    } catch (err) {
      // Mostrar mensaje traducido de error
      setError(traducirError(err));
    } finally {
      setCargando(false); // Desactivar indicador de carga
    }
  };

  // Renderizar formulario genérico con campos específicos para usuario
  return (
    <FormularioGenerico
      open={abierto}                 // Control de visibilidad del diálogo
      title="Crear Usuario"          // Título en la cabecera
      error={error}                  // Mensaje de error a mostrar
      loading={cargando}             // Indicador de carga en botones
      onClose={() => {               // Al cerrar, reiniciar y ocultar
        reiniciar();
        alCerrar();
      }}
      onSubmit={manejarEnvio}        // Función de envío al confirmar
    >
      {/* Campo de correo electrónico */}
      <TextField
        label="Correo"
        name="correo"
        type="email"
        value={formulario.correo}
        onChange={manejarCambio}       // Actualiza formulario.correo
        required
        fullWidth
      />
      {/* Campo de identificación */}
      <TextField
        label="Identificación"
        name="identificacion"
        value={formulario.identificacion}
        onChange={manejarCambio}       // Actualiza formulario.identificacion
        required
        fullWidth
      />
      {/* Campo de nombres */}
      <TextField
        label="Nombres"
        name="nombres"
        value={formulario.nombres}
        onChange={manejarCambio}       // Actualiza formulario.nombres
        required
        fullWidth
      />
      {/* Campo de apellidos */}
      <TextField
        label="Apellidos"
        name="apellidos"
        value={formulario.apellidos}
        onChange={manejarCambio}       // Actualiza formulario.apellidos
        required
        fullWidth
      />

      {/* Selector de rol */}
      <FormControl fullWidth required>
        <InputLabel id="label-rol">Rol</InputLabel>
        <Select
          labelId="label-rol"
          id="rol"
          name="rol"
          value={formulario.rol}
          label="Rol"
          onChange={manejarCambio}       // Actualiza formulario.rol
        >
          <MenuItem value="" disabled>Seleccione un rol</MenuItem>
          {['estudiante', 'docente', 'coordinador'].map(r => (
            <MenuItem key={r} value={r}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Selector de grado, solo visible para estudiantes */}
      {formulario.rol === 'estudiante' && (
        <FormControl fullWidth required>
          <InputLabel id="label-grado">Grado</InputLabel>
          <Select
            labelId="label-grado"
            id="grado"
            name="grado"
            value={formulario.grado}
            label="Grado"
            onChange={manejarCambio}     // Actualiza formulario.grado
          >
            <MenuItem value="" disabled>Seleccione un grado</MenuItem>
            {['6', '7', '8', '9', '10', '11'].map(g => (
              <MenuItem key={g} value={`${g}°`}>
                {`${g}°`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
    </FormularioGenerico>
  );
}