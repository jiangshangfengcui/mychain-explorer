import { SigningStargateClient, StargateClient } from '@cosmjs/stargate';
import { Tendermint34Client } from '@cosmjs/tendermint-rpc';
import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';
import { coins, GasPrice } from '@cosmjs/stargate';
import axios from 'axios';
import { Buffer } from 'buffer';
import { WalletInfo, Transaction, Block, ChainInfo, ValidatorInfo, FaucetResponse } from '../types/blockchain';

// 配置常量
const RPC_ENDPOINT = 'http://0.0.0.0:26657';
const REST_ENDPOINT = 'http://0.0.0.0:1317';
const FAUCET_ENDPOINT = 'http://0.0.0.0:4500';
const CHAIN_ID = 'mychain';
const DEFAULT_DENOM = 'token'; // 根据你的链配置调整
const GAS_PRICE = GasPrice.fromString('0.025' + DEFAULT_DENOM);

class BlockchainService {
  private stargateClient: StargateClient | null = null;
  private tmClient: Tendermint34Client | null = null;

  // 初始化客户端连接
  async initClients(): Promise<void> {
    try {
      this.tmClient = await Tendermint34Client.connect(RPC_ENDPOINT);
      this.stargateClient = await StargateClient.connect(RPC_ENDPOINT);
    } catch (error) {
      console.error('Failed to initialize blockchain clients:', error);
      throw error;
    }
  }

  // 生成新的钱包地址
  async generateWallet(): Promise<WalletInfo> {
    try {
      const wallet = await DirectSecp256k1HdWallet.generate(12, { prefix: 'cosmos' });
      const accounts = await wallet.getAccounts();
      const mnemonic = wallet.mnemonic;
      
      const walletInfo: WalletInfo = {
        address: accounts[0].address,
        publicKey: Buffer.from(accounts[0].pubkey).toString('hex'),
        mnemonic: mnemonic,
      };

      // 获取余额
      const balance = await this.getBalance(walletInfo.address);
      walletInfo.balance = balance;

      return walletInfo;
    } catch (error) {
      console.error('Failed to generate wallet:', error);
      throw error;
    }
  }

  // 从助记词恢复钱包
  async importWalletFromMnemonic(mnemonic: string): Promise<WalletInfo> {
    try {
      const wallet = await DirectSecp256k1HdWallet.fromMnemonic(mnemonic, { prefix: 'cosmos' });
      const accounts = await wallet.getAccounts();
      
      const walletInfo: WalletInfo = {
        address: accounts[0].address,
        publicKey: Buffer.from(accounts[0].pubkey).toString('hex'),
        mnemonic: mnemonic,
      };

      // 获取余额
      const balance = await this.getBalance(walletInfo.address);
      walletInfo.balance = balance;

      return walletInfo;
    } catch (error) {
      console.error('Failed to import wallet from mnemonic:', error);
      throw error;
    }
  }

  // 获取地址余额
  async getBalance(address: string): Promise<string> {
    try {
      if (!this.stargateClient) {
        await this.initClients();
      }
      
      const balance = await this.stargateClient!.getBalance(address, DEFAULT_DENOM);
      return balance ? balance.amount : '0';
    } catch (error) {
      console.error('Failed to get balance:', error);
      return '0';
    }
  }

  // 发送代币
  async sendTokens(
    fromMnemonic: string, 
    toAddress: string, 
    amount: string, 
    memo?: string
  ): Promise<string> {
    try {
      const wallet = await DirectSecp256k1HdWallet.fromMnemonic(fromMnemonic, { prefix: 'cosmos' });
      const signingClient = await SigningStargateClient.connectWithSigner(RPC_ENDPOINT, wallet, {
        gasPrice: GAS_PRICE,
      });

      const accounts = await wallet.getAccounts();
      const fromAddress = accounts[0].address;

      const sendTokens = coins(amount, DEFAULT_DENOM);
      const fee = {
        amount: coins('1', DEFAULT_DENOM),
        gas: '200000',
      };

      const result = await signingClient.sendTokens(
        fromAddress,
        toAddress,
        sendTokens,
        fee,
        memo
      );

      return result.transactionHash;
    } catch (error) {
      console.error('Failed to send tokens:', error);
      throw error;
    }
  }

  // 获取交易详情
  async getTransaction(txHash: string): Promise<Transaction | null> {
    try {
      if (!this.stargateClient) {
        await this.initClients();
      }

      const tx = await this.stargateClient!.getTx(txHash);
      if (!tx) return null;

      // 解析交易信息
      const transaction: Transaction = {
        hash: tx.hash,
        height: tx.height,
        timestamp: new Date().toISOString(), // 实际应该从区块中获取时间戳
        from: '', // 需要从交易消息中解析
        to: '',   // 需要从交易消息中解析
        amount: '0',
        denom: DEFAULT_DENOM,
        fee: tx.gasUsed.toString(),
        status: tx.code === 0 ? 'success' : 'failed',
        memo: '',
      };

      return transaction;
    } catch (error) {
      console.error('Failed to get transaction:', error);
      return null;
    }
  }

  // 获取地址交易历史
  async getTransactionHistory(address: string, limit: number = 10): Promise<Transaction[]> {
    try {
      // 获取发送的交易 (作为发送方)
      const sentResponse = await axios.get(`${REST_ENDPOINT}/cosmos/tx/v1beta1/txs`, {
        params: {
          'events': `transfer.sender='${address}'`,
          'pagination.limit': limit,
          'order_by': 'ORDER_BY_DESC',
        },
      });

      // 获取接收的交易 (作为接收方)
      const receivedResponse = await axios.get(`${REST_ENDPOINT}/cosmos/tx/v1beta1/txs`, {
        params: {
          'events': `transfer.recipient='${address}'`,
          'pagination.limit': limit,
          'order_by': 'ORDER_BY_DESC',
        },
      });

      const sentTxs = sentResponse.data.tx_responses || [];
      const receivedTxs = receivedResponse.data.tx_responses || [];
      const allTxs = [...sentTxs, ...receivedTxs];

      // 去重并解析交易
      const uniqueTxs = allTxs.reduce((acc: any[], tx: any) => {
        if (!acc.find(t => t.txhash === tx.txhash)) {
          acc.push(tx);
        }
        return acc;
      }, []);

      const transactions: Transaction[] = uniqueTxs.map((tx: any) => {
        // 解析交易消息中的发送方和接收方
        let from = '';
        let to = '';
        let amount = '0';

        try {
          if (tx.tx?.body?.messages?.length > 0) {
            const msg = tx.tx.body.messages[0];
            if (msg['@type'] === '/cosmos.bank.v1beta1.MsgSend') {
              from = msg.from_address;
              to = msg.to_address;
              if (msg.amount?.length > 0) {
                amount = msg.amount[0].amount;
              }
            }
          }
        } catch (e) {
          console.warn('Failed to parse transaction message:', e);
        }

        return {
          hash: tx.txhash,
          height: parseInt(tx.height),
          timestamp: tx.timestamp || new Date().toISOString(),
          from: from,
          to: to,
          amount: amount,
          denom: DEFAULT_DENOM,
          fee: tx.gas_used || '0',
          status: tx.code === 0 ? 'success' : 'failed',
          memo: tx.tx?.body?.memo || '',
        };
      });

      // 按时间戳排序
      transactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      return transactions.slice(0, limit);
    } catch (error) {
      console.error('Failed to get transaction history:', error);
      return [];
    }
  }

  // 获取当前区块高度
  async getCurrentBlockHeight(): Promise<number> {
    try {
      if (!this.tmClient) {
        await this.initClients();
      }

      const status = await this.tmClient!.status();
      return status.syncInfo.latestBlockHeight;
    } catch (error) {
      console.error('Failed to get block height:', error);
      return 0;
    }
  }

  // 获取区块信息
  async getBlock(height?: number): Promise<Block | null> {
    try {
      if (!this.tmClient) {
        await this.initClients();
      }

      const block = height 
        ? await this.tmClient!.block(height)
        : await this.tmClient!.block();

      const blockInfo: Block = {
        height: block.block.header.height,
        hash: Buffer.from(block.blockId.hash).toString('hex'),
        timestamp: block.block.header.time.toISOString(),
        proposer: Buffer.from(block.block.header.proposerAddress).toString('hex'),
        numTxs: block.block.txs?.length || 0,
      };

      return blockInfo;
    } catch (error) {
      console.error('Failed to get block:', error);
      return null;
    }
  }

  // 获取链信息
  async getChainInfo(): Promise<ChainInfo | null> {
    try {
      if (!this.tmClient) {
        await this.initClients();
      }

      const status = await this.tmClient!.status();
      const validatorsResponse = await this.tmClient!.validators({});

      const chainInfo: ChainInfo = {
        chainId: status.nodeInfo.network,
        height: status.syncInfo.latestBlockHeight,
        blockTime: 6, // 平均出块时间，秒
        validators: validatorsResponse.validators.length,
        bondedTokens: '0', // 需要从 staking module 获取
      };

      return chainInfo;
    } catch (error) {
      console.error('Failed to get chain info:', error);
      return null;
    }
  }

  // 获取验证者列表
  async getValidators(): Promise<ValidatorInfo[]> {
    try {
      const response = await axios.get(`${REST_ENDPOINT}/cosmos/staking/v1beta1/validators`);
      
      const validators: ValidatorInfo[] = response.data.validators?.map((validator: any) => ({
        operatorAddress: validator.operator_address,
        consensusPubkey: validator.consensus_pubkey?.key || '',
        jailed: validator.jailed,
        status: validator.status,
        tokens: validator.tokens,
        delegatorShares: validator.delegator_shares,
        description: {
          moniker: validator.description?.moniker || '',
          identity: validator.description?.identity || '',
          website: validator.description?.website || '',
          details: validator.description?.details || '',
        },
        commission: {
          rate: validator.commission?.commission_rates?.rate || '0',
          maxRate: validator.commission?.commission_rates?.max_rate || '0',
          maxChangeRate: validator.commission?.commission_rates?.max_change_rate || '0',
        },
      })) || [];

      return validators;
    } catch (error) {
      console.error('Failed to get validators:', error);
      return [];
    }
  }

  // 从水龙头获取测试代币
  async requestFromFaucet(address: string): Promise<FaucetResponse> {
    try {
      const response = await axios.post(`${FAUCET_ENDPOINT}/faucet`, {
        address: address,
        coins: [`100${DEFAULT_DENOM}`],
      });

      return {
        success: true,
        message: 'Tokens sent successfully',
        amount: '100',
        txHash: response.data.txhash,
      };
    } catch (error: any) {
      console.error('Failed to request from faucet:', error);
      return {
        success: false,
        message: error.response?.data?.error || 'Failed to request tokens from faucet',
      };
    }
  }

  // 委托代币给验证者
  async delegateTokens(
    delegatorMnemonic: string,
    validatorAddress: string,
    amount: string
  ): Promise<string> {
    try {
      const wallet = await DirectSecp256k1HdWallet.fromMnemonic(delegatorMnemonic, { prefix: 'cosmos' });
      const signingClient = await SigningStargateClient.connectWithSigner(RPC_ENDPOINT, wallet, {
        gasPrice: GAS_PRICE,
      });

      const accounts = await wallet.getAccounts();
      const delegatorAddress = accounts[0].address;

      const delegateMsg = {
        typeUrl: '/cosmos.staking.v1beta1.MsgDelegate',
        value: {
          delegatorAddress: delegatorAddress,
          validatorAddress: validatorAddress,
          amount: {
            denom: DEFAULT_DENOM,
            amount: amount,
          },
        },
      };

      const fee = {
        amount: coins('5000', DEFAULT_DENOM),
        gas: '200000',
      };

      const result = await signingClient.signAndBroadcast(
        delegatorAddress,
        [delegateMsg],
        fee
      );

      return result.transactionHash;
    } catch (error) {
      console.error('Failed to delegate tokens:', error);
      throw error;
    }
  }

  // 监听新区块
  async subscribeToBlocks(callback: (block: Block) => void): Promise<void> {
    try {
      if (!this.tmClient) {
        await this.initClients();
      }

      // 监听新区块事件
      const stream = this.tmClient!.subscribeNewBlock();
      
      stream.addListener({
        next: async (event) => {
          const block = await this.getBlock(event.header.height);
          if (block) {
            callback(block);
          }
        },
        error: (error) => {
          console.error('Block subscription error:', error);
        },
        complete: () => {
          console.log('Block subscription completed');
        },
      });
    } catch (error) {
      console.error('Failed to subscribe to blocks:', error);
    }
  }

  // 断开连接
  async disconnect(): Promise<void> {
    try {
      if (this.tmClient) {
        this.tmClient.disconnect();
      }
    } catch (error) {
      console.error('Failed to disconnect clients:', error);
    }
  }
}

// 导出单例实例
export const blockchainService = new BlockchainService();