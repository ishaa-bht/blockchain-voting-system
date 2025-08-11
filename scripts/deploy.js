const hre = require("hardhat");

async function main() {
    console.log("Deploying SimpleVoting contract...");
    
    const SimpleVoting = await hre.ethers.getContractFactory("SimpleVoting");
    const voting = await SimpleVoting.deploy();
    
    await voting.waitForDeployment();
    
    console.log("SimpleVoting deployed to:", await voting.getAddress());
    
    // Commenting out sample election creation
    // console.log("Creating sample election...");
    // const tx = await voting.createElection(
    //     "Sample Election", 
    //     ["Alice", "Bob", "Charlie"]
    // );
    // await tx.wait();
    
    // console.log("Sample election created!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
