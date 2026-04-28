import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';

(async () => {
  try {
    const res = await axios.get('https://api.luxand.cloud/subject/v2', {
      headers: { 'token': '022cfd383fa540cbaa47c4f5e77bb9d3' }
    });
    console.log(res.data);
  } catch (e) {
    console.log("Error GET:", e.response?.data || e.message);
  }
})();
