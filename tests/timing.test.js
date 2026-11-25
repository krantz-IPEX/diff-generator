const { test } = require("node:test");
const assert = require("node:assert/strict");
const timing = require("../js/timing.js");

test("holds each image for its specified duration and transitions at the boundaries", () => {
    const settings = { beforeHold: 1, afterHold: 2, transition: 0.5, curve: "linear" };
    assert.equal(timing.duration(settings), 4);
    for (const [time, amount] of [[0, 0], [0.99, 0], [1, 0], [1.25, 0.5], [1.5, 1], [3.49, 1], [3.5, 1], [3.75, 0.5], [4, 0]]) {
        assert.equal(timing.amountAt(time, settings), amount);
    }
});

test("ease-out decelerates into the destination image in both directions", () => {
    const settings = { beforeHold: 1, afterHold: 1, transition: 1, curve: "ease-out" };
    assert.equal(timing.amountAt(1.25, settings), 0.578125);
    assert.equal(timing.amountAt(3.25, settings), 0.421875);
    for (const start of [1, 3]) {
        const earlyMovement = Math.abs(timing.amountAt(start + 0.25, settings) - timing.amountAt(start, settings));
        const lateMovement = Math.abs(timing.amountAt(start + 1, settings) - timing.amountAt(start + 0.75, settings));
        assert.ok(earlyMovement > lateMovement);
    }
});

test("drag positions map back to the same reveal amount for every curve", () => {
    for (const curve of ["linear", "ease-in-out", "ease-out"]) {
        const settings = { beforeHold: 0.5, afterHold: 1.5, transition: 2, curve };
        for (const amount of [0, 0.01, 0.25, 0.5, 0.9, 1]) {
            assert.ok(Math.abs(timing.amountAt(timing.timeForAmount(amount, settings), settings) - amount) < 1e-12);
        }
    }
});

test("zero holds and zero transitions have defined boundaries without division by zero", () => {
    const settings = { beforeHold: 1, afterHold: 2, transition: 0, curve: "ease-out" };
    assert.equal(timing.amountAt(0.99, settings), 0);
    assert.equal(timing.amountAt(1, settings), 1);
    assert.equal(timing.amountAt(2.99, settings), 1);
    assert.equal(timing.amountAt(3, settings), 0);
    const noHolds = { beforeHold: 0, afterHold: 0, transition: 1, curve: "ease-in-out" };
    assert.equal(timing.amountAt(0, noHolds), 0);
    assert.equal(timing.amountAt(1, noHolds), 1);
    assert.equal(timing.amountAt(2, noHolds), 0);
});
