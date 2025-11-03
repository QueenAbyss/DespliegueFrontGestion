/**
 * Mapeo de mensajes de error de autenticación de Supabase a mensajes en español.
 * Cada clave corresponde a un código o fragmento del mensaje en inglés,
 * y el valor es la traducción amigable en español.
 */
const mensajesDeErrorAutenticacion = {
  'invalid login credentials': 'El correo electrónico y/o contraseña son inválidos',
  'email not confirmed': 'Por favor confirma tu correo electrónico primero',
  'user already exists': 'El usuario ya existe',
  'weak password': 'La contraseña debe tener mínimo 6 caracteres',
  'User not allowed': 'No tiene permisos',
  'user with this email address has already been registered': 'Este correo ya está registrado'
};

/**
 *
 * @param {Object} error - Objeto de error retornado por Supabase.
 * @param {string} [error.code] - Cózzzzzzzzzzzdigo interno del error.
 * @param {string} error.message - Mensaje en inglés.
 *
 * @returns {string} Mensaje traducido o un mensaje por defecto si no se encuentra traducción.
 */

export const traducirError = (error) => {
  // Mensaje por defecto si no coincide ningún código o mensaje.
  const mensajePorDefecto = 'Ocurrió un error. Por favor, inténtalo de nuevo.';

  // 1) Intentamos buscar por código de error si existe.
  if (error.code && mensajesDeErrorAutenticacion[error.code]) {
    return mensajesDeErrorAutenticacion[error.code];
  }

  // 2) Si no hay código o no coincide, buscamos dentro del mensaje en inglés.
  // Convertimos el mensaje a minúsculas para comparación.
  const mensajeEnIngles = error.message.toLowerCase();
  const claveEncontrada = Object.keys(mensajesDeErrorAutenticacion).find(clave =>
    mensajeEnIngles.includes(clave)
  );

  // Si encontramos una clave en el mensaje, devolvemos la traducción.
  // Si no, devolvemos el mensaje por defecto.
  return claveEncontrada ? mensajesDeErrorAutenticacion[claveEncontrada] : mensajePorDefecto;
};