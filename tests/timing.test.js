const { test } = require("node:test");
const assert = require("node:assert/strict");
const timing = require("../js/timing.js");

test("applies the shared hold duration to both images and transitions at the boundaries", () => {
    const settings = { hold: 1, transition: 0.5, curve: "linear" };
    assert.equal(timing.duration(settings), 3);
    for (const [time, amount] of [[0, 0], [0.99, 0], [1, 0], [1.25, 0.5], [1.5, 1], [2.49, 1], [2.5, 1], [2.75, 0.5], [3, 0]]) {
        assert.equal(timing.amountAt(time, settings), amount);
    }
});

test("ease-out decelerates into the destination image in both directions", () => {
    const settings = { hold: 1, transition: 1, curve: "ease-out" };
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
        const settings = { hold: 0.5, transition: 2, curve };
        for (const amount of [0, 0.01, 0.25, 0.5, 0.9, 1]) {
            assert.ok(Math.abs(timing.amountAt(timing.timeForAmount(amount, settings), settings) - amount) < 1e-12);
        }
    }
});

test("zero holds and zero transitions have defined boundaries without division by zero", () => {
    const settings = { hold: 1, transition: 0, curve: "ease-out" };
    assert.equal(timing.amountAt(0.99, settings), 0);
    assert.equal(timing.amountAt(1, settings), 1);
    assert.equal(timing.amountAt(1.99, settings), 1);
    assert.equal(timing.amountAt(2, settings), 0);
    const noHolds = { hold: 0, transition: 1, curve: "ease-in-out" };
    assert.equal(timing.amountAt(0, noHolds), 0);
    assert.equal(timing.amountAt(1, noHolds), 1);
    assert.equal(timing.amountAt(2, noHolds), 0);
});
