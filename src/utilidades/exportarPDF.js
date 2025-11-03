import pdfMake from 'pdfmake/build/pdfmake.min';
import pdfFuentes from 'pdfmake/build/vfs_fonts';

// Asignamos las fuentes virtuales de pdfMake
pdfMake.vfs = pdfFuentes.vfs;

/**
 * Genera y descarga un PDF con la información completa de un proyecto desde la ontología.
 * Adaptado para trabajar con datos de Fuseki en lugar de Supabase.
 *
 * @param {Object} proyecto - Objeto con datos del proyecto desde la ontología Fuseki
 */
export function exportarProyectoPDF(proyecto) {
    console.log("📄 Generando PDF con datos:", proyecto);

    // Validación de datos
    if (!proyecto) {
        console.error("❌ No hay datos del proyecto");
        return;
    }

    // Desestructuramos las propiedades del proyecto
    const {
        titulo = 'Sin título',
        area = 'Sin área',
        presupuesto = 0,
        observaciones = '',
        docente = 'Sin docente',
        fechaInicio = 'No especificada',
        fechaFin = 'No especificada',
        institucion = {},
        integrantes = [],
        objetivos = [],
        avances = []
    } = proyecto;

    // Construimos el contenido del PDF
    const contenido = [
        // Título principal
        { text: titulo, style: 'encabezado' },
        { text: '\n' },
        
        // Información básica
        { text: 'Información General', style: 'subencabezado' },
        { text: `Área: ${area}`, margin: [0, 5, 0, 2] },
        { 
            text: `Presupuesto: ${Number(presupuesto).toLocaleString('es-CO', { 
                style: 'currency', 
                currency: 'COP' 
            })}`,
            margin: [0, 0, 0, 2]
        },
        { text: `Institución: ${institucion?.nombre || 'Sin institución'}`, margin: [0, 0, 0, 2] },
        { text: `Docente: ${docente}`, margin: [0, 0, 0, 2] },
        { text: `Fecha de Inicio: ${fechaInicio}`, margin: [0, 0, 0, 2] },
        { text: `Fecha de Fin: ${fechaFin}`, margin: [0, 0, 0, 2] },
        { text: `Observaciones: ${observaciones || 'Ninguna'}`, margin: [0, 0, 0, 10] },
        
        // Sección de integrantes
        { text: 'Integrantes', style: 'subencabezado' },
        ...(integrantes.length > 0 
            ? integrantes.map(i => ({
                text: `• ${i.persona?.nombres || ''} ${i.persona?.apellidos || ''} ${
                    i.persona?.grado ? `— Grado: ${i.persona.grado}` : ''
                }`.trim(),
                margin: [0, 2, 0, 2]
            }))
            : [{ text: 'No hay integrantes registrados', italics: true, margin: [0, 5, 0, 10] }]
        ),
        { text: '\n' },
        
        // Sección de objetivos
        { text: 'Objetivos y Cronograma', style: 'subencabezado' },
        ...(objetivos.length > 0
            ? objetivos.flatMap(obj => [
                {
                    text: `${obj.descripcion}`,
                    margin: [0, 8, 0, 3],
                    bold: true,
                    fontSize: 12
                },
                {
                    text: `Cronograma: ${obj.cronograma || 'No especificado'}`,
                    margin: [10, 0, 0, 2],
                    italics: true
                },
                {
                    text: `Fecha Inicio: ${obj.fechaInicio || 'N/A'} | Fecha Fin: ${obj.fechaFin || 'N/A'}`,
                    margin: [10, 0, 0, 5],
                    fontSize: 10,
                    color: '#666666'
                }
            ])
            : [{ text: 'No hay objetivos registrados', italics: true, margin: [0, 5, 0, 10] }]
        ),
        { text: '\n' },
        
        // Sección de avances
        { text: 'Avances Registrados', style: 'subencabezado' },
        ...(avances.length > 0
            ? avances.flatMap(avance => [
                {
                    text: `${avance.descripcion}`,
                    margin: [0, 8, 0, 3],
                    bold: true,
                    fontSize: 12
                },
                {
                    text: `Fecha: ${avance.fecha || 'No especificada'}`,
                    margin: [10, 0, 0, 2],
                    fontSize: 10
                },
                {
                    text: `Estado: ${avance.estado || 'No especificado'}`,
                    margin: [10, 0, 0, 2],
                    fontSize: 10
                },
                {
                    text: `Progreso: ${avance.porcentaje || '0'}%`,
                    margin: [10, 0, 0, 2],
                    fontSize: 10,
                    color: '#2e7d32'
                },
                // Documentos asociados al avance (si existen)
                ...(avance.documentos && avance.documentos.length > 0
                    ? [
                        { text: 'Documentos:', margin: [10, 3, 0, 2], fontSize: 10, bold: true },
                        ...avance.documentos.map(doc => ({
                            text: `• ${doc.nombre || 'Documento'} (${doc.tipo || 'N/A'})`,
                            margin: [20, 0, 0, 2],
                            fontSize: 9,
                            color: '#1976d2',
                            ...(doc.url && { link: doc.url, decoration: 'underline' })
                        }))
                    ]
                    : []
                ),
                { text: '\n' }
            ])
            : [{ text: 'No hay avances registrados', italics: true, margin: [0, 5, 0, 10] }]
        ),
        
        // Pie de página con fecha de generación
        { text: '\n\n' },
        {
            text: `Documento generado el ${new Date().toLocaleDateString('es-CO')} a las ${new Date().toLocaleTimeString('es-CO')}`,
            fontSize: 9,
            italics: true,
            color: '#999999',
            alignment: 'center'
        }
    ];

    // Definición del documento con estilos
    const definicionDocumento = {
        content: contenido,
        styles: {
            encabezado: { 
                fontSize: 20, 
                bold: true, 
                margin: [0, 0, 0, 5],
                color: '#1976d2'
            },
            subencabezado: { 
                fontSize: 14, 
                bold: true, 
                margin: [0, 15, 0, 8],
                color: '#2e7d32'
            }
        },
        defaultStyle: { 
            fontSize: 11,
            lineHeight: 1.3
        },
        pageMargins: [40, 60, 40, 60]
    };

    try {
        // Generamos el nombre del archivo (sin espacios ni caracteres especiales)
        const nombreArchivo = `${titulo.replace(/[^a-zA-Z0-9]/g, '_')}_${
            new Date().toISOString().split('T')[0]
        }.pdf`;

        console.log("✅ Creando PDF:", nombreArchivo);

        // Creamos y descargamos el PDF
        pdfMake.createPdf(definicionDocumento).download(nombreArchivo);
        
        console.log("✅ PDF generado exitosamente");
    } catch (error) {
        console.error("❌ Error al generar PDF:", error);
        throw error;
    }
}