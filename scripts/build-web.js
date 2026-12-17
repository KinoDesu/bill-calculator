const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { loadEnvironmentVariables } = require("./lib/values");

/**
 * Gera a versão web (site estático) com as variáveis de um ambiente e
 * empacota o resultado em web-<ambiente>.tar.gz, pronto para levar ao servidor.
 *
 * Uso:   npm run build:web -- dev-web
 */

const environment = process.argv[2];

const { variables } = loadEnvironmentVariables(
    environment,
    "npm run build:web -- dev-web"
);

console.log("\n🔧 Variáveis incluídas no site:");

for (const [name, value] of Object.entries(variables)) {
    console.log(`   ${name}=${value}`);
}

const distPath = path.resolve("dist");
const archivePath = path.resolve(`web-${environment}.tar.gz`);

fs.rmSync(distPath, { recursive: true, force: true });
fs.rmSync(archivePath, { force: true });

// As variáveis vão pelo ambiente do processo, que tem prioridade sobre qualquer
// .env local. `--clear` evita reaproveitar um cache gerado com outros valores.
console.log("\n🌐 Gerando o site (expo export --platform web)...\n");

execSync("npx expo export --platform web --clear", {
    stdio: "inherit",
    env: { ...process.env, ...variables },
});

if (!fs.existsSync(path.join(distPath, "index.html"))) {
    console.error("❌ O build terminou sem gerar dist/index.html.");
    process.exit(1);
}

console.log("\n📦 Empacotando...");

execSync(`tar -czf "${archivePath}" -C "${distPath}" .`, { stdio: "inherit" });

const sizeMb = (fs.statSync(archivePath).size / 1024 / 1024).toFixed(1);

console.log(`\n✅ Pronto: ${archivePath} (${sizeMb} MB)`);
console.log("\nPara levar ao servidor:");
console.log(`   scp web-${environment}.tar.gz <usuario>@<host>:/tmp/`);
console.log("   ssh <usuario>@<host> 'mkdir -p /var/www/calculaconta && \\");
console.log(`     tar -xzf /tmp/web-${environment}.tar.gz -C /var/www/calculaconta'`);
console.log("\nDetalhes de servidor (rotas, CORS): docs/conceito.md, seção 6.");
