// A porta está ocupada? Portátil (também no Windows): tenta conectar em localhost.
//   node scripts/visual/portBusy.mjs <porta>   código 0 = livre, 1 = ocupada, 2 = uso errado
import { connect } from "node:net";
import { pathToFileURL } from "node:url";

/**
 * @param {number} port
 * @param {string} [host]
 * @returns {Promise<boolean>} true quando alguém atende na porta
 */
export function isPortBusy(port, host = "localhost") {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.setTimeout(1500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const port = Number(process.argv[2]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error("uso: node scripts/visual/portBusy.mjs <porta>");
    process.exit(2);
  }
  process.exit((await isPortBusy(port)) ? 1 : 0);
}
