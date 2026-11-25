const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(element => [element.id, element]));
const state = { before: null, after: null, mode: "slider", phase: 0.25, playing: false, exporting: false, loading: 0, timing: null, manualAmount: null, lastAmount: 0.5 };
const captions = {
    slider: "Drag the divider to reveal the change",
    fade: "Blend between your before and after",
    iris: "Circular reveal from the center",
    blinds: "Horizontal strip reveal",
    tiles: "Tile-based reveal"
};
let preview;
const loadVersions = { before: 0, after: 0 };

function status(message, error = false) {
    ui.status.textContent = message;
    ui.status.classList.toggle("error", error);
}

function demoImage(isAfter) {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 520;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = isAfter ? "#e8ede2" : "#ebddd0";
    ctx.fillRect(0, 0, 800, 520);
    ctx.fillStyle = isAfter ? "#d5b85d" : "#bc8567";
    ctx.beginPath();
    ctx.arc(isAfter ? 627 : 647, isAfter ? 160 : 182, 66, 0, Math.PI * 2);
    ctx.fill();
    const hills = isAfter ? ["#9eaf8b", "#6b866e", "#3a5b49"] : ["#c4ad91", "#ae8d72", "#856650"];
    hills.forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 360 + index * 47);
        ctx.bezierCurveTo(170, 180 + index * 90, 280, 490 - index * 40, 440, 335 + index * 36);
        ctx.bezierCurveTo(610, 200 + index * 70, 690, 300 + index * 55, 800, 255 + index * 55);
        ctx.lineTo(800, 520);
        ctx.lineTo(0, 520);
        ctx.fill();
    });
    ctx.strokeStyle = isAfter ? "#dee6d2" : "#ddc5aa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(516, 520);
    ctx.bezierCurveTo(380, 441, 703, 426, 600, 348);
    ctx.stroke();
    return { image: canvas, width: 800, height: 520, name: isAfter ? "After (demo)" : "Before (demo)" };
}

function resetDemo() {
    if (state.exporting) return;
    loadVersions.before++;
    loadVersions.after++;
    state.before = demoImage(false);
    state.after = demoImage(true);
    updateSources();
    status("Demo images loaded.");
}

function outputSize() {
    const source = state.after;
    if (ui.resolution.value === "custom") {
        return { width: Number(ui["export-width"].value), height: Number(ui["export-height"].value) };
    }
    const width = ui.resolution.value === "source" ? source.width : Number(ui.resolution.value);
    return { width, height: Math.max(1, Math.round(width * source.height / source.width)) };
}

function updateSources() {
    for (const side of ["before", "after"]) {
        const source = state[side];
        ui[`${side}-info`].textContent = `${source.name} · ${source.width} × ${source.height}`;
        ui[`${side}-info`].title = ui[`${side}-info`].textContent;
    }
    const different = state.before.width !== state.after.width || state.before.height !== state.after.height;
    ui.warning.hidden = !different;
    ui.warning.textContent = `Different image sizes: before ${state.before.width} × ${state.before.height}, after ${state.after.width} × ${state.after.height}. Images are fitted without stretching. Original export uses the after image's dimensions.`;
    ui["canvas-host"].style.aspectRatio = `${state.after.width} / ${state.after.height}`;
    ui["preview-size"].textContent = `${state.after.width} × ${state.after.height}`;
    updateExportSize();
    resizePreview();
}

function updateExportSize() {
    ui["custom-size"].hidden = ui.resolution.value !== "custom";
    const size = outputSize();
    ui["export-size"].textContent = `${size.width} × ${size.height} px`;
}

async function loadFile(file, side) {
    if (!file || state.exporting) return;
    if (!file.type.startsWith("image/")) {
        status("Please choose an image file (PNG, JPEG, WebP, GIF, or SVG).", true);
        return;
    }
    const version = ++loadVersions[side];
    const url = URL.createObjectURL(file);
    state.loading++;
    ui.export.disabled = true;
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new Error("The image has no readable dimensions.");
        if (version !== loadVersions[side]) return;
        state[side] = { image, width: image.naturalWidth, height: image.naturalHeight, name: file.name };
        updateSources();
        status(`${side === "before" ? "Before" : "After"} image loaded.`);
    } catch (error) {
        if (version === loadVersions[side]) status(`Could not load ${file.name}: ${error.message}`, true);
    } finally {
        URL.revokeObjectURL(url);
        state.loading--;
        ui.export.disabled = state.exporting || state.loading > 0;
    }
}

function readTiming() {
    const fields = ["hold-duration", "transition-duration"];
    const values = fields.map(id => ui[id].value === "" ? NaN : Number(ui[id].value));
    if (!values.every(value => Number.isFinite(value) && value >= 0)) {
        throw new Error("Enter non-negative seconds for the hold and transition durations.");
    }
    const timing = { hold: values[0], transition: values[1], curve: ui["timing-curve"].value };
    const duration = ComparisonTiming.duration(timing);
    if (duration < 0.5 || duration > 30) throw new Error("Total duration must be between 0.5 and 30 seconds.");
    ComparisonTiming.ease(0, timing.curve);
    return timing;
}

function updateTiming() {
    const wasInvalid = state.timing === null;
    state.lastAmount = currentAmount();
    try {
        state.timing = readTiming();
        if (state.manualAmount !== null) {
            state.phase = ComparisonTiming.timeForAmount(state.manualAmount, state.timing) / ComparisonTiming.duration(state.timing);
        }
        ui["timing-summary"].textContent = `Total duration: ${ComparisonTiming.duration(state.timing).toFixed(2)} seconds`;
        if (wasInvalid) status("Timing settings updated.");
    } catch (error) {
        state.timing = null;
        state.playing = false;
        ui["timing-summary"].textContent = error.message;
        status(error.message, true);
    }
    updatePlayback();
}

function reveal(phase, timing = state.timing) {
    return ComparisonTiming.amountAt(phase * ComparisonTiming.duration(timing), timing);
}

function currentAmount() {
    if (state.manualAmount !== null) return state.manualAmount;
    return state.timing ? reveal(state.phase) : state.lastAmount;
}

function drawLayer(ctx, source, label, width, height, alignRight = false) {
    const scale = Math.min(width / source.width, height / source.height);
    const w = source.width * scale;
    const h = source.height * scale;
    ctx.fillStyle = "#eeeef0";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source.image, (width - w) / 2, (height - h) / 2, w, h);
    if (ui["show-labels"].checked) drawLabel(ctx, label, width, height, alignRight);
}

function drawLabel(ctx, label, width, height, alignRight = false, alignBottom = false) {
    if (!label) return;
    ctx.save();
    const font = Math.max(10, width * 0.021);
    const pad = font * 0.65;
    const margin = width * 0.025;
    ctx.font = `600 ${font}px system-ui, sans-serif`;
    const maxWidth = Math.max(1, width - margin * 2 - pad * 2);
    const labelWidth = Math.min(ctx.measureText(label).width, maxWidth);
    const labelLeft = alignRight ? width - margin - labelWidth - pad * 2 : margin;
    const labelTop = alignBottom ? height - margin - font - pad * 2 : margin;
    ctx.fillStyle = "#ffffffeb";
    ctx.beginPath();
    ctx.roundRect(labelLeft, labelTop, labelWidth + pad * 2, font + pad * 2, font * 0.3);
    ctx.fill();
    ctx.fillStyle = "#30313a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, labelLeft + pad, labelTop + pad + font / 2, maxWidth);
    ctx.restore();
}

function renderComparison(ctx, width, height, amount, decoration) {
    ctx.save();
    drawLayer(ctx, state.before, ui["label-before"].value, width, height);
    ctx.save();
    const mode = state.mode;
    ctx.beginPath();
    const divider = width * (1 - amount);
    if (mode === "slider") ctx.rect(divider, 0, width * amount, height);
    if (mode === "iris") ctx.arc(width / 2, height / 2, Math.hypot(width, height) / 2 * amount, 0, Math.PI * 2);
    if (mode === "blinds") {
        for (let i = 0; i < 12; i++) ctx.rect(0, i * height / 12, width, height / 12 * amount);
    }
    if (mode === "tiles") {
        // A stable permutation reveals every tile exactly once, independent of frame rate.
        for (let i = 0; i < 120; i++) {
            if (((i * 37) % 120) / 120 < amount) ctx.rect((i % 12) * width / 12, Math.floor(i / 12) * height / 10, width / 12 + 0.5, height / 10 + 0.5);
        }
    }
    if (mode === "fade") ctx.globalAlpha = amount;
    else ctx.clip();
    drawLayer(ctx, state.after, ui["label-after"].value, width, height, mode === "slider");
    ctx.restore();
    if (decoration && mode === "slider") {
        const x = divider;
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(x, height / 2, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7560d5";
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("‹ ›", x, height / 2);
    }
    drawLabel(ctx, ui["label-caption"].value, width, height, false, true);
    ctx.restore();
}

function resizePreview() {
    if (!preview) return;
    const host = ui["canvas-host"];
    preview.resizeCanvas(Math.max(1, Math.round(host.clientWidth)), Math.max(1, Math.round(host.clientHeight)));
}

function updatePlayback() {
    const duration = state.timing ? ComparisonTiming.duration(state.timing) : null;
    ui.timeline.value = Math.round(state.phase * 1000);
    ui["time-readout"].textContent = duration !== null ? `${(state.phase * duration).toFixed(2)} / ${duration.toFixed(2)}s` : "Invalid timing";
    ui["canvas-host"].setAttribute("aria-valuenow", String(Math.round(currentAmount() * 100)));
    ui.play.textContent = state.playing ? "Ⅱ" : "▶";
    ui.play.setAttribute("aria-label", state.playing ? "Pause comparison" : "Play comparison");
}

function setAmount(amount) {
    if (!state.timing) {
        status("Correct the timing settings before adjusting the comparison.", true);
        return;
    }
    state.playing = false;
    state.manualAmount = Math.max(0, Math.min(1, amount));
    state.phase = ComparisonTiming.timeForAmount(state.manualAmount, state.timing) / ComparisonTiming.duration(state.timing);
    updatePlayback();
}

function comparisonFilename(beforeName, afterName) {
    const before = Array.from(beforeName.replace(/\.[^.]+$/, ""));
    const after = Array.from(afterName.replace(/\.[^.]+$/, ""));
    let length = 0;
    while (length < before.length && length < after.length && before[length] === after[length]) length++;
    return length >= 5 ? `${before.slice(0, length).join("")}comparison` : "comparison";
}

function updateExportProgress(frame, total, stage) {
    const percent = Math.floor(frame / total * 100);
    ui["export-progress-bar"].value = percent;
    ui["export-progress-bar"].textContent = `${percent}%`;
    ui["export-progress-percent"].textContent = `${percent}%`;
    ui["export-progress-detail"].textContent = `${frame} of ${total} frames`;
    if (ui["export-progress-stage"].textContent !== stage) ui["export-progress-stage"].textContent = stage;
}

async function exportAnimation() {
    if (state.exporting || state.loading > 0) return;
    const { width, height } = outputSize();
    let timing;
    try {
        timing = readTiming();
    } catch (error) {
        status(error.message, true);
        return;
    }
    const duration = ComparisonTiming.duration(timing);
    const fps = Number(ui.fps.value);
    if (![10, 20, 24, 25, 30, 50, 60].includes(fps)) {
        status("Select a supported frame rate.", true);
        return;
    }
    if (![width, height].every(value => Number.isInteger(value) && value >= 1 && value <= 4096)) {
        status("Export width and height must be whole numbers between 1 and 4096.", true);
        return;
    }
    if (typeof CCapture !== "function") {
        status("CCapture could not be loaded. Check your connection and reload the page.", true);
        return;
    }
    const canvas = document.createElement("canvas");
    if (!canvas.toDataURL("image/webp").startsWith("data:image/webp")) {
        status("This browser cannot encode WebM through CCapture. Use Chrome or Edge.", true);
        return;
    }
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const frames = Math.round(duration * fps);
    const filename = comparisonFilename(state.before.name, state.after.name);
    const previousFocus = document.activeElement;
    state.exporting = true;
    const wasPlaying = state.playing;
    state.playing = false;
    ui["settings-fields"].disabled = true;
    for (const id of ["export", "play", "swap", "reset-demo", "upload-before", "upload-after", "timeline"]) ui[id].disabled = true;
    ui["export"].textContent = "Preparing animation…";
    status("Keep this tab open while the WebM is being created.");
    updatePlayback();
    preview.noLoop();
    let capturer;
    let started = false;
    let active = true;
    let onRejection;
    const mediaAccessors = [HTMLVideoElement.prototype, HTMLAudioElement.prototype].map(prototype => ({
        prototype, descriptor: Object.getOwnPropertyDescriptor(prototype, "currentTime")
    }));
    try {
        ui["export-progress-filename"].textContent = `${filename}.webm`;
        updateExportProgress(0, frames, "Preparing video…");
        ui["export-progress"].showModal();
        // CCapture 1.1 replaces these accessors but does not restore them on stop.
        for (const { prototype, descriptor } of mediaAccessors) {
            Object.defineProperty(prototype, "currentTime", {
                ...(descriptor || Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "currentTime")),
                configurable: true
            });
        }
        capturer = new CCapture({ format: "webm", framerate: fps, quality: 90, name: filename });
        started = true;
        capturer.start();
        let frame = 0;
        const blob = await new Promise((resolve, reject) => {
            // The legacy save API exposes a success callback, but no rejection callback.
            onRejection = event => reject(event.reason);
            window.addEventListener("unhandledrejection", onRejection);
            const captureFrame = () => {
                if (!active) return;
                try {
                    if (frame === frames) {
                        active = false;
                        capturer.stop();
                        started = false;
                        status("Finalizing WebM…");
                        updateExportProgress(frames, frames, "All frames captured. Finalizing WebM…");
                        capturer.save(resolve);
                        return;
                    }
                    renderComparison(ctx, width, height, ComparisonTiming.amountAt(frame / fps, timing), false);
                    frame++;
                    requestAnimationFrame(captureFrame);
                    capturer.capture(canvas);
                    updateExportProgress(frame, frames, "Capturing frames…");
                    status(`Capturing frame ${frame} of ${frames}…`);
                } catch (error) { reject(error); }
            };
            captureFrame();
        });
        if (!(blob instanceof Blob) || !blob.size) throw new Error("The encoder returned an empty video.");
        p5.prototype.downloadFile(new Blob([blob], { type: "video/webm" }), filename, "webm");
        status(`WebM downloaded · ${width} × ${height} · ${fps} fps · ${(frames / fps).toFixed(2)} seconds.`);
    } catch (error) {
        status(`Export failed: ${error instanceof Error ? error.message : String(error)}. Try a smaller resolution.`, true);
    } finally {
        active = false;
        if (onRejection) window.removeEventListener("unhandledrejection", onRejection);
        if (started) capturer.stop();
        for (const { prototype, descriptor } of mediaAccessors) {
            if (descriptor) Object.defineProperty(prototype, "currentTime", descriptor);
            else delete prototype.currentTime;
        }
        state.exporting = false;
        state.playing = wasPlaying;
        ui["settings-fields"].disabled = false;
        for (const id of ["export", "play", "swap", "reset-demo", "upload-before", "upload-after", "timeline"]) ui[id].disabled = false;
        ui["export"].innerHTML = '<span aria-hidden="true">↓</span> Export animation';
        if (ui["export-progress"].open) ui["export-progress"].close();
        updatePlayback();
        preview.loop();
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
}

for (const side of ["before", "after"]) {
    ui[`upload-${side}`].addEventListener("click", () => ui[`file-${side}`].click());
    ui[`file-${side}`].addEventListener("change", event => {
        loadFile(event.target.files[0], side);
        event.target.value = "";
    });
}
document.addEventListener("dragover", event => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    const side = event.clientX < ui["canvas-host"].getBoundingClientRect().left + ui["canvas-host"].clientWidth / 2 ? "before" : "after";
    for (const key of ["before", "after"]) ui[`upload-${key}`].classList.toggle("drag-over", !state.exporting && key === side);
});
document.addEventListener("dragleave", event => {
    if (!event.relatedTarget) for (const side of ["before", "after"]) ui[`upload-${side}`].classList.remove("drag-over");
});
document.addEventListener("drop", event => {
    event.preventDefault();
    for (const side of ["before", "after"]) ui[`upload-${side}`].classList.remove("drag-over");
    const card = event.target.closest(".source-card");
    const side = card ? (card.id === "upload-before" ? "before" : "after") :
        (event.clientX < ui["canvas-host"].getBoundingClientRect().left + ui["canvas-host"].clientWidth / 2 ? "before" : "after");
    if (event.dataTransfer.files.length > 1) {
        status("Drop one image at a time onto its before or after side.", true);
        return;
    }
    loadFile(event.dataTransfer.files[0], side);
});
for (const button of document.querySelectorAll("[data-mode]")) {
    button.addEventListener("click", () => {
        state.mode = button.dataset.mode;
        for (const mode of document.querySelectorAll("[data-mode]")) {
            mode.classList.toggle("active", mode === button);
            mode.setAttribute("aria-pressed", String(mode === button));
        }
        ui["mode-caption"].textContent = captions[state.mode];
    });
}
ui.play.addEventListener("click", () => {
    if (!state.timing) {
        status("Correct the timing settings before playing the animation.", true);
        return;
    }
    state.manualAmount = null;
    state.playing = !state.playing;
    updatePlayback();
});
ui.timeline.addEventListener("input", () => { state.phase = Number(ui.timeline.value) / 1000; state.manualAmount = null; state.playing = false; updatePlayback(); });
for (const id of ["hold-duration", "transition-duration"]) ui[id].addEventListener("input", updateTiming);
ui["timing-curve"].addEventListener("change", updateTiming);
ui.resolution.addEventListener("change", updateExportSize);
for (const id of ["export-width", "export-height"]) ui[id].addEventListener("input", updateExportSize);
ui.swap.addEventListener("click", () => {
    loadVersions.before++;
    loadVersions.after++;
    [state.before, state.after] = [state.after, state.before];
    [ui["label-before"].value, ui["label-after"].value] = [ui["label-after"].value, ui["label-before"].value];
    updateSources();
});
ui["reset-demo"].addEventListener("click", resetDemo);
ui.export.addEventListener("click", exportAnimation);
ui["export-progress"].addEventListener("cancel", event => {
    if (state.exporting) event.preventDefault();
});
const host = ui["canvas-host"];
host.addEventListener("pointerdown", event => {
    if (state.exporting) return;
    host.setPointerCapture(event.pointerId);
    setAmount(1 - (event.clientX - host.getBoundingClientRect().left) / host.clientWidth);
});
host.addEventListener("pointermove", event => {
    if (!state.exporting && host.hasPointerCapture(event.pointerId)) setAmount(1 - (event.clientX - host.getBoundingClientRect().left) / host.clientWidth);
});
host.addEventListener("keydown", event => {
    if (state.exporting) return;
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        setAmount(event.key === "Home" ? 0 : event.key === "End" ? 1 : currentAmount() + (event.key === "ArrowLeft" ? -0.02 : 0.02));
    }
});

updateTiming();
resetDemo();
preview = new p5(p => {
    p.setup = () => {
        p.pixelDensity(1);
        p.createCanvas(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight)).parent(host);
        p.frameRate(30);
    };
    p.draw = () => {
        const duration = state.timing ? ComparisonTiming.duration(state.timing) : null;
        if (state.playing && duration !== null) {
            state.phase = (state.phase + Math.min(p.deltaTime, 100) / (duration * 1000)) % 1;
            updatePlayback();
        }
        state.lastAmount = currentAmount();
        renderComparison(p.drawingContext, p.width, p.height, state.lastAmount, true);
    };
});
new ResizeObserver(resizePreview).observe(host);
updatePlayback();
