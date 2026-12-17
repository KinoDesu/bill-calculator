const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { loadEnvironmentVariables } = require("./lib/values");

/**
 * Gera o APK (EAS Build, perfil "preview") com as variáveis de um ambiente.
 *
 * Uso:   npm run build:apk -- dev
 *
 * Variáveis de ambiente opcionais:
 *   EAS_BUILD_EXTRA_ARGS  argumentos extras para o `eas build`
 *                         (ex.: "--non-interactive --no-wait" no CI)
 */

const PROFILE = "preview";

const { variables: environmentVariables } = loadEnvironmentVariables(
    process.argv[2],
    "npm run build:apk -- dev"
);

// ------------------------------------------------------------------
// As variáveis precisam chegar ao build, que roda na nuvem do EAS.
// Um .env local pode não ser enviado, então elas também são gravadas
// (temporariamente) no `env` do perfil em eas.json, que é lido pelo EAS.
// Os dois arquivos são restaurados ao final, mesmo em caso de erro.
// ------------------------------------------------------------------

const envPath = path.resolve(".env");
const easJsonPath = path.resolve("eas.json");

const originalEnv = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, "utf8")
    : null;
const originalEasJson = fs.readFileSync(easJsonPath, "utf8");

let restored = false;

function restore() {
    if (restored) {
        return;
    }

    restored = true;

    fs.writeFileSync(easJsonPath, originalEasJson);

    if (originalEnv === null) {
        if (fs.existsSync(envPath)) {
            fs.unlinkSync(envPath);
        }
    } else {
        fs.writeFileSync(envPath, originalEnv);
    }

    console.log("\n🧹 .env e eas.json restaurados.");
}

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
        restore();
        process.exit(1);
    });
}

const easJson = JSON.parse(originalEasJson);

if (!easJson.build?.[PROFILE]) {
    console.error(`❌ Perfil "${PROFILE}" não encontrado em eas.json.`);
    process.exit(1);
}

easJson.build[PROFILE].env = {
    ...easJson.build[PROFILE].env,
    ...environmentVariables,
};

fs.writeFileSync(easJsonPath, JSON.stringify(easJson, null, 2) + "\n");

fs.writeFileSync(
    envPath,
    Object.entries(environmentVariables)
        .map(([name, value]) => `${name}=${value}`)
        .join("\n") + "\n"
);

console.log("\n🔧 Variáveis enviadas ao build:");

for (const [name, value] of Object.entries(environmentVariables)) {
    console.log(`   ${name}=${value}`);
}

const extraArgs = process.env.EAS_BUILD_EXTRA_ARGS?.trim() ?? "";
const command =
    `eas build --platform android --profile ${PROFILE} ${extraArgs}`.trim();

console.log(`\n🚀 Iniciando EAS Build: ${command}\n`);

try {
    execSync(command, { stdio: "inherit" });
    restore();
} catch (error) {
    restore();
    console.error(`\n❌ O EAS Build terminou com erro (código ${error.status ?? "?"}).`);
    process.exit(error.status ?? 1);
}
