const ComparisonTiming = {
    duration(timing) {
        return timing.beforeHold + timing.afterHold + 2 * timing.transition;
    },

    ease(progress, curve) {
        switch (curve) {
            case "linear": return progress;
            case "ease-in-out": return (1 - Math.cos(Math.PI * progress)) / 2;
            case "ease-out": return 1 - (1 - progress) ** 3;
            default: throw new Error("Select a supported timing curve.");
        }
    },

    amountAt(time, timing) {
        if (time < timing.beforeHold) return 0;
        time -= timing.beforeHold;
        if (time < timing.transition) return this.ease(time / timing.transition, timing.curve);
        time -= timing.transition;
        if (time < timing.afterHold) return 1;
        time -= timing.afterHold;
        if (time < timing.transition) {
            // Ease progress toward the old image, rather than playing forward easing backward.
            return 1 - this.ease(time / timing.transition, timing.curve);
        }
        return 0;
    },

    timeForAmount(amount, timing) {
        if (amount <= 0) return 0;
        if (amount >= 1) return timing.beforeHold + timing.transition;
        let progress;
        switch (timing.curve) {
            case "linear": progress = amount; break;
            case "ease-in-out": progress = Math.acos(1 - 2 * amount) / Math.PI; break;
            case "ease-out": progress = 1 - Math.cbrt(1 - amount); break;
            default: throw new Error("Select a supported timing curve.");
        }
        return timing.beforeHold + timing.transition * progress;
    }
};

if (typeof module !== "undefined" && module.exports) module.exports = ComparisonTiming;
