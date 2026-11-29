// deps

    // natives
    import { readFile } from "node:fs/promises";
    import { join } from "node:path";

// types & interfaces

    // locals
    export interface HasInstallScripts {
        "installDev": boolean;
        "installProd": boolean;
    }

// module

export default function hasInstallScripts (packageDirectory: string): Promise<HasInstallScripts> {

    return readFile(join(packageDirectory, "package.json"), "utf-8").then((content: string): HasInstallScripts => {

        const packageData: Record<string, unknown> = JSON.parse(content) as Record<string, unknown>;

        if ("object" !== typeof packageData.scripts || null === packageData.scripts) {

            return {
                "installDev": false,
                "installProd": false
            };

        }

        const scripts: Record<string, unknown> = packageData.scripts as Record<string, unknown>;

        return {
            "installDev": "string" === typeof scripts["install-dev"] && "" !== scripts["install-dev"].trim(),
            "installProd": "string" === typeof scripts["install-prod"] && "" !== scripts["install-prod"].trim()
        };

    });

}
