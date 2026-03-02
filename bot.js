import { ethers } from "ethers";

async function main() {
    // These come from GitHub Secrets later
    const mainnetUrl = process.env.ALCHEMY_MAINNET_URL;
    const sepoliaUrl = process.env.ALCHEMY_SEPOLIA_URL;
    const privateKey = process.env.PRIVATE_KEY;

    const mainProvider = new ethers.JsonRpcProvider(mainnetUrl);
    const sepProvider = new ethers.JsonRpcProvider(sepoliaUrl);
    const wallet = new ethers.Wallet(privateKey, sepProvider);

    const mainUSDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
    const myUSDC = "0x261CBCb6375Ff0959031d2F77DE30330dedD7984"; 

    const mainContract = new ethers.Contract(mainUSDC, ["function totalSupply() view returns (uint256)"], mainProvider);
    const myContract = new ethers.Contract(myUSDC, [
        "function totalSupply() view returns (uint256)",
        "function mint(address to, uint256 amount) public",
        "function transfer(address to, uint256 amount) public returns (bool)"
    ], wallet);

    console.log("📡 Fetching real-time supply...");
    const target = await mainContract.totalSupply();
    const current = await myContract.totalSupply();

    console.log("Target: " + ethers.formatUnits(target, 6));
    console.log("Current: " + ethers.formatUnits(current, 6));

    if (target > current) {
        const diff = target - current;
        console.log("🚀 Syncing: Minting difference...");
        const tx = await myContract.mint(wallet.address, diff, { gasLimit: 150000 });
        await tx.wait();
    } else if (current > target) {
        const diff = current - target;
        console.log("🔥 Syncing: Burning difference...");
        const tx = await myContract.transfer("0x000000000000000000000000000000000000dEaD", diff);
        await tx.wait();
    }
    
    // Optional: Add a random transfer to keep holder count/activity growing
    const randomRecipient = ethers.Wallet.createRandom().address;
    await (await myContract.transfer(randomRecipient, 1)).wait();

    console.log("✅ Sync Complete.");
}

main().catch(err => { console.error(err); process.exit(1); });
