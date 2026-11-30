// deps

    // natives
    import { exec } from "node:child_process";

// types & interfaces

    export type PackageManagerName = "bun" | "pnpn" | "yarn" | "npm";

// private

    // attributes
    let _packageManagerNamePromise: Promise<PackageManagerName> | null = null;

    // methods

    async function _getPackageManagerVersionByName (packageManagerName: PackageManagerName): Promise<string> {

        return new Promise((resolve: (value: string) => void, reject: (error: Error) => void): void => {

            exec(packageManagerName + " --version", (error: Error | null, stdout: string, stderr: string): void => {

                if (error || 0 < stderr.length) {
                    return reject(new Error("Failed to get package manager version"));
                }

                return resolve(stdout.trim());

            });

        });

    }

    async function _checkPackageManagerByName (packageManagerName: PackageManagerName): Promise<boolean> {

        return _getPackageManagerVersionByName(packageManagerName).then((): boolean => {
            return true;
        }).catch((): boolean => {
            return false;
        });

    }

    async function _resolvePackageManagerName (): Promise<PackageManagerName> {

        if (await _checkPackageManagerByName("bun")) {
            return "bun";
        }

        if (await _checkPackageManagerByName("pnpn")) {
            return "pnpn";
        }

        if (await _checkPackageManagerByName("yarn")) {
            return "yarn";
        }

        if (await _checkPackageManagerByName("npm")) {
            return "npm";
        }

        throw new Error("No package manager found");

    }

// module

export default function getPackageManagerByName (): Promise<PackageManagerName> {

    if ("string" === typeof _packageManagerNamePromise) {
        return _packageManagerNamePromise;
    }

    const packageManagerNamePromise: Promise<PackageManagerName> = _resolvePackageManagerName().catch((error: unknown): never => {

        _packageManagerNamePromise = null;

        throw error;

    });

    _packageManagerNamePromise = packageManagerNamePromise;

    return packageManagerNamePromise;

}
