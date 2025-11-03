import SparqlClient from 'sparql-client-2';
import { urlBackend } from './src/config/envs';
const endpoint = `${urlBackend}/pgc_dataset/sparql`;
const client = new SparqlClient(endpoint, { updateEndpoint: endpoint });

async function probarConexion() {
  console.log("🚀 Intentando conectar con Fuseki en:", endpoint);

  const query = `
    PREFIX owl: <http://www.w3.org/2002/07/owl#>
    SELECT ?s WHERE { ?s a owl:Ontology }
    LIMIT 5
  `;

  try {
    console.log("📡 Enviando consulta SPARQL...");
    const result = await client.query(query).execute();

    console.log("✅ Conexión exitosa con Fuseki");
    console.log("Resultados recibidos:");
    console.log(JSON.stringify(result.results.bindings, null, 2));
  } catch (error) {
    console.error("❌ Error al conectar con Fuseki:");
    console.error(error);
  }
}

probarConexion();
