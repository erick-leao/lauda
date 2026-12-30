// Espera até f() valer, por no máximo 8 segundos: o disco de uma máquina ocupada demora mais que uma espera fixa.
// Não conseguir ler o arquivo conta como "ainda não".
const espera = t => new Promise(r => setTimeout(r, t));
module.exports = async f => { for (let i = 0; i < 80; i++) { try { const v = await f(); if (v) return v; } catch { } await espera(100); } return false; };
