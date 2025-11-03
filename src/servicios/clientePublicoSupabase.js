// Archivo: src/lib/supabaseClient.js

// Importamos la función createClient desde la librería oficial de Supabase.
// Esta función nos permite inicializar un cliente que se conectará a nuestra instancia de Supabase.
import { createClient } from '@supabase/supabase-js';

// Leemos las variables de entorno definidas en Vite.
// VITE_SUPABASE_URL: la URL de nuestra base de datos Supabase.
// VITE_SUPABASE_ANON_KEY: clave pública (anónima) para autenticación.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Creamos y exportamos una instancia pública de Supabase.
// Esta instancia (publicSupabase) la usaremos en toda la aplicación para interactuar
// con la base de datos, autenticación y otros servicios de Supabase.
export const publicSupabase = createClient(
    supabaseUrl,         // URL de Supabase
    supabaseAnonKey,      // Clave pública de autenticación
    {
        auth: {
            // persistSession: guarda automáticamente la sesión del usuario en el almacenamiento local
            persistSession: true,

            // autoRefreshToken: renueva el token de acceso automáticamente antes de que expire
            autoRefreshToken: true,

            // detectSessionInUrl: evita que Supabase detecte parámetros de sesión en la URL
            // (útil si no usamos el flujo de OAuth que redirige con tokens en la URL)
            detectSessionInUrl: false
        }
    }
);
