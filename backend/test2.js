import axios from 'axios';
import FormData from 'form-data';

(async () => {
  try {
    const formData = new FormData();
    formData.append('name', 'AdminTest');
    // dummy 1x1 jpeg base64 to buffer
    const buf = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
    formData.append('photo', buf, { filename: 'test.jpg', contentType: 'image/jpeg' });
    
    const res = await axios.post('https://api.luxand.cloud/subject/v2', formData, {
      headers: {
        'token': '022cfd383fa540cbaa47c4f5e77bb9d3',
        ...formData.getHeaders()
      }
    });
    console.log("Success POST:", res.data);
  } catch (e) {
    console.log("Error POST:", e.response?.data || e.message);
  }
})();
