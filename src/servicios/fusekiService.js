import SparqlClient from 'sparql-client-2';
import { urlBackend } from './src/config/envs';

const endpoint =`${urlBackend}/pgc_dataset/update`;
const client = new SparqlClient(endpoint, {
  updateEndpoint: endpoint,
  headers: {
    'Content-Type': 'application/sparql-update',
    'Accept': 'application/json'
  }
});
const BASE_URI = 'http://example.org/pgc#';

// Función para escapar caracteres especiales MEJORADA
const escaparParaSPARQL = (texto) => {
  if (!texto) return '';
  return texto
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/\$/g, '\\$')
    .replace(/\//g, '\\/');
};

// Inserta un nuevo proyecto con sus objetivos e integrantes - VERSIÓN COMPLETAMENTE CORREGIDA
export async function insertarProyectoOntologia(formulario, user, instituciones, personas) {
  const projectId = `Proyecto_${Date.now()}`;
  const projectURI = `<${BASE_URI}${projectId}>`;

  // Obtener datos de institución e integrantes
  const institucionSeleccionada = instituciones.find(inst => inst.id === formulario.institucion_id);
  const integrantesSeleccionados = personas.filter(p => formulario.integrantes.includes(p.id));

  if (!institucionSeleccionada) {
    throw new Error('Institución no encontrada');
  }

  // Construir SPARQL INSERT completo CORREGIDO
  let sparqlParts = [];

  // 1. PROYECTO PRINCIPAL - CORREGIDO
  sparqlParts.push(`
    ${projectURI} a :Proyecto ;
      :titulo "${escaparParaSPARQL(formulario.titulo)}" ;
      :area "${escaparParaSPARQL(formulario.area)}" ;
      :presupuesto "${parseFloat(formulario.presupuesto)}"^^xsd:decimal ;
      :observaciones "${escaparParaSPARQL(formulario.observaciones)}" ;
      :docente "${escaparParaSPARQL(formulario.docente)}" ;
      :fechaInicio "${formulario.fechaInicio}"^^xsd:date ;
      :fechaFin "${formulario.fechaFin}"^^xsd:date ;
      :fechaCreacion "${new Date().toISOString()}"^^xsd:dateTime ;
      :creadoPor <${BASE_URI}Usuario_${user.id}> .
  `);

  // 2. INSTITUCIÓN - CORREGIDO
  const institucionURI = `<${BASE_URI}Institucion_${formulario.institucion_id}>`;
  sparqlParts.push(`
    ${institucionURI} a :Institucion ;
      rdfs:label "${escaparParaSPARQL(institucionSeleccionada.nombre)}"@es ;
      :nombreInstitucion "${escaparParaSPARQL(institucionSeleccionada.nombre)}" .
    
    ${projectURI} :perteneceA ${institucionURI} .
  `);

  // 3. INTEGRANTES - CORREGIDO
  integrantesSeleccionados.forEach((persona, index) => {
    const personaURI = `<${BASE_URI}Persona_${persona.id}>`;
    sparqlParts.push(`
      ${personaURI} a :Person ;
        :fullName "${escaparParaSPARQL(`${persona.nombres} ${persona.apellidos}`)}" ;
        :email "${persona.id}@example.org" .
      
      ${projectURI} :tieneIntegrante ${personaURI} .
    `);
  });

  // 4. OBJETIVOS - COMPLETAMENTE CORREGIDO
  formulario.objetivos.forEach((obj, i) => {
    const objId = `Objetivo_${Date.now()}_${i}`;
    const objURI = `<${BASE_URI}${objId}>`;
    
    sparqlParts.push(`
      ${objURI} a :Objetivo ;
        :descripcion "${escaparParaSPARQL(obj.descripcion)}" ;
        :fechaInicioObjetivo "${obj.fechaInicio}"^^xsd:date ;
        :fechaFinObjetivo "${obj.fechaFin}"^^xsd:date .
      
      ${projectURI} :tieneObjetivo ${objURI} .
    `);
  });

  // 5. USUARIO CREADOR
  const usuarioURI = `<${BASE_URI}Usuario_${user.id}>`;
  sparqlParts.push(`
    ${usuarioURI} a :User ;
      :fullName "${user.email}" ;
      :email "${user.email}" ;
      :supabaseId "${user.id}" .
  `);

  // SPARQL FINAL COMPLETAMENTE CORREGIDO
  const insert = `
    PREFIX : <${BASE_URI}>
    PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
    PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
    PREFIX owl: <http://www.w3.org/2002/07/owl#>
    PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

    INSERT DATA {
      ${sparqlParts.join('\n')}
    }
  `;
  
  console.log("=== SPARQL INSERT CORREGIDO ===");
  console.log(insert);
  console.log("===============================");
  
  try {
    const result = await client.query(insert).execute();
    console.log("✅ Proyecto agregado correctamente a la ontología");
    console.log("Resultado:", result);
    return true;
  } catch (error) {
    console.error("❌ Error al insertar en Fuseki:", error);
    if (error.response) {
      console.error("Detalles del error:", await error.response.text());
    }
    throw error;
  }
}