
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
