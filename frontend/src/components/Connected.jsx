import React from 'react';

const Connected = ({ account, onDisconnect, onRefresh, loading }) => {
    const formatAddress = (address) => {
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(account);
        // You could add a toast notification here
        alert('Address copied to clipboard!');
    };

    return (
        <div className="connected-container">
            <div className="connected-card">
                <div className="connection-status">
                    <div className="status-indicator">
                        <span className="status-dot"></span>
                        <span className="status-text">Connected</span>
                    </div>
                    
                    <div className="account-info">
                        <div className="account-address" onClick={copyToClipboard} title="Click to copy full address">
                            <span className="wallet-icon">👤</span>
                            <span className="address">{formatAddress(account)}</span>
                            <span className="copy-icon">📋</span>
                        </div>
                    </div>
                </div>
                
                <div className="connected-actions">
                    <button
                        onClick={onRefresh}
                        disabled={loading}
                        className="refresh-btn"
                        title="Refresh elections data"
                    >
                        <span className={`refresh-icon ${loading ? 'spinning' : ''}`}>🔄</span>
                        Refresh
                    </button>
                    
                    <button
                        onClick={onDisconnect}
                        className="disconnect-btn"
                        title="Disconnect wallet"
                    >
                        <span className="disconnect-icon">🔌</span>
                        Disconnect
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Connected;