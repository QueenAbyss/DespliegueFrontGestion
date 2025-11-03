import { useState, useCallback } from 'react';

/**
 * Hook personalizado: useCamposFormulario
 *
 * Resumen:
 * Los hooks en React son funciones que permiten "enganchar" características de React.
 * Con un hook personalizado podemos extraer y reutilizar lógica de formularios de forma sencilla.
 * 
 * sirve para gestionar el estado del formulario y su comportamiento. Los hooks, como useState y useRef, 
 * facilitan la creación de formularios funcionales, controlando la interacción del usuario, los datos ingresados, 
 * y el envío del formulario
 *
 * - Evita duplicación de código al manejar formularios en varios componentes.
 * - Facilita la lectura y mantenimiento al centralizar la lógica de estado y eventos.
 */

export function useCamposFormulario(initial) {
    // values: objeto que almacena los valores actuales de cada campo del formulario.
    // setValues: función para actualizar dichos valores.
    const [values, setValues] = useState(initial);

    /**
     * handleChange: listener para cambios en los inputs.
     * Actualiza el estado en función del name y value del elemento.
     * @param {Event} e - Evento de cambio del input.
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setValues((v) => ({ ...v, [name]: value }));
    };

    /**
     * reset: reinicia o sobrescribe los valores del formulario.
     * Si se pasan newValues, los establece; si no, vuelve al estado inicial.
     * useCallback evita recrear la función en cada render.
     * Dependencias vacías para que initial no se recalule aquí.
     */
    const reset = useCallback((newValues) => {
        setValues(newValues || initial);
    }, []);

    // Retornamos un array con:
    // [0] values: valores del formulario.
    // [1] handleChange: función para enlazar a inputs.
    // [2] reset: función para reiniciar o establecer nuevos valores.
    return [values, handleChange, reset];
}