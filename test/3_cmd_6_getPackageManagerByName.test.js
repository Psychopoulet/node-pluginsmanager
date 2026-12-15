// deps

    // natives
    const { deepStrictEqual, ok, strictEqual } = require("node:assert");
    const childProcess = require("node:child_process");
    const { join } = require("node:path");

    // locals
    const { "default": getPackageManagerByName } = require(join(
        __dirname,
        "..",
        "lib",
        "src",
        "cmd",
        "packages",
        "tools",
        "getPackageManagerByName.ts"
    ));

// private

    const NOT_FOUND_ERROR = "No package manager found";

    let _originalExec = null;

    function _ok (stdout) {

        return {
            "error": null,
            "stdout": stdout,
            "stderr": ""
        };

    }

    function _fail (error, stderr) {

        return {
            "error": error,
            "stdout": "",
            "stderr": stderr || ""
        };

    }

    function _mockExec (results) {

        const calls = [];

        childProcess.exec = (command, callback) => {

            calls.push(command);

            const result = results[command] || _fail(new Error("unexpected " + command));

            callback(result.error, result.stdout, result.stderr);

        };

        return calls;

    }

    function _rejectNotFound (err) {

        strictEqual(typeof err, "object", "generated error is not as expected");
        ok(err instanceof Error, "generated error is not as expected");
        strictEqual(err.message, NOT_FOUND_ERROR, "generated error message is not as expected");

    }

    function _installHooks () {

        beforeAll(() => {
            _originalExec = childProcess.exec;
        });

        beforeEach(() => {

            delete globalThis.__pmMocks.getPackageManagerByName;
            childProcess.exec = _originalExec;

        });

        afterAll(() => {

            delete globalThis.__pmMocks.getPackageManagerByName;
            childProcess.exec = _originalExec;

        });

    }

// tests

describe("cmd / getPackageManagerByName", () => {

    _installHooks();

    it("should return bun and probe again on the next call", () => {

        const calls = _mockExec({
            "bun --version": _ok("  1.4.5 \n")
        });

        return getPackageManagerByName().then((name) => {

            strictEqual(name, "bun");
            deepStrictEqual(calls, [ "bun --version" ]);

            return getPackageManagerByName();

        }).then((name) => {

            strictEqual(name, "bun");
            deepStrictEqual(calls, [
                "bun --version",
                "bun --version"
            ]);

        });

    });

    it("should start a detection for each call", () => {

        const callbacks = [];

        childProcess.exec = (command, callback) => {

            strictEqual(command, "bun --version");
            callbacks.push(callback);

        };

        const first = getPackageManagerByName();
        const second = getPackageManagerByName();

        ok(first !== second, "both calls returned the same promise");
        strictEqual(callbacks.length, 2, "version was not probed for each call");

        callbacks.forEach((callback) => {
            callback(null, "1.4.5\n", "");
        });

        return Promise.all([ first, second ]).then((names) => {
            deepStrictEqual(names, [ "bun", "bun" ]);
        });

    });

});

describe("cmd / getPackageManagerByName / fallback", () => {

    _installHooks();

    it("should return pnpn when bun is missing", () => {

        const calls = _mockExec({
            "bun --version": _fail(new Error("not found")),
            "pnpn --version": _ok("  9.15.0 \n")
        });

        return getPackageManagerByName().then((name) => {

            strictEqual(name, "pnpn");
            deepStrictEqual(calls, [
                "bun --version",
                "pnpn --version"
            ]);

        });

    });

    it("should return yarn when bun and pnpn are missing", () => {

        const calls = _mockExec({
            "bun --version": _fail(null, "bun: command not found"),
            "pnpn --version": _fail(new Error("not found")),
            "yarn --version": _ok("1.22.22\n")
        });

        return getPackageManagerByName().then((name) => {

            strictEqual(name, "yarn");
            deepStrictEqual(calls, [
                "bun --version",
                "pnpn --version",
                "yarn --version"
            ]);

        });

    });

    it("should return npm when bun, pnpn and yarn are missing", () => {

        const calls = _mockExec({
            "bun --version": _fail(new Error("not found")),
            "pnpn --version": _fail(null, "pnpn: command not found"),
            "yarn --version": _fail(new Error("not found")),
            "npm --version": _ok("10.9.2\n")
        });

        return getPackageManagerByName().then((name) => {

            strictEqual(name, "npm");
            deepStrictEqual(calls, [
                "bun --version",
                "pnpn --version",
                "yarn --version",
                "npm --version"
            ]);

        });

    });

    it("should reject when no package manager is found", () => {

        const calls = _mockExec({
            "bun --version": _fail(new Error("not found")),
            "pnpn --version": _fail(null, "pnpn: command not found"),
            "yarn --version": _fail(new Error("not found")),
            "npm --version": _fail(null, "npm: command not found")
        });

        return getPackageManagerByName().then(() => {
            throw new Error("tests does not generate error");
        }).catch((err) => {

            _rejectNotFound(err);
            deepStrictEqual(calls, [
                "bun --version",
                "pnpn --version",
                "yarn --version",
                "npm --version"
            ]);

        });

    });

    it("should probe again after a failed detection", () => {

        _mockExec({
            "bun --version": _fail(new Error("not found")),
            "pnpn --version": _fail(new Error("not found")),
            "yarn --version": _fail(new Error("not found")),
            "npm --version": _fail(new Error("not found"))
        });

        return getPackageManagerByName().then(() => {
            throw new Error("tests does not generate error");
        }).catch((err) => {

            _rejectNotFound(err);

            const calls = _mockExec({
                "bun --version": _ok("1.4.5\n")
            });

            return getPackageManagerByName().then((name) => {

                strictEqual(name, "bun");
                deepStrictEqual(calls, [ "bun --version" ]);

            });

        });

    });

});
