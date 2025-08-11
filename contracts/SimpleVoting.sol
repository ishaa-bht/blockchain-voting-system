// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SimpleVoting {
    struct Election {
        string name;
        string[] candidates;
        bool active;
        address owner;
    }

    mapping(uint256 => Election) public elections;
    mapping(uint256 => mapping(string => uint256)) public votes;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    uint256 public electionCount;

    event ElectionCreated(uint256 indexed electionId, string name);
    event VoteCast(uint256 indexed electionId, string candidate, address voter);

    function createElection(string memory _name, string[] memory _candidates) public {
        electionCount++;
        elections[electionCount] = Election({
            name: _name,
            candidates: _candidates,
            active: true,
            owner: msg.sender
        });

        emit ElectionCreated(electionCount, _name);
    }

    function vote(uint256 _electionId, string memory _candidate) public {
        Election storage election = elections[_electionId];
        require(election.active, "Election is not active");
        require(!hasVoted[_electionId][msg.sender], "You have already voted");
        require(isValidCandidate(_electionId, _candidate), "Invalid candidate");

        votes[_electionId][_candidate]++;
        hasVoted[_electionId][msg.sender] = true;

        emit VoteCast(_electionId, _candidate, msg.sender);
    }

    function getVotes(uint256 _electionId, string memory _candidate) public view returns (uint256) {
        return votes[_electionId][_candidate];
    }

    function getCandidates(uint256 _electionId) public view returns (string[] memory) {
        return elections[_electionId].candidates;
    }

    function hasVotedForElection(uint256 _electionId, address _voter) public view returns (bool) {
        return hasVoted[_electionId][_voter];
    }

    function isValidCandidate(uint256 _electionId, string memory _candidate) internal view returns (bool) {
        string[] memory candidates = elections[_electionId].candidates;
        for (uint i = 0; i < candidates.length; i++) {
            if (keccak256(bytes(candidates[i])) == keccak256(bytes(_candidate))) {
                return true;
            }
        }
        return false;
    }

    function endElection(uint256 _electionId) public {
        Election storage election = elections[_electionId];
        require(msg.sender == election.owner, "Only owner can end election");
        election.active = false;
    }
}
