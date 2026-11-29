// deps

    // natives
    const { strictEqual } = require("node:assert");
    const { mkdtemp, rm } = require("node:fs/promises");
    const { tmpdir } = require("node:os");
    const { join } = require("node:path");

    // locals
    const clearRequireCache = require(join(__dirname, "..", "lib", "src", "utils", "clearRequireCache.ts")).default;

// private

    function _seed (directory) {

        const inside = join(directory, "inside.js");
        const outside = join(directory, "..", "outside.js");

        require.cache[directory] = {
            "id": directory
        };
        require.cache[inside] = {
            "id": inside
        };
        require.cache[outside] = {
            "id": outside
        };

        return {
            "inside": inside,
            "outside": outside
        };

    }

// tests

describe("clearRequireCache", () => {

    it("should drop the directory key and the files inside it", () => {

        return mkdtemp(join(tmpdir(), "pluginsmanager-cache-")).then((directory) => {

            const paths = _seed(directory);

            clearRequireCache(directory);

            strictEqual(typeof require.cache[directory], "undefined");
            strictEqual(typeof require.cache[paths.inside], "undefined");
            strictEqual(typeof require.cache[paths.outside], "object");

            delete require.cache[paths.outside];

            return rm(directory, {
                "recursive": true,
                "force": true
            });

        });

    });

});
