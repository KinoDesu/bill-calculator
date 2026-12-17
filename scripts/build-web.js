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

// Páginas em HTTPS não podem chamar APIs em HTTP: o navegador bloqueia ("Mixed Content").
const apiUrl = variables.EXPO_PUBLIC_API_BASE_URL;
const siteUrl = variables.EXPO_PUBLIC_APP_DEEP_LINK;

if (siteUrl.startsWith("https://") && apiUrl.startsWith("http://")) {
    console.warn(
        "\n⚠️  ATENÇÃO: o site será servido em HTTPS, mas API_BASE_URL é HTTP.\n" +
            "   O navegador vai bloquear as chamadas à API (Mixed Content).\n" +
            "   Use uma URL HTTPS para a API.\n"
    );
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

// Regras de rotas para hospedagem na Vercel (inofensivo em outros servidores).
fs.copyFileSync(path.resolve("web/vercel.json"), path.join(distPath, "vercel.json"));

console.log("\n📦 Empacotando...");

execSync(`tar -czf "${archivePath}" -C "${distPath}" .`, { stdio: "inherit" });

const sizeMb = (fs.statSync(archivePath).size / 1024 / 1024).toFixed(1);

console.log(`\n✅ Pronto: ${archivePath} (${sizeMb} MB)`);
console.log("\nPara levar ao servidor:");
console.log(`   scp web-${environment}.tar.gz <usuario>@<host>:/tmp/`);
console.log("   ssh <usuario>@<host> 'mkdir -p /var/www/calculaconta && \\");
console.log(`     tar -xzf /tmp/web-${environment}.tar.gz -C /var/www/calculaconta'`);
console.log("\nDetalhes de servidor (rotas, CORS): docs/conceito.md, seção 6.");
