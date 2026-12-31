import { testeOffline } from './adaptador.js';
const r = await testeOffline();
console.log(JSON.stringify(r, null, 1));
if (!r.ok) process.exit(1);
