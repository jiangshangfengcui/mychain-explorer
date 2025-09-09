import React, { useState } from 'react';
import { useWallet } from '../contexts/WalletContext';
import { blockchainService } from '../services/blockchainService';

const WalletManagement: React.FC = () => {
  const { state, dispatch } = useWallet();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importMnemonic, setImportMnemonic] = useState('');
  const [generatedWallet, setGeneratedWallet] = useState<any>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 生成新钱包
  const handleCreateWallet = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const newWallet = await blockchainService.generateWallet();
      setGeneratedWallet(newWallet);
      dispatch({ type: 'ADD_WALLET', payload: newWallet });
      
      // 如果没有当前钱包，设置为当前钱包
      if (!state.currentWallet) {
        dispatch({ type: 'SET_CURRENT_WALLET', payload: newWallet });
      }
      
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
    dispatch({ type: 'SET_LOADING', payload: false });
  };

  // 导入钱包
  const handleImportWallet = async () => {
    if (!importMnemonic.trim()) {
      dispatch({ type: 'SET_ERROR', payload: '请输入助记词' });
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const importedWallet = await blockchainService.importWalletFromMnemonic(importMnemonic);
      
      // 检查钱包是否已存在
      const existingWallet = state.wallets.find(w => w.address === importedWallet.address);
      if (existingWallet) {
        dispatch({ type: 'SET_ERROR', payload: '该钱包已存在' });
        dispatch({ type: 'SET_LOADING', payload: false });
        return;
      }
      
      dispatch({ type: 'ADD_WALLET', payload: importedWallet });
      
      // 如果没有当前钱包，设置为当前钱包
      if (!state.currentWallet) {
        dispatch({ type: 'SET_CURRENT_WALLET', payload: importedWallet });
      }
      
      setImportMnemonic('');
      setShowImportModal(false);
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
    dispatch({ type: 'SET_LOADING', payload: false });
  };

  // 切换当前钱包
  const handleSwitchWallet = (wallet: any) => {
    dispatch({ type: 'SET_CURRENT_WALLET', payload: wallet });
  };

  // 删除钱包
  const handleRemoveWallet = (address: string) => {
    if (window.confirm('确定要删除该钱包吗？')) {
      dispatch({ type: 'REMOVE_WALLET', payload: address });
    }
  };

  // 刷新所有钱包余额
  const handleRefreshBalances = async () => {
    setIsRefreshing(true);
    try {
      for (const wallet of state.wallets) {
        const balance = await blockchainService.getBalance(wallet.address);
        dispatch({ 
          type: 'UPDATE_WALLET_BALANCE', 
          payload: { address: wallet.address, balance } 
        });
      }
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
    setIsRefreshing(false);
  };

  // 从水龙头获取代币
  const handleRequestFromFaucet = async (address: string) => {
    try {
      const result = await blockchainService.requestFromFaucet(address);
      if (result.success) {
        alert(`成功获取测试代币！交易哈希: ${result.txHash}`);
        // 刷新余额
        const balance = await blockchainService.getBalance(address);
        dispatch({ 
          type: 'UPDATE_WALLET_BALANCE', 
          payload: { address, balance } 
        });
      } else {
        alert(`获取代币失败: ${result.message}`);
      }
    } catch (error: any) {
      alert(`获取代币失败: ${error.message}`);
    }
  };

  return (
    <div className="wallet-management">
      <div className="wallet-header">
        <h2>钱包管理</h2>
        <div className="wallet-actions">
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
            disabled={state.isLoading}
          >
            创建钱包
          </button>
          <button 
            onClick={() => setShowImportModal(true)}
            className="btn-secondary"
            disabled={state.isLoading}
          >
            导入钱包
          </button>
          <button 
            onClick={handleRefreshBalances}
            className="btn-refresh"
            disabled={isRefreshing || state.wallets.length === 0}
          >
            {isRefreshing ? '刷新中...' : '刷新余额'}
          </button>
        </div>
      </div>

      {state.error && (
        <div className="error-message">
          <span>⚠️ {state.error}</span>
          <button onClick={() => dispatch({ type: 'SET_ERROR', payload: null })}>×</button>
        </div>
      )}

      {state.currentWallet && (
        <div className="current-wallet">
          <h3>当前钱包</h3>
          <div className="wallet-card active">
            <div className="wallet-info">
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
              <div className="wallet-actions">
                <button 
                  onClick={() => handleRequestFromFaucet(state.currentWallet!.address)}
                  className="btn-faucet"
                >
                  获取测试代币
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="wallets-list">
        <h3>所有钱包 ({state.wallets.length})</h3>
        {state.wallets.length === 0 ? (
          <div className="empty-state">
            <p>暂无钱包，请创建或导入钱包</p>
          </div>
        ) : (
          <div className="wallets-grid">
            {state.wallets.map((wallet) => (
              <div 
                key={wallet.address} 
                className={`wallet-card ${state.currentWallet?.address === wallet.address ? 'active' : ''}`}
              >
                <div className="wallet-info">
                  <div className="wallet-address">
                    <strong>地址:</strong> 
                    <span className="address-display">
                      <span title={wallet.address}>
                        {wallet.address.slice(0, 10)}...{wallet.address.slice(-8)}
                      </span>
                      <button 
                        className="copy-btn" 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(wallet.address);
                          alert('地址已复制到剪贴板');
                        }}
                        title="复制地址"
                      >
                        📋
                      </button>
                    </span>
                  </div>
                  <div className="wallet-balance">
                    <strong>余额:</strong> {wallet.balance || '0'} token
                  </div>
                </div>
                <div className="wallet-actions">
                  {state.currentWallet?.address !== wallet.address && (
                    <button 
                      onClick={() => handleSwitchWallet(wallet)}
                      className="btn-switch"
                    >
                      切换
                    </button>
                  )}
                  <button 
                    onClick={() => handleRequestFromFaucet(wallet.address)}
                    className="btn-faucet"
                  >
                    水龙头
                  </button>
                  <button 
                    onClick={() => handleRemoveWallet(wallet.address)}
                    className="btn-danger"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 创建钱包模态框 */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>创建新钱包</h3>
              <button 
                onClick={() => {
                  setShowCreateModal(false);
                  setGeneratedWallet(null);
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              {!generatedWallet ? (
                <div>
                  <p>点击下面按钮生成新的钱包地址和助记词</p>
                  <button 
                    onClick={handleCreateWallet}
                    className="btn-primary"
                    disabled={state.isLoading}
                  >
                    {state.isLoading ? '生成中...' : '生成钱包'}
                  </button>
                </div>
              ) : (
                <div>
                  <h4>钱包已生成！</h4>
                  <div className="generated-wallet-info">
                    <div className="info-item">
                      <strong>地址:</strong>
                      <div className="value address-display">
                        {generatedWallet.address}
                        <button 
                          className="copy-btn" 
                          onClick={() => {
                            navigator.clipboard.writeText(generatedWallet.address);
                            alert('地址已复制到剪贴板');
                          }}
                          title="复制地址"
                        >
                          📋
                        </button>
                      </div>
                    </div>
                    <div className="info-item">
                      <strong>助记词 (请安全保存):</strong>
                      <div className="value mnemonic">{generatedWallet.mnemonic}</div>
                    </div>
                  </div>
                  <div className="warning">
                    ⚠️ 请妥善保存助记词，这是恢复钱包的唯一方式！
                  </div>
                  <button 
                    onClick={() => {
                      setShowCreateModal(false);
                      setGeneratedWallet(null);
                    }}
                    className="btn-primary"
                  >
                    我已安全保存
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 导入钱包模态框 */}
      {showImportModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>导入钱包</h3>
              <button 
                onClick={() => {
                  setShowImportModal(false);
                  setImportMnemonic('');
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div>
                <label htmlFor="mnemonic">助记词 (12个单词，空格分隔):</label>
                <textarea
                  id="mnemonic"
                  value={importMnemonic}
                  onChange={(e) => setImportMnemonic(e.target.value)}
                  placeholder="输入12个助记词，用空格分隔..."
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button 
                  onClick={handleImportWallet}
                  className="btn-primary"
                  disabled={state.isLoading || !importMnemonic.trim()}
                >
                  {state.isLoading ? '导入中...' : '导入钱包'}
                </button>
                <button 
                  onClick={() => {
                    setShowImportModal(false);
                    setImportMnemonic('');
                  }}
                  className="btn-secondary"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletManagement;