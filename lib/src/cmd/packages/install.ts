// deps

    // locals
    import getPackageManagerByName from "./tools/getPackageManagerByName";
    import hasInstallScripts from "./tools/hasInstallScripts";
    import cmd from "../cmd";

// types & interfaces

    // locals
    import type { HasInstallScripts } from "./tools/hasInstallScripts";
    import type { PackageManagerName } from "./tools/getPackageManagerByName";

// module

export default async function packagesInstall (directory: string, isDev: boolean = false): Promise<void> {

    const packageManagerName: PackageManagerName = await getPackageManagerByName();

    return hasInstallScripts(directory).then((installScripts: HasInstallScripts): Promise<void> => {

        if (installScripts.installDev && isDev) {

            return cmd(directory, packageManagerName, [
                "run",
                "install-dev"
            ]);

        }

        if (installScripts.installProd && !isDev) {

            return cmd(directory, packageManagerName, [
                "run",
                "install-prod"
            ]);

        }

        const flags: string[] = isDev ? [ "--omit=optional" ] : [ "--omit=dev", "--omit=optional" ];

        return cmd(directory, packageManagerName, [
            "install",
            ...flags
        ]).then((): Promise<void> => {

            return cmd(directory, packageManagerName, [
                "audit",
                "fix",
                ...flags
            ]);

        });

    });

}
