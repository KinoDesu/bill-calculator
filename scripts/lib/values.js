const fs = require("fs");
const path = require("path");
const yaml = require("yaml");

const REQUIRED_VARIABLES = [
    "EXPO_PUBLIC_API_BASE_URL",
    "EXPO_PUBLIC_APP_DEEP_LINK",
];

function fail(message) {
    console.error(`❌ ${message}`);
    process.exit(1);
}

/**
 * Lê .cd/<ambiente>/values-<ambiente>.yaml e devolve as variáveis já com o
 * prefixo EXPO_PUBLIC_ (o único que o Expo inclui no app).
 */
function loadEnvironmentVariables(environment, usage) {
    if (!environment) {
        fail(`Informe o ambiente.\nExemplo: ${usage}`);
    }

    const valuesPath = path.resolve(
        `.cd/${environment}/values-${environment}.yaml`
    );

    if (!fs.existsSync(valuesPath)) {
        fail(`Arquivo não encontrado: ${valuesPath}`);
    }

    console.log(`📦 Ambiente: ${environment}`);
    console.log(`📄 Values: ${valuesPath}`);

    const values = yaml.parse(fs.readFileSync(valuesPath, "utf8"));

    if (!Array.isArray(values?.environment)) {
        fail("O arquivo values não possui uma propriedade 'environment' válida.");
    }

    const variables = Object.fromEntries(
        values.environment.map(({ name, value }) => [
            `EXPO_PUBLIC_${name}`,
            String(value),
        ])
    );

    const missing = REQUIRED_VARIABLES.filter((name) => !variables[name]);

    if (missing.length > 0) {
        fail(`Variáveis ausentes em ${valuesPath}: ${missing.join(", ")}`);
    }

    return { valuesPath, variables };
}

module.exports = { loadEnvironmentVariables };
