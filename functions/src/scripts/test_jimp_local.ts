
import { Jimp } from "jimp";
// @ts-ignore
import { loadFont } from "jimp";
import * as JimpFull from "jimp";

// @ts-ignore
const JimpAny: any = Jimp;

async function testJimpGeneraton() {
    console.log("--- Starting Local Jimp Test ---");
    console.log("Jimp Package Exports:", Object.keys(JimpFull));

    try {
        // 1. Test Constructor (v1 API Style)
        console.log("1. Testing Constructor...");
        // @ts-ignore
        const image = new Jimp({ width: 600, height: 400, color: '#EEF0F2' });
        console.log("✅ Jimp instance created.");

        // 2. Test Font Loading
        console.log("2. Testing Font Loading...");
        // Check where fonts are
        const font32 = (JimpFull as any).FONT_SANS_32_BLACK || "FONT_SANS_32_BLACK";
        console.log("Font Constant:", font32);

        // Use standalone loadFont if available
        const fontLoader = loadFont || (JimpFull as any).loadFont;
        if (!fontLoader) throw new Error("loadFont not found in exports");

        const font = await fontLoader(font32);
        console.log("✅ Font loaded.");

        // 3. Test Printing
        console.log("3. Testing Text Print...");
        // @ts-ignore
        image.print(font, 50, 150, "TEST PROOF GENERATION");
        console.log("✅ Text printed.");

        // 4. Test Drawing (Rectangles)
        console.log("4. Testing Drawing (Composite)...");
        // @ts-ignore
        const box = new Jimp({ width: 50, height: 50, color: '#FF0000' });
        image.composite(box, 100, 100);
        console.log("✅ Composite done.");

        // 5. Test Buffer Generation
        console.log("5. Testing Buffer Output...");
        const mime = (JimpFull as any).MIME_PNG || "image/png";
        // @ts-ignore
        const buffer = await image.getBuffer(mime);
        console.log(`✅ Buffer generated: ${buffer.length} bytes.`);

        console.log("--- TEST PASSED: Jimp Logic is Valid ---");
    } catch (error) {
        console.error("--- TEST FAILED ---");
        console.error(error);
        process.exit(1);
    }
}

testJimpGeneraton();
