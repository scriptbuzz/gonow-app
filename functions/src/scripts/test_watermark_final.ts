
import { Jimp, loadFont } from "jimp";
import * as path from 'path';
import * as fs from 'fs';

async function testWatermark() {
    console.log("--- Standalone Watermark Test ---");

    try {
        const fontPath = path.resolve(__dirname, '../assets/fonts/open-sans-16-white.fnt');
        console.log("Loading font from:", fontPath);
        if (!fs.existsSync(fontPath)) {
            console.error("Font file NOT found at:", fontPath);
            return;
        }

        const font = await loadFont(fontPath);
        console.log("Font loaded successfully.");

        // Create a test image
        const image: any = new Jimp({ width: 400, height: 200, color: 0xFF0000FF }); // Red background
        console.log("Image created.");

        // Debug methods on image instance
        const methods = Object.keys(image).concat(Object.getOwnPropertyNames(Object.getPrototypeOf(image)));
        console.log("Image has 'print' method?", methods.includes('print'));

        // Attempt 1: Instance method
        try {
            console.log("Attempt 1: image.print");
            image.print(font, 10, 10, "HELLO WORLD (Instance)");
            console.log("Attempt 1 Success");
        } catch (e: any) {
            console.warn("Attempt 1 Failed:", e.message);
        }

        // Attempt 2: Static method (if any)
        const JimpAny: any = Jimp;
        try {
            console.log("Attempt 2: Jimp.print(image, ...)");
            if (typeof JimpAny.print === 'function') {
                JimpAny.print(image, font, 10, 50, "HELLO WORLD (Static)");
                console.log("Attempt 2 Success");
            } else {
                console.log("Attempt 2 skipped (Jimp.print is not a function)");
            }
        } catch (e: any) {
            console.warn("Attempt 2 Failed:", e.message);
        }

        // Attempt 3: Specific Plugin Import?
        try {
            const printPlugin = require('@jimp/plugin-print');
            console.log("Print Plugin methods:", Object.keys(printPlugin.methods || {}));
            if (printPlugin.methods && printPlugin.methods.print) {
                console.log("Attempt 3: printPlugin.methods.print(image, ...)");
                printPlugin.methods.print(image, { font, text: "HELLO WORLD (Plugin)", x: 10, y: 100 });
                console.log("Attempt 3 Success");
            }
        } catch (e: any) {
            console.warn("Attempt 3 Failed:", e.message);
        }

        const outputPath = path.resolve(__dirname, '../../test_watermark_result.png');
        const buffer = await image.getBuffer("image/png");
        fs.writeFileSync(outputPath, buffer);
        console.log("Test image saved to:", outputPath);
        console.log("--- Test Finished ---");

    } catch (error: any) {
        console.error("FATAL ERROR in test script:", error);
    }
}

testWatermark();
