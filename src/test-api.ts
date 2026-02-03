import fs from 'fs';
import axios from 'axios';
import FormData from 'form-data';

async function testBackend() {
  // 1. Prepare Data
  const imagePath = String.raw`C:/Users/navni/.gemini/antigravity/brain/bccc5a3a-77b4-4d5e-9000-1eac72dcb758/sample_test_image_1770094252430.png`;
  
  if (!fs.existsSync(imagePath)) {
      console.error("Test image not found at:", imagePath);
      return;
  }

  const formData = new FormData();
  formData.append('image', fs.createReadStream(imagePath));
  
  const operations = {
      crop: { left: 10, top: 10, width: 200, height: 200 },
      resize: { width: 100, height: 100 },
      format: 'png',
      quality: 90
  };
  formData.append('operations', JSON.stringify(operations));

  console.log("Sending request to http://localhost:3001/api/image/process...");

  try {
      const response = await axios.post('http://localhost:3001/api/image/process', formData, {
          headers: {
              ...formData.getHeaders()
          }
      });

      const data = response.data;
      console.log("Response status:", response.status);
      console.log("Response data:", data);

      if (data.url) {
          console.log("✅ Success! Image processed.");
          console.log("Result URL:", data.url);
      } else {
          console.error("❌ Failed: No URL returned.");
      }

  } catch (error: any) {
      if (error.response) {
        console.error("❌ Server Error:", error.response.status, error.response.data);
      } else {
        console.error("❌ Network/Client Error:", error.message);
      }
  }
}

testBackend();
