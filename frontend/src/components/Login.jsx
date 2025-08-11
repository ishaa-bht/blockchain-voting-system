import React from 'react';

const Login = ({ connectWallet, error }) => {
    return (
        <div className="login-container">
            <div className="login-card">
                <div className="login-header">
                    <h1>🗳️ Blockchain Voting System</h1>
                    <p>Secure, transparent, and decentralized voting</p>
                </div>
                
                {error && (
                    <div className="error-message">
                        ⚠️ {error}
                    </div>
                )}
                
                <div className="login-content">
                    <div className="wallet-info">
                        {/* <h3>Connect Your Wallet</h3>
                        <p>To participate in elections, please connect your MetaMask wallet</p>
                         */}
                        {/* <div className="features">
                            <div className="feature">
                                <span className="feature-icon">🔒</span>
                                <span>Secure voting</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">🌐</span>
                                <span>Decentralized</span>
                            </div>
                            <div className="feature">
                                <span className="feature-icon">📊</span>
                                <span>Transparent results</span>
                            </div> */}
                        {/* </div> */}
                    </div>
                    
                    <button 
                        className="connect-wallet-btn" 
                        onClick={connectWallet}
                    >
                        <span className="btn-icon">🦊</span>
                        Connect MetaMask Wallet
                    </button>
                    
                    <div className="requirements">
                        <p><strong>Requirements:</strong></p>
                        <ul>
                            <li>MetaMask browser extension installed</li>
                            <li>Connected to Sepolia testnet</li>
                            <li>Some ETH for transaction fees</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;