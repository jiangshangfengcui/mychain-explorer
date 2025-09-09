// 区块链相关类型定义
export interface WalletInfo {
  address: string;
  publicKey: string;
  privateKey?: string;
  mnemonic?: string;
  balance?: string;
}

export interface Transaction {
  hash: string;
  height: number;
  timestamp: string;
  from: string;
  to: string;
  amount: string;
  denom: string;
  fee: string;
  status: 'success' | 'failed' | 'pending';
  memo?: string;
}

export interface Block {
  height: number;
  hash: string;
  timestamp: string;
  proposer: string;
  numTxs: number;
  txs?: Transaction[];
}

export interface ChainInfo {
  chainId: string;
  height: number;
  blockTime: number;
  validators: number;
  bondedTokens: string;
}

export interface ValidatorInfo {
  operatorAddress: string;
  consensusPubkey: string;
  jailed: boolean;
  status: string;
  tokens: string;
  delegatorShares: string;
  description: {
    moniker: string;
    identity: string;
    website: string;
    details: string;
  };
  commission: {
    rate: string;
    maxRate: string;
    maxChangeRate: string;
  };
}

export interface FaucetResponse {
  success: boolean;
  message: string;
  amount?: string;
  txHash?: string;
}