import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';
import { blockchainService } from '../services/blockchainService';
import { Transaction } from '../types/blockchain';

const TransactionManager: React.FC = () => {
  const { state } = useWallet();
  const [showSendModal, setShowSendModal] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoadingTxs, setIsLoadingTxs] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [showTxDetailModal, setShowTxDetailModal] = useState(false);
  
  // 发送交易表单状态
  const [sendForm, setSendForm] = useState({
    toAddress: '',
    amount: '',
    memo: '',
    mnemonic: '',
  });
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  // 加载交易历史
  const loadTransactionHistory = async () => {
    if (!state.currentWallet) return;
    
    setIsLoadingTxs(true);
    try {
      const txHistory = await blockchainService.getTransactionHistory(
        state.currentWallet.address, 
        20
      );
      setTransactions(txHistory);
    } catch (error: any) {
      console.error('Failed to load transaction history:', error);
    }
    setIsLoadingTxs(false);
  };

  // 组件挂载时加载交易历史
  useEffect(() => {
    if (state.currentWallet) {
      loadTransactionHistory();
    }
  }, [state.currentWallet]);

  // 发送代币
  const handleSendTokens = async () => {
    if (!sendForm.toAddress || !sendForm.amount || !sendForm.mnemonic) {
      setSendError('请填写所有必填字段');
      return;
    }

    // 验证地址格式
    if (!sendForm.toAddress.startsWith('cosmos')) {
      setSendError('无效的接收地址格式');
      return;
    }

    // 验证金额
    const amount = parseFloat(sendForm.amount);
    if (isNaN(amount) || amount <= 0) {
      setSendError('请输入有效的发送金额');
      return;
    }

    setIsSending(true);
    setSendError(null);
    setSendResult(null);

    try {
      // 将金额转换为最小单位（假设小数点后6位）
      const amountInMicroTokens = Math.floor(amount * 1000000).toString();
      
      const txHash = await blockchainService.sendTokens(
        sendForm.mnemonic,
        sendForm.toAddress,
        amountInMicroTokens,
        sendForm.memo
      );

      setSendResult(txHash);
      
      // 重置表单
      setSendForm({
        toAddress: '',
        amount: '',
        memo: '',
        mnemonic: '',
      });

      // 延迟2秒后刷新交易历史和余额
      setTimeout(() => {
        loadTransactionHistory();
        // 刷新当前钱包余额
        if (state.currentWallet) {
          blockchainService.getBalance(state.currentWallet.address).then(balance => {
            // 这里需要从 context 获取 dispatch 来更新余额
          });
        }
      }, 2000);

    } catch (error: any) {
      setSendError(error.message || '发送交易失败');
    }
    setIsSending(false);
  };

  // 查询交易详情
  const handleQueryTransaction = async (txHash: string) => {
    try {
      const tx = await blockchainService.getTransaction(txHash);
      if (tx) {
        setSelectedTx(tx);
        setShowTxDetailModal(true);
      } else {
        alert('未找到该交易');
      }
    } catch (error: any) {
      alert(`查询交易失败: ${error.message}`);
    }
  };

  // 显示交易详情
  const showTransactionDetail = (tx: Transaction) => {
    setSelectedTx(tx);
    setShowTxDetailModal(true);
  };

  // 格式化金额显示
  const formatAmount = (amount: string, denom: string) => {
    const numAmount = parseInt(amount);
    const formattedAmount = (numAmount / 1000000).toFixed(6); // 假设6位小数
    return `${formattedAmount} ${denom}`;
  };

  // 格式化时间显示
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  // 格式化地址显示
  const formatAddress = (address: string) => {
    return `${address.slice(0, 10)}...${address.slice(-8)}`;
  };

  return (
    <div className="transaction-manager">
      <div className="transaction-header">
        <h2>交易管理</h2>
        <div className="transaction-actions">
          <button 
            onClick={() => setShowSendModal(true)}
            className="btn-primary"
            disabled={!state.currentWallet}
          >
            发送代币
          </button>
          <button 
            onClick={loadTransactionHistory}
            className="btn-secondary"
            disabled={!state.currentWallet || isLoadingTxs}
          >
            {isLoadingTxs ? '加载中...' : '刷新历史'}
          </button>
        </div>
      </div>

      {!state.currentWallet && (
        <div className="no-wallet-message">
          <p>请先选择或创建一个钱包</p>
        </div>
      )}

      {state.currentWallet && (
        <div className="current-wallet-info">
          <h3>当前钱包</h3>
          <div className="wallet-summary">
            <div className="wallet-address">
              <strong>地址:</strong> 
              <span className="address-display">
                {state.currentWallet.address}
                <button 
                  className="copy-btn" 
                  onClick={() => {
                    navigator.clipboard.writeText(state.currentWallet!.address);
                    alert('地址已复制到剪贴板');
                  }}
                  title="复制地址"
                >
                  📋
                </button>
              </span>
            </div>
            <div className="wallet-balance">
              <strong>余额:</strong> {state.currentWallet.balance || '0'} token
            </div>
          </div>
        </div>
      )}

      {/* 交易历史 */}
      <div className="transaction-history">
        <h3>交易历史</h3>
        {isLoadingTxs ? (
          <div className="loading">加载交易历史中...</div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">暂无交易记录</div>
        ) : (
          <div className="transactions-list">
            {transactions.map((tx) => (
              <div key={tx.hash} className={`transaction-item ${tx.status}`}>
                <div className="tx-header">
                  <div className="tx-hash">
                    <strong>交易哈希:</strong> 
                    <span 
                      title={tx.hash}
                      className="clickable address-display"
                      onClick={() => showTransactionDetail(tx)}
                    >
                      {formatAddress(tx.hash)}
                      <button 
                        className="copy-btn" 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(tx.hash);
                          alert('交易哈希已复制到剪贴板');
                        }}
                        title="复制交易哈希"
                      >
                        📋
                      </button>
                    </span>
                  </div>
                  <div className={`tx-status ${tx.status}`}>
                    {tx.status === 'success' ? '✅ 成功' : 
                     tx.status === 'failed' ? '❌ 失败' : '⏳ 待确认'}
                  </div>
                </div>
                <div className="tx-details">
                  <div className="tx-info">
                    <div className="tx-addresses">
                      <div><strong>从:</strong> 
                        <span className="address-display">
                          {formatAddress(tx.from)}
                          <button 
                            className="copy-btn" 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(tx.from);
                              alert('地址已复制到剪贴板');
                            }}
                            title="复制地址"
                          >
                            📋
                          </button>
                        </span>
                      </div>
                      <div><strong>到:</strong> 
                        <span className="address-display">
                          {formatAddress(tx.to)}
                          <button 
                            className="copy-btn" 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(tx.to);
                              alert('地址已复制到剪贴板');
                            }}
                            title="复制地址"
                          >
                            📋
                          </button>
                        </span>
                      </div>
                    </div>
                    <div className="tx-amount">
                      <strong>金额:</strong> {formatAmount(tx.amount, tx.denom)}
                    </div>
                  </div>
                  <div className="tx-meta">
                    <div className="tx-time">
                      <strong>时间:</strong> {formatTime(tx.timestamp)}
                    </div>
                    <div className="tx-height">
                      <strong>区块高度:</strong> {tx.height}
                    </div>
                    {tx.memo && (
                      <div className="tx-memo">
                        <strong>备注:</strong> {tx.memo}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 发送代币模态框 */}
      {showSendModal && (
        <div className="modal-overlay">
          <div className="modal large">
            <div className="modal-header">
              <h3>发送代币</h3>
              <button 
                onClick={() => {
                  setShowSendModal(false);
                  setSendForm({ toAddress: '', amount: '', memo: '', mnemonic: '' });
                  setSendResult(null);
                  setSendError(null);
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              {sendResult ? (
                <div className="send-success">
                  <h4>✅ 交易发送成功！</h4>
                  <div className="tx-result">
                    <div><strong>交易哈希:</strong></div>
                    <div className="tx-hash-result address-display">
                      {sendResult}
                      <button 
                        className="copy-btn" 
                        onClick={() => {
                          navigator.clipboard.writeText(sendResult!);
                          alert('交易哈希已复制到剪贴板');
                        }}
                        title="复制交易哈希"
                      >
                        📋
                      </button>
                    </div>
                  </div>
                  <p>交易已提交到网络，请等待确认...</p>
                  <button 
                    onClick={() => {
                      setShowSendModal(false);
                      setSendResult(null);
                    }}
                    className="btn-primary"
                  >
                    关闭
                  </button>
                </div>
              ) : (
                <div className="send-form">
                  <div className="form-group">
                    <label htmlFor="toAddress">接收地址 *</label>
                    <input
                      type="text"
                      id="toAddress"
                      value={sendForm.toAddress}
                      onChange={(e) => setSendForm({...sendForm, toAddress: e.target.value})}
                      placeholder="cosmos1..."
                      disabled={isSending}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="amount">发送金额 (token) *</label>
                    <input
                      type="number"
                      id="amount"
                      value={sendForm.amount}
                      onChange={(e) => setSendForm({...sendForm, amount: e.target.value})}
                      placeholder="0.000000"
                      step="0.000001"
                      disabled={isSending}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="memo">备注 (可选)</label>
                    <input
                      type="text"
                      id="memo"
                      value={sendForm.memo}
                      onChange={(e) => setSendForm({...sendForm, memo: e.target.value})}
                      placeholder="交易备注..."
                      disabled={isSending}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="mnemonic">钱包助记词 * (用于签名交易)</label>
                    <textarea
                      id="mnemonic"
                      value={sendForm.mnemonic}
                      onChange={(e) => setSendForm({...sendForm, mnemonic: e.target.value})}
                      placeholder="输入12个助记词用于签名交易..."
                      rows={3}
                      disabled={isSending}
                    />
                  </div>

                  {sendError && (
                    <div className="error-message">
                      ⚠️ {sendError}
                    </div>
                  )}

                  <div className="form-info">
                    <p><strong>当前钱包余额:</strong> {state.currentWallet?.balance || '0'} token</p>
                    <p><strong>预估手续费:</strong> ~0.000001 token</p>
                  </div>

                  <div className="modal-actions">
                    <button 
                      onClick={handleSendTokens}
                      className="btn-primary"
                      disabled={isSending || !sendForm.toAddress || !sendForm.amount || !sendForm.mnemonic}
                    >
                      {isSending ? '发送中...' : '发送交易'}
                    </button>
                    <button 
                      onClick={() => setShowSendModal(false)}
                      className="btn-secondary"
                      disabled={isSending}
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 交易详情模态框 */}
      {showTxDetailModal && selectedTx && (
        <div className="modal-overlay">
          <div className="modal large">
            <div className="modal-header">
              <h3>交易详情</h3>
              <button 
                onClick={() => {
                  setShowTxDetailModal(false);
                  setSelectedTx(null);
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="transaction-detail">
                <div className="detail-section">
                  <h4>基本信息</h4>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="label">交易哈希:</span>
                      <span className="value address-display">
                        <span className="hash">{selectedTx.hash}</span>
                        <button 
                          className="copy-btn" 
                          onClick={() => {
                            navigator.clipboard.writeText(selectedTx.hash);
                            alert('交易哈希已复制到剪贴板');
                          }}
                          title="复制交易哈希"
                        >
                          📋
                        </button>
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">区块高度:</span>
                      <span className="value">{selectedTx.height}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">交易状态:</span>
                      <span className={`value tx-status ${selectedTx.status}`}>
                        {selectedTx.status === 'success' ? '✅ 成功' : 
                         selectedTx.status === 'failed' ? '❌ 失败' : '⏳ 待确认'}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">交易时间:</span>
                      <span className="value">{formatTime(selectedTx.timestamp)}</span>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>转账信息</h4>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="label">发送方:</span>
                      <span className="value address-display">
                        <span className="hash">{selectedTx.from}</span>
                        <button 
                          className="copy-btn" 
                          onClick={() => {
                            navigator.clipboard.writeText(selectedTx.from);
                            alert('地址已复制到剪贴板');
                          }}
                          title="复制地址"
                        >
                          📋
                        </button>
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">接收方:</span>
                      <span className="value address-display">
                        <span className="hash">{selectedTx.to}</span>
                        <button 
                          className="copy-btn" 
                          onClick={() => {
                            navigator.clipboard.writeText(selectedTx.to);
                            alert('地址已复制到剪贴板');
                          }}
                          title="复制地址"
                        >
                          📋
                        </button>
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">转账金额:</span>
                      <span className="value">{formatAmount(selectedTx.amount, selectedTx.denom)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">手续费:</span>
                      <span className="value">{selectedTx.fee} gas</span>
                    </div>
                  </div>
                </div>

                {selectedTx.memo && (
                  <div className="detail-section">
                    <h4>交易备注</h4>
                    <div className="memo-content">
                      {selectedTx.memo}
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button 
                  onClick={() => {
                    setShowTxDetailModal(false);
                    setSelectedTx(null);
                  }}
                  className="btn-primary"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionManager;