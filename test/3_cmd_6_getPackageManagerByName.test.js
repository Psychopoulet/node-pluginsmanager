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

    const VERSION_ERROR = "Failed to get package manager version";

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

    function _rejectVersion (err) {

        strictEqual(typeof err, "object", "generated error is not as expected");
        ok(err instanceof Error, "generated error is not as expected");
        strictEqual(err.message, VERSION_ERROR, "generated error message is not as expected");

    }

// tests

describe("cmd / getPackageManagerByName", () => {

    before(() => {
        _originalExec = childProcess.exec;
    });

    beforeEach(() => {

        delete globalThis.__pmMocks.getPackageManagerByName;
        childProcess.exec = _originalExec;

    });

    after(() => {

        delete globalThis.__pmMocks.getPackageManagerByName;
        childProcess.exec = _originalExec;

    });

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

    it("should reject when bun --version fails", () => {

        const calls = _mockExec({
            "bun --version": _fail(new Error("not found"))
        });

        return getPackageManagerByName().then(() => {
            throw new Error("tests does not generate error");
        }).catch((err) => {

            _rejectVersion(err);
            deepStrictEqual(calls, [ "bun --version" ]);

        });

    });

    it("should reject when bun --version writes to stderr", () => {

        const calls = _mockExec({
            "bun --version": _fail(null, "bun: command not found")
        });

        return getPackageManagerByName().then(() => {
            throw new Error("tests does not generate error");
        }).catch((err) => {

            _rejectVersion(err);
            deepStrictEqual(calls, [ "bun --version" ]);

        });

    });

    it("should probe again after a failed detection", () => {

        _mockExec({
            "bun --version": _fail(new Error("not found"))
        });

        return getPackageManagerByName().then(() => {
            throw new Error("tests does not generate error");
        }).catch((err) => {

            _rejectVersion(err);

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
