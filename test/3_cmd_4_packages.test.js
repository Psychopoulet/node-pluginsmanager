// deps

    // natives
    const { deepStrictEqual, strictEqual } = require("node:assert");
    const { mkdir, mkdtemp, writeFile, rm } = require("node:fs/promises");
    const { homedir, tmpdir } = require("node:os");
    const { join } = require("node:path");

    // locals
    const PACKAGES_DIRECTORY = join(__dirname, "..", "lib", "src", "cmd", "packages");

        const install = require(join(PACKAGES_DIRECTORY, "install.ts"));
        const build = require(join(PACKAGES_DIRECTORY, "build.ts"));

// const

    const PLUGINS_DIRECTORY = join(homedir(), "node-pluginsmanager");

    const PACKAGE_MANAGERS = [
        "bun",
        "pnpn",
        "yarn",
        "npm"
    ];

    const INSTALL_DEV = [
        "install",
        "--omit=optional"
    ];
    const AUDIT_DEV = [
        "audit",
        "fix",
        "--omit=optional"
    ];
    const INSTALL_PROD = [
        "install",
        "--omit=dev",
        "--omit=optional"
    ];
    const AUDIT_PROD = [
        "audit",
        "fix",
        "--omit=dev",
        "--omit=optional"
    ];

// mock

    const packagesInstall = install.default;
    const packagesBuild = build.default;

// private

    function _run (packageJson, packageManagerName, invoke) {

        const calls = [];

        globalThis.__pmMocks.cmd = (directory, command, params) => {

            calls.push({
                "directory": directory,
                "command": command,
                "params": params
            });

            return Promise.resolve();

        };
        globalThis.__pmMocks.getPackageManagerByName = () => {
            return Promise.resolve(packageManagerName);
        };

        return mkdtemp(join(tmpdir(), "pluginsmanager-packages-")).then((directory) => {

            return writeFile(join(directory, "package.json"), JSON.stringify(packageJson), "utf-8").then(() => {
                return invoke(directory);
            }).then(() => {

                return calls.map((call) => {

                    strictEqual(call.directory, directory);
                    strictEqual(call.command, packageManagerName);

                    return call.params;

                });

            }).finally(() => {

                delete globalThis.__pmMocks.cmd;
                delete globalThis.__pmMocks.getPackageManagerByName;

                return rm(directory, {
                    "recursive": true,
                    "force": true
                });

            });

        });

    }

    function _expectAllManagers (packageJson, invoke, expected) {

        return PACKAGE_MANAGERS.reduce((chain, packageManagerName) => {

            return chain.then(() => {

                return _run(packageJson, packageManagerName, invoke).then((params) => {
                    deepStrictEqual(params, expected);
                });

            });

        }, Promise.resolve());

    }

    function _expectInstall (packageJson, isDev, expected) {

        return _expectAllManagers(packageJson, (directory) => {
            return packagesInstall(directory, isDev);
        }, expected);

    }

    function _expectBuild (packageJson, expected) {

        return _expectAllManagers(packageJson, (directory) => {
            return packagesBuild(directory);
        }, expected);

    }

    function _describeInstallBothScripts () {

        describe("both scripts", () => {

            const packageJson = {
                "scripts": {
                    "install-dev": "echo dev",
                    "install-prod": "echo prod"
                }
            };

            it("should run install-dev in dev mode", () => {
                return _expectInstall(packageJson, true, [ [ "run", "install-dev" ] ]);
            });

            it("should run install-prod otherwise", () => {
                return _expectInstall(packageJson, false, [ [ "run", "install-prod" ] ]);
            });

        });

    }

    function _describeInstallOneScript () {

        describe("one script", () => {

            it("should run install-dev in dev mode", () => {

                return _expectInstall({
                    "scripts": {
                        "install-dev": "echo dev"
                    }
                }, true, [ [ "run", "install-dev" ] ]);

            });

            it("should run install-prod otherwise", () => {

                return _expectInstall({
                    "scripts": {
                        "install-prod": "echo prod"
                    }
                }, false, [ [ "run", "install-prod" ] ]);

            });

            it("should install and audit fix in dev mode when install-dev is missing", () => {

                return _expectInstall({
                    "scripts": {
                        "install-prod": "echo prod"
                    }
                }, true, [
                    INSTALL_DEV,
                    AUDIT_DEV
                ]);

            });

            it("should install and audit fix otherwise when install-prod is missing", () => {

                return _expectInstall({
                    "scripts": {
                        "install-dev": "echo dev"
                    }
                }, false, [
                    INSTALL_PROD,
                    AUDIT_PROD
                ]);

            });

        });

    }

    function _describeInstallEmptyScript () {

        describe("empty script", () => {

            it("should install and audit fix in dev mode", () => {

                return _expectInstall({
                    "scripts": {
                        "install-dev": "",
                        "install-prod": "echo prod"
                    }
                }, true, [
                    INSTALL_DEV,
                    AUDIT_DEV
                ]);

            });

            it("should install and audit fix otherwise", () => {

                return _expectInstall({
                    "scripts": {
                        "install-dev": "echo dev",
                        "install-prod": "   "
                    }
                }, false, [
                    INSTALL_PROD,
                    AUDIT_PROD
                ]);

            });

        });

    }

    function _describeInstallNoScripts () {

        describe("no scripts object", () => {

            it("should install and audit fix in dev mode", () => {

                return _expectInstall({
                    "dependencies": {
                        "node-promfs": "3.6.2"
                    }
                }, true, [
                    INSTALL_DEV,
                    AUDIT_DEV
                ]);

            });

            it("should install and audit fix otherwise", () => {
                return _expectInstall({}, false, [
                    INSTALL_PROD,
                    AUDIT_PROD
                ]);
            });

            it("should install and audit fix when scripts is null", () => {

                return _expectInstall({
                    "scripts": null
                }, false, [
                    INSTALL_PROD,
                    AUDIT_PROD
                ]);

            });

        });

    }

// tests

describe("cmd / packages", () => {

    beforeAll(() => {

        return mkdir(PLUGINS_DIRECTORY, {
            "recursive": true
        }).then(() => {

            return writeFile(join(PLUGINS_DIRECTORY, "package.json"), JSON.stringify({
                "dependencies": {
                    "node-promfs": "3.6.2"
                }
            }), "utf-8");

        });

    });

    afterAll(() => {

        return rm(PLUGINS_DIRECTORY, {
            "recursive": true
        });

    });

    it("should test right install", () => {
        return packagesInstall(PLUGINS_DIRECTORY);
    });

});

describe("cmd / packages / packagesInstall", () => {

    _describeInstallBothScripts();
    _describeInstallOneScript();
    _describeInstallEmptyScript();
    _describeInstallNoScripts();

});

describe("cmd / packages / packagesBuild", () => {

    describe("both scripts", () => {

        it("should run build-back", () => {

            return _expectBuild({
                "scripts": {
                    "build-back": "echo back",
                    "build": "echo build"
                }
            }, [ [ "run", "build-back" ] ]);

        });

    });

    describe("one script", () => {

        it("should run build-back", () => {

            return _expectBuild({
                "scripts": {
                    "build-back": "echo back"
                }
            }, [ [ "run", "build-back" ] ]);

        });

        it("should run build", () => {

            return _expectBuild({
                "scripts": {
                    "build": "echo build"
                }
            }, [ [ "run", "build" ] ]);

        });

    });

    describe("empty script", () => {

        it("should run build when build-back is empty", () => {

            return _expectBuild({
                "scripts": {
                    "build-back": "   ",
                    "build": "echo build"
                }
            }, [ [ "run", "build" ] ]);

        });

        it("should skip the build when build is empty", () => {

            return _expectBuild({
                "scripts": {
                    "build": ""
                }
            }, []);

        });

    });

    describe("no scripts object", () => {

        it("should skip the build", () => {
            return _expectBuild({}, []);
        });

        it("should skip the build when scripts is null", () => {

            return _expectBuild({
                "scripts": null
            }, []);

        });

    });

});
