// Debug script to test API connectivity
// Run this with: node debug_api.js

const axios = require('axios');

const BASE_URL = 'http://192.168.8.100:5001';

async function testAPI() {
  console.log('Testing API connectivity...\n');
  
  try {
    console.log(`Attempting to connect to: ${BASE_URL}`);
    const response = await axios.get(`${BASE_URL}/lawyerProfile/getProfile`, {
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    
    console.log('✅ SUCCESS!');
    console.log(`Status: ${response.status}`);
    console.log(`Response size: ${JSON.stringify(response.data).length} bytes`);
    console.log(`Number of lawyers: ${Array.isArray(response.data) ? response.data.length : 'Not an array'}`);
    
    if (Array.isArray(response.data) && response.data.length > 0) {
      console.log('\n📋 First lawyer sample:');
      const firstLawyer = response.data[0];
      console.log(`- Name: ${firstLawyer.fullName}`);
      console.log(`- Experience: ${firstLawyer.YearsOfExperience} years`);
      console.log(`- Location: ${firstLawyer.currentWorkingLocation}`);
      console.log(`- Price: ETB ${firstLawyer.minPriceInETB}`);
    }
    
  } catch (error) {
    console.log('❌ FAILED!');
    console.log(`Error: ${error.message}`);
    
    if (error.code) {
      console.log(`Error Code: ${error.code}`);
    }
    
    if (error.response) {
      console.log(`HTTP Status: ${error.response.status}`);
      console.log(`Response: ${error.response.data}`);
    }
    
    console.log('\n🔧 Troubleshooting steps:');
    console.log('1. Make sure your backend server is running');
    console.log('2. Check if the IP address (192.168.8.100) is correct');
    console.log('3. Verify port 5001 is accessible');
    console.log('4. Check firewall settings');
  }
}

testAPI();
