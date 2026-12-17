/**
 * Exporta as variáveis de .cd/<ambiente>/values-<ambiente>.yaml para os
 * próximos passos de um workflow do GitHub Actions (via $GITHUB_ENV).
 *
 * Uso: node scripts/export-env.js <ambiente>
 */
const fs = require("fs");
const { loadEnvironmentVariables } = require("./lib/values");

const { variables } = loadEnvironmentVariables(
    process.argv[2],
    "node scripts/export-env.js dev"
);

const githubEnv = process.env.GITHUB_ENV;

if (!githubEnv) {
    console.error("❌ GITHUB_ENV não definido: este script é para uso no GitHub Actions.");
    process.exit(1);
}

fs.appendFileSync(
    githubEnv,
    Object.entries(variables).map(([name, value]) => `${name}=${value}\n`).join("")
);

console.log(`✅ Variáveis exportadas: ${Object.keys(variables).join(", ")}`);
