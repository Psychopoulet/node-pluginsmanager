// deps

    // natives
    const { ok, strictEqual } = require("node:assert");
    const { join } = require("node:path");

    // locals
    const PluginsManager = require(join(__dirname, "..", "lib", "src", "main.cts"));

// tests

describe("pluginsmanager / beforeInitAll", () => {

    const pluginsManager = new PluginsManager({
        "directory": join(__dirname, "plugins")
    });

    beforeAll(() => {
        return pluginsManager.loadAll();
    });

    afterAll(() => {

        return pluginsManager.releaseAll().then(() => {
            return pluginsManager.destroyAll();
        });

    });

    it("should test empty data", (done) => {

        pluginsManager.beforeInitAll().then(() => {
            done(new Error("There is no generated error"));
        }).catch((err) => {

            strictEqual(typeof err, "object", "Generated error is not as expected");
            ok(err instanceof ReferenceError, "Generated error is not as expected");

            done();

        });

    });

    it("should test wrong data", (done) => {

        pluginsManager.beforeInitAll(false).then(() => {
            done(new Error("There is no generated error"));
        }).catch((err) => {

            strictEqual(typeof err, "object", "Generated error is not as expected");
            ok(err instanceof TypeError, "Generated error is not as expected");

            done();

        });

    });

    it("should success on beforeInitAll call", () => {

        return pluginsManager.beforeInitAll(() => {
            // nothing to do here
        }).then(() => {
            return pluginsManager.initAll();
        });

    });

    it("should success on beforeInitAll call", () => {

        return pluginsManager.beforeInitAll(() => {
            return Promise.resolve();
        }).then(() => {
            return pluginsManager.initAll();
        });

    });

});
