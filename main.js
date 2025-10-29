#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import fetch from "node-fetch";
import * as cheerio from "cheerio";

const server = new Server(
  {
    name: "magnolia-docs-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Definir las herramientas disponibles
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_magnolia_docs",
        description: "Busca en la documentación oficial de Magnolia CMS",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Término de búsqueda",
            },
          },
          required: ["query"],
        },
      },
    ],
  };
});

// Manejar las llamadas a las herramientas
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "search_magnolia_docs") {
    const query = request.params.arguments.query;

    try {
      // URL de búsqueda de Magnolia (ajusta según la estructura real)
      const searchUrl = `https://docs.magnolia-cms.com/search?q=${encodeURIComponent(
        query
      )}`;

      const response = await fetch(searchUrl);
      const html = await response.text();
      const $ = cheerio.load(html);

      // Extraer resultados (ajusta los selectores según el HTML real)
      const results = [];
      $(".search-result").each((i, elem) => {
        if (i < 5) {
          // Limitar a 5 resultados
          results.push({
            title: $(elem).find(".title").text().trim(),
            url: $(elem).find("a").attr("href"),
            snippet: $(elem).find(".snippet").text().trim(),
          });
        }
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error al buscar: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  throw new Error("Herramienta no encontrada");
});

// Iniciar el servidor
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Magnolia CMS MCP Server ejecutándose en stdio");
}

main().catch(console.error);
