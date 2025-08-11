import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './contract/abi';
import Login from './components/Login';
import Connected from './components/Connected';

function VotingApp() {
    const [, setProvider] = useState(null);
    const [, setSigner] = useState(null);
    const [contract, setContract] = useState(null);
    const [account, setAccount] = useState('');
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [newElectionName, setNewElectionName] = useState('');
    const [newCandidates, setNewCandidates] = useState('');
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Handle account changes
    const handleAccountChange = useCallback(async (accounts) => {
        if (accounts.length === 0) {
            // User disconnected wallet
            setAccount('');
            setContract(null);
            setProvider(null);
            setSigner(null);
            setElections([]);
            setError('Wallet disconnected');
        } else if (accounts[0] !== account) {
            // Account changed
            try {
                const provider = new ethers.BrowserProvider(window.ethereum);
                const signer = await provider.getSigner();
                const newContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
                
                setProvider(provider);
                setSigner(signer);
                setContract(newContract);
                setAccount(accounts[0]);
                setError('');
                
                // Clear previous data and reload
                setElections([]);
            } catch (error) {
                console.error('Error handling account change:', error);
                setError('Failed to switch account: ' + error.message);
            }
        }
    }, [account]);

    // Set up MetaMask event listeners
    useEffect(() => {
        if (window.ethereum) {
            // Listen for account changes
            window.ethereum.on('accountsChanged', handleAccountChange);
            
            // Listen for chain changes
            window.ethereum.on('chainChanged', () => {
                window.location.reload();
            });

            // Cleanup listeners
            return () => {
                if (window.ethereum.removeListener) {
                    window.ethereum.removeListener('accountsChanged', handleAccountChange);
                    window.ethereum.removeListener('chainChanged', () => {
                        window.location.reload();
                    });
                }
            };
        }
    }, [handleAccountChange]);

    // Connect wallet
    const connectWallet = async () => {
        try {
            if (!window.ethereum) {
                setError('MetaMask is not installed! Please install MetaMask to continue.');
                return;
            }

            const provider = new ethers.BrowserProvider(window.ethereum);
            await provider.send("eth_requestAccounts", []);
            const signer = await provider.getSigner();
            const address = await signer.getAddress();
            
            const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
            
            setProvider(provider);
            setSigner(signer);
            setContract(contract);
            setAccount(address);
            setError('');
        } catch (error) {
            console.error('Error connecting wallet:', error);
            if (error.code === 4001) {
                setError('Connection rejected by user');
            } else {
                setError('Failed to connect wallet: ' + error.message);
            }
        }
    };

    // Disconnect wallet
    const disconnectWallet = () => {
        setAccount('');
        setContract(null);
        setProvider(null);
        setSigner(null);
        setElections([]);
        setError('');
    };

    // Load elections with vote counts
    const loadElections = useCallback(async (showLoadingState = true) => {
        if (!contract) return;
        
        if (showLoadingState) setLoading(true);
        
        try {
            const count = await contract.electionCount();
            const electionList = [];
            
            for (let i = 1; i <= count; i++) {
                const election = await contract.elections(i);
                const candidates = await contract.getCandidates(i);
                
                const candidatesWithVotes = await Promise.all(
                    candidates.map(async (candidate) => {
                        const votes = await contract.getVotes(i, candidate);
                        return {
                            name: candidate,
                            votes: Number(votes)
                        };
                    })
                );

                const userHasVoted = account ? await contract.hasVoted(i, account) : false;
                
                electionList.push({
                    id: Number(i),
                    name: election.name,
                    candidates: candidatesWithVotes,
                    active: election.active,
                    owner: election.owner,
                    userHasVoted: userHasVoted
                });
            }
            
            setElections(electionList);
            setError('');
        } catch (error) {
            console.error('Error loading elections:', error);
            setError('Failed to load elections: ' + error.message);
        } finally {
            if (showLoadingState) setLoading(false);
        }
    }, [contract, account]);

    // Vote function
    const vote = async (electionId, candidateName) => {
        if (!contract) return;
        
        setLoading(true);
        try {
            const tx = await contract.vote(electionId, candidateName);
            console.log('Vote transaction submitted:', tx.hash);
            
            const receipt = await tx.wait();
            console.log('Vote transaction confirmed:', receipt);
            
            alert(`Vote cast successfully for ${candidateName}!`);
            await loadElections(false);
            
        } catch (error) {
            console.error('Error voting:', error);
            let errorMessage = 'Failed to cast vote';
            
            if (error.message.includes('already voted')) {
                errorMessage = 'You have already voted in this election';
            } else if (error.message.includes('not active')) {
                errorMessage = 'This election is not active';
            } else if (error.message.includes('user rejected')) {
                errorMessage = 'Transaction was rejected';
            }
            
            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Create new election
    const createElection = async () => {
        if (!contract || !newElectionName || !newCandidates) {
            alert('Please fill in election name and candidates');
            return;
        }
        
        setLoading(true);
        try {
            const candidateList = newCandidates
                .split(',')
                .map(candidate => candidate.trim())
                .filter(candidate => candidate.length > 0);
            
            if (candidateList.length < 2) {
                alert('Please enter at least 2 candidates separated by commas');
                setLoading(false);
                return;
            }

            const tx = await contract.createElection(newElectionName, candidateList);
            const receipt = await tx.wait();
            
            setNewElectionName('');
            setNewCandidates('');
            
            alert(`Election "${newElectionName}" created successfully!`);
            
            setTimeout(async () => {
                await loadElections(false);
                setRefreshTrigger(prev => prev + 1);
            }, 1000);
            
        } catch (error) {
            console.error('Error creating election:', error);
            let errorMessage = 'Failed to create election';
            
            if (error.message.includes('user rejected')) {
                errorMessage = 'Transaction was rejected';
            } else if (error.message.includes('insufficient funds')) {
                errorMessage = 'Insufficient funds for transaction';
            }
            
            alert(errorMessage + ': ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    // End election
    const endElection = async (electionId) => {
        if (!contract) return;
        
        setLoading(true);
        try {
            const tx = await contract.endElection(electionId);
            const receipt = await tx.wait();
            
            alert('Election ended successfully!');
            await loadElections(false);
            
        } catch (error) {
            console.error('Error ending election:', error);
            let errorMessage = 'Failed to end election';
            
            if (error.message.includes('not the owner')) {
                errorMessage = 'Only the election owner can end this election';
            } else if (error.message.includes('user rejected')) {
                errorMessage = 'Transaction was rejected';
            }
            
            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Manual refresh function
    const refreshElections = async () => {
        await loadElections(true);
        setRefreshTrigger(prev => prev + 1);
    };
    
    // Load elections when contract or account changes
    useEffect(() => {
        if (contract && account) {
            loadElections(true);
        }
    }, [contract, account, loadElections]);

    // Show login if not connected
    if (!account) {
        return <Login connectWallet={connectWallet} error={error} />;
    }

    return (
        <div className="voting-app">
            <Connected 
                account={account} 
                onDisconnect={disconnectWallet}
                onRefresh={refreshElections}
                loading={loading}
            />
            
            {error && (
                <div className="error-banner">
                    ⚠️ {error}
                </div>
            )}

            {/* Create New Election */}
            <div className="create-election-section">
                <h2>Create New Election</h2>
                <div className="election-form">
                    <div className="form-group">
                        <label>Election Name</label>
                        <input
                            type="text"
                            placeholder="Enter election name"
                            value={newElectionName}
                            onChange={(e) => setNewElectionName(e.target.value)}
                            className="form-input"
                        />
                    </div>
                    <div className="form-group">
                        <label>Candidates</label>
                        <input
                            type="text"
                            placeholder="Enter candidates separated by commas (e.g., Alice, Bob, Charlie)"
                            value={newCandidates}
                            onChange={(e) => setNewCandidates(e.target.value)}
                            className="form-input"
                        />
                    </div>
                    <button
                        onClick={createElection}
                        disabled={loading || !newElectionName || !newCandidates}
                        className="create-btn"
                    >
                        {loading ? (
                            <>
                                <span className="spinner"></span>
                                Creating...
                            </>
                        ) : (
                            <>
                                <span>🗳️</span>
                                Create Election
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Elections List */}
            <div className="elections-section">
                <div className="section-header">
                    <h2>Elections ({elections.length})</h2>
                </div>
                
                {loading && elections.length === 0 ? (
                    <div className="loading-state">
                        <div className="spinner large"></div>
                        <p>Loading elections...</p>
                    </div>
                ) : elections.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">🗳️</div>
                        <h3>No elections found</h3>
                        <p>Create your first election above to get started!</p>
                    </div>
                ) : (
                    <div className="elections-grid">
                        {elections.map(election => (
                            <div key={`${election.id}-${refreshTrigger}`} className={`election-card ${!election.active ? 'ended' : ''}`}>
                                <div className="election-header">
                                    <h3>{election.name}</h3>
                                    <div className="election-meta">
                                        <span className={`status-badge ${election.active ? 'active' : 'ended'}`}>
                                            {election.active ? '🟢 Active' : '🔴 Ended'}
                                        </span>
                                        <span className="election-id">ID: {election.id}</span>
                                    </div>
                                </div>
                                
                                <div className="candidates-section">
                                    <h4>Results</h4>
                                    <div className="candidates-list">
                                        {election.candidates.map(candidate => (
                                            <div key={candidate.name} className="candidate-item">
                                                <span className="candidate-name">{candidate.name}</span>
                                                <span className="vote-count">{candidate.votes} votes</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {election.active && (
                                    <div className="voting-section">
                                        {election.userHasVoted ? (
                                            <div className="voted-message">
                                                ✅ You have already voted in this election
                                            </div>
                                        ) : (
                                            <div className="vote-buttons">
                                                <h4>Cast Your Vote</h4>
                                                <div className="vote-options">
                                                    {election.candidates.map(candidate => (
                                                        <button 
                                                            key={candidate.name}
                                                            onClick={() => vote(election.id, candidate.name)}
                                                            disabled={loading}
                                                            className="vote-btn"
                                                        >
                                                            {loading ? '⏳' : '🗳️'} {candidate.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {election.owner.toLowerCase() === account.toLowerCase() && (
                                            <div className="owner-actions">
                                                <button
                                                    onClick={() => endElection(election.id)}
                                                    disabled={loading}
                                                    className="end-election-btn"
                                                >
                                                    {loading ? 'Processing...' : 'End Election'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="contract-info">
                <h4>Contract Information</h4>
                <div className="contract-details">
                    <p><strong>Address:</strong> {CONTRACT_ADDRESS}</p>
                    <p><strong>Network:</strong> Sepolia Testnet</p>
                    <a 
                        href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="etherscan-link"
                    >
                        View on Etherscan ↗
                    </a>
                </div>
            </div>
        </div>
    );
}

export default VotingApp;