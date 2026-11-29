// deps

    // locals
    import getPackageManagerByName from "./tools/getPackageManagerByName";
    import hasBuildScripts from "./tools/hasBuildScripts";
    import cmd from "../cmd";

// types & interfaces

    // locals
    import type { HasBuildScripts } from "./tools/hasBuildScripts";
    import type { PackageManagerName } from "./tools/getPackageManagerByName";

// module

export default async function packagesBuild (directory: string): Promise<void> {

    const packageManagerName: PackageManagerName = await getPackageManagerByName();

    return hasBuildScripts(directory).then((buildScripts: HasBuildScripts): Promise<void> => {

        if (buildScripts.buildBack) {

            return cmd(directory, packageManagerName, [
                "run",
                "build-back"
            ]);

        }

        if (buildScripts.build) {

            return cmd(directory, packageManagerName, [
                "run",
                "build"
            ]);

        }

        // no need to build
        return Promise.resolve();

    });

}
