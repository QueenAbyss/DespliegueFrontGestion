// Importamos la función createClient desde la librería oficial de Supabase.
// Similar al cliente público, pero esta instancia usa la clave de servicio para operaciones administrativas.
import { createClient } from '@supabase/supabase-js';

// Leemos las variables de entorno definidas en Vite para la configuración de administrador.
// VITE_SUPABASE_SERVICE_KEY: clave de servicio con permisos elevados (lectura/escritura avanzada).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_KEY;

// Creamos y exportamos una instancia de Supabase para uso administrativo.
// Esta instancia (adminSupabase) se utiliza en operaciones del lado del servidor donde no
// queremos mantener sesiones de usuario.
export const adminSupabase = createClient(
    supabaseUrl,         // URL de Supabase
    supabaseServiceKey,  // Clave de servicio para operaciones seguras
    {
        auth: {
            // persistSession: desactivado, ya que no necesitamos sesiones en este contexto
            persistSession: false
        }
    });
