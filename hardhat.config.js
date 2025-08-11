require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config(); 

module.exports = {
    solidity: "0.8.28",
    networks: {
        sepolia: {
            url: "https://sepolia.infura.io/v3/7be37d9ee6694572bfc627b4e253e779",
            accounts: [process.env.PRIVATE_KEY]// Replace with your MetaMask private key
        }
    }
};