
/**
 * Processes an uploaded image file to create an optimized square avatar.
 * 1. Loads the image.
 * 2. Calculates a center crop to make it square.
 * 3. Resizes it to target dimensions (default 256x256).
 * 4. Returns a Base64 string.
 */
export const processAvatarImage = (file: File, size: number = 256): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Set canvas to target size
        canvas.width = size;
        canvas.height = size;

        // Calculate source dimensions for a center crop
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;

        // Draw image: source(cropped) -> destination(resized)
        ctx.drawImage(
          img,
          sx, sy, minDim, minDim, // Source: x, y, width, height
          0, 0, size, size        // Dest: x, y, width, height
        );

        // Convert to base64
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        resolve(dataUrl);
      };

      img.onerror = (err) => reject(err);
    };

    reader.onerror = (err) => reject(err);
  });
};

/**
 * Watermarks an image with Timestamp, User ID, and Location.
 * Compresses the image for upload (max 1920x1080).
 */
export const watermarkImage = (
  file: File | Blob,
  meta: {
    lat?: number;
    lng?: number;
    locationName?: string; // New: Priority over lat/lng
    userName: string;
    timestamp: Date;
  }
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Max dimensions (Optimized for Storage/Thumbnail balance)
        // 1024px is sufficient for proofs and loads much faster than 1920px
        const MAX_WIDTH = 1024;
        const MAX_HEIGHT = 1024;
        let width = img.width;
        let height = img.height;

        // Resize logic (maintain aspect ratio)
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;

        // Draw original image
        ctx.drawImage(img, 0, 0, width, height);

        // --- Watermarking ---
        const padding = 20;
        const lineHeight = 30;
        const fontSize = 24;

        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.textBaseline = 'bottom';

        // Prepare text lines
        // Prepare text lines - Order: Bottom -> Top
        const lines: string[] = [];

        // 1. GPS Status (Bottom) - DISABLED as per user request (Step 947)
        // if (meta.lat && meta.lng) {
        //   lines.push(`Loc: ${meta.lat.toFixed(5)}, ${meta.lng.toFixed(5)}`);
        // } else {
        //   lines.push('GPS OFF');
        // }

        // 2. Location Name (Optional)
        if (meta.locationName) {
          lines.push(meta.locationName);
        }

        // 3. User & Date
        lines.push(`User: ${meta.userName}`);
        lines.push(meta.timestamp.toLocaleString());

        // Draw semi-transparent background for text
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        const boxHeight = (lines.length * lineHeight) + padding;
        ctx.fillRect(0, height - boxHeight, width, boxHeight);

        // Draw text
        ctx.fillStyle = '#ffffff';
        lines.forEach((line, index) => {
          // Bottom-up order
          const y = height - padding - (index * lineHeight);
          ctx.fillText(line, padding, y);
        });

        // Convert to Blob (JPEG 0.6)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Canvas to Blob failed'));
          },
          'image/jpeg',
          0.6
        );
      };

      img.onerror = (err) => reject(err);
    };

    reader.onerror = (err) => reject(err);
  });
};
