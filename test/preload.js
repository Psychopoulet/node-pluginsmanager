// deps

    // natives
    const childProcess = require("node:child_process");
    const { join } = require("node:path");

    // externals
    const { afterAll, beforeAll, mock } = require("bun:test");

// private

    function _delegate (namespace, name) {

        const original = namespace[name];
        let current = original;

        function wrapped (...args) {

            return current(...args);

        }

        Object.defineProperty(namespace, name, {
            "configurable": true,
            "enumerable": true,
            "get": () => {

                return wrapped;

            },
            "set": (value) => {

                current = value === wrapped ? original : value;

            }
        });

    }

    function _install (file, name, originalFn) {

        mock.module(file, () => {

            return {
                "__esModule": true,
                "default": (...args) => {

                    const current = globalThis.__pmMocks[name];

                    if ("undefined" !== typeof current) {
                        return current(...args);
                    }

                    return originalFn(...args);

                }
            };

        });

    }

// module

if ("undefined" === typeof globalThis.before) {

    globalThis.before = beforeAll;

}

if ("undefined" === typeof globalThis.after) {

    globalThis.after = afterAll;

}

// cmd.ts keeps the spawn it linked. Assignment in a test must update that function.
// getPackageManagerByName.ts keeps the exec it linked.
_delegate(childProcess, "spawn");
_delegate(childProcess, "exec");

const SRC = join(__dirname, "..", "lib", "src");
const CMD_FILE = join(SRC, "cmd", "cmd.ts");
const GET_LATEST_GITHUB_TAG_FILE = join(SRC, "utils", "getLatestGithubTag.ts");
const GET_PACKAGE_MANAGER_BY_NAME_FILE = join(SRC, "cmd", "packages", "tools", "getPackageManagerByName.ts");
const RMDIRP_FILE = join(SRC, "utils", "rmdirp.ts");
const IS_GIT_USED_FILE = join(SRC, "cmd", "isGitUsed.ts");
const GIT_INSTALL_FILE = join(SRC, "cmd", "git", "gitInstall.ts");
const GIT_UPDATE_FILE = join(SRC, "cmd", "git", "gitUpdate.ts");
const CMD = require(CMD_FILE).default;
const GET_LATEST_GITHUB_TAG = require(GET_LATEST_GITHUB_TAG_FILE).default;
const GET_PACKAGE_MANAGER_BY_NAME = require(GET_PACKAGE_MANAGER_BY_NAME_FILE).default;
const RMDIRP = require(RMDIRP_FILE).default;
const IS_GIT_USED = require(IS_GIT_USED_FILE).default;
const GIT_INSTALL = require(GIT_INSTALL_FILE).default;
const GIT_UPDATE = require(GIT_UPDATE_FILE).default;

globalThis.__pmMocks = {};
globalThis.__pmOriginals = {
    "rmdirp": RMDIRP
};

_install(CMD_FILE, "cmd", CMD);
_install(GET_LATEST_GITHUB_TAG_FILE, "getLatestGithubTag", GET_LATEST_GITHUB_TAG);
_install(GET_PACKAGE_MANAGER_BY_NAME_FILE, "getPackageManagerByName", GET_PACKAGE_MANAGER_BY_NAME);
_install(RMDIRP_FILE, "rmdirp", RMDIRP);
_install(IS_GIT_USED_FILE, "isGitUsed", IS_GIT_USED);
_install(GIT_INSTALL_FILE, "gitInstall", GIT_INSTALL);
_install(GIT_UPDATE_FILE, "gitUpdate", GIT_UPDATE);
