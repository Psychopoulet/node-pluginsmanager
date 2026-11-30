// deps

    // natives
    import { readFile } from "node:fs/promises";
    import { join } from "node:path";

// types & interfaces

    // locals
    export interface HasBuildScripts {
        "buildBack": boolean;
        "build": boolean;
    }

// module

export default function hasBuildScripts (packageDirectory: string): Promise<HasBuildScripts> {

    return readFile(join(packageDirectory, "package.json"), "utf-8").then((content: string): HasBuildScripts => {

        const packageData: Record<string, unknown> = JSON.parse(content) as Record<string, unknown>;

        if ("object" !== typeof packageData.scripts || null === packageData.scripts) {

            return {
                "buildBack": false,
                "build": false
            };

        }

        const scripts: Record<string, unknown> = packageData.scripts as Record<string, unknown>;

        return {
            "buildBack": "string" === typeof scripts["build-back"] && "" !== scripts["build-back"].trim(),
            "build": "string" === typeof scripts.build && "" !== scripts.build.trim()
        };

    });

}
