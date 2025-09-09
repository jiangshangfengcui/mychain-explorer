import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';
import { blockchainService } from '../services/blockchainService';
import { ValidatorInfo } from '../types/blockchain';

const ValidatorManager: React.FC = () => {
  const { state } = useWallet();
  const [validators, setValidators] = useState<ValidatorInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // 委托相关状态
  const [showDelegateModal, setShowDelegateModal] = useState(false);
  const [selectedValidator, setSelectedValidator] = useState<ValidatorInfo | null>(null);
  const [delegateForm, setDelegateForm] = useState({
    amount: '',
    mnemonic: '',
  });
  const [isDelegating, setIsDelegating] = useState(false);
  const [delegateResult, setDelegateResult] = useState<string | null>(null);
  const [delegateError, setDelegateError] = useState<string | null>(null);

  // 加载验证者列表
  const loadValidators = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const validatorList = await blockchainService.getValidators();
      setValidators(validatorList);
    } catch (error: any) {
      setError(error.message);
    }
    
    setIsLoading(false);
  };

  // 组件挂载时加载验证者
  useEffect(() => {
    loadValidators();
  }, []);

  // 格式化代币数量
  const formatTokens = (tokens: string) => {
    const amount = parseInt(tokens);
    if (amount >= 1000000000000) {
      return `${(amount / 1000000000000).toFixed(2)}T`;
    } else if (amount >= 1000000000) {
      return `${(amount / 1000000000).toFixed(2)}B`;
    } else if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(2)}M`;
    } else if (amount >= 1000) {
      return `${(amount / 1000).toFixed(2)}K`;
    }
    return amount.toString();
  };

  // 格式化佣金率
  const formatCommissionRate = (rate: string) => {
    const rateNum = parseFloat(rate);
    return `${(rateNum * 100).toFixed(2)}%`;
  };

  // 获取验证者状态显示
  const getValidatorStatusDisplay = (status: string) => {
    switch (status) {
      case '3': // BOND_STATUS_BONDED
        return { text: '活跃', class: 'active' };
      case '2': // BOND_STATUS_UNBONDING
        return { text: '解绑中', class: 'unbonding' };
      case '1': // BOND_STATUS_UNBONDED
        return { text: '未绑定', class: 'unbonded' };
      default:
        return { text: '未知', class: 'unknown' };
    }
  };

  // 开始委托
  const handleDelegate = (validator: ValidatorInfo) => {
    setSelectedValidator(validator);
    setShowDelegateModal(true);
    setDelegateForm({ amount: '', mnemonic: '' });
    setDelegateError(null);
    setDelegateResult(null);
  };

  // 执行委托操作
  const handleExecuteDelegate = async () => {
    if (!selectedValidator || !delegateForm.amount || !delegateForm.mnemonic) {
      setDelegateError('请填写所有必填字段');
      return;
    }

    const amount = parseFloat(delegateForm.amount);
    if (isNaN(amount) || amount <= 0) {
      setDelegateError('请输入有效的委托金额');
      return;
    }

    setIsDelegating(true);
    setDelegateError(null);

    try {
      // 将金额转换为最小单位
      const amountInMicroTokens = Math.floor(amount * 1000000).toString();
      
      const txHash = await blockchainService.delegateTokens(
        delegateForm.mnemonic,
        selectedValidator.operatorAddress,
        amountInMicroTokens
      );

      setDelegateResult(txHash);
    } catch (error: any) {
      setDelegateError(error.message || '委托失败');
    }
    
    setIsDelegating(false);
  };

  return (
    <div className="validator-manager">
      <div className="validator-header">
        <h2>验证者 & 委托</h2>
        <div className="validator-actions">
          <button 
            onClick={loadValidators}
            className="btn-secondary"
            disabled={isLoading}
          >
            {isLoading ? '加载中...' : '刷新验证者'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {!state.currentWallet && (
        <div className="no-wallet-message">
          <p>💡 请先创建或选择钱包以进行委托操作</p>
        </div>
      )}

      {/* 验证者统计概览 */}
      <div className="validators-overview">
        <h3>验证者概览</h3>
        <div className="overview-stats">
          <div className="stat-card">
            <div className="stat-label">总验证者</div>
            <div className="stat-value">{validators.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">活跃验证者</div>
            <div className="stat-value">
              {validators.filter(v => v.status === '3' && !v.jailed).length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">监禁验证者</div>
            <div className="stat-value">
              {validators.filter(v => v.jailed).length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">总质押代币</div>
            <div className="stat-value">
              {formatTokens(validators.reduce((sum, v) => sum + parseInt(v.tokens || '0'), 0).toString())}
            </div>
          </div>
        </div>
      </div>

      {/* 验证者列表 */}
      <div className="validators-list">
        <h3>验证者列表</h3>
        {isLoading ? (
          <div className="loading">加载验证者数据中...</div>
        ) : validators.length === 0 ? (
          <div className="empty-state">暂无验证者数据</div>
        ) : (
          <div className="validators-table">
            <div className="table-header">
              <div className="col-validator">验证者</div>
              <div className="col-status">状态</div>
              <div className="col-tokens">质押代币</div>
              <div className="col-commission">佣金率</div>
              <div className="col-actions">操作</div>
            </div>
            {validators.map((validator) => {
              const statusInfo = getValidatorStatusDisplay(validator.status);
              return (
                <div key={validator.operatorAddress} className="validator-row">
                  <div className="col-validator">
                    <div className="validator-info">
                      <div className="validator-name">
                        {validator.description.moniker || 'Unknown Validator'}
                        {validator.jailed && <span className="jailed-badge">监禁</span>}
                      </div>
                      <div className="validator-address">
                        {validator.operatorAddress.slice(0, 16)}...
                      </div>
                      {validator.description.website && (
                        <div className="validator-website">
                          <a 
                            href={validator.description.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                          >
                            🌐 网站
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="col-status">
                    <span className={`status-badge ${statusInfo.class}`}>
                      {statusInfo.text}
                    </span>
                  </div>
                  <div className="col-tokens">
                    <div className="token-amount">
                      {formatTokens(validator.tokens)}
                    </div>
                    <div className="token-shares">
                      份额: {formatTokens(validator.delegatorShares)}
                    </div>
                  </div>
                  <div className="col-commission">
                    <div className="commission-rate">
                      {formatCommissionRate(validator.commission.rate)}
                    </div>
                    <div className="commission-max">
                      最高: {formatCommissionRate(validator.commission.maxRate)}
                    </div>
                  </div>
                  <div className="col-actions">
                    <button
                      onClick={() => handleDelegate(validator)}
                      className="btn-delegate"
                      disabled={!state.currentWallet || validator.jailed || validator.status !== '3'}
                    >
                      委托
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 委托说明 */}
      <div className="delegation-info">
        <h3>委托说明</h3>
        <div className="info-content">
          <div className="info-item">
            <strong>什么是委托？</strong>
            <p>委托是将您的代币质押给验证者来参与网络共识并获得奖励的过程。</p>
          </div>
          <div className="info-item">
            <strong>委托风险：</strong>
            <p>如果验证者行为不当被监禁，您的委托代币可能会被扣除（slashing）。</p>
          </div>
          <div className="info-item">
            <strong>解委托：</strong>
            <p>解除委托后需要等待解绑期（通常21天）才能重新使用代币。</p>
          </div>
          <div className="info-item">
            <strong>奖励：</strong>
            <p>委托奖励会自动累积，您可以随时提取或重新委托。</p>
          </div>
        </div>
      </div>

      {/* 委托模态框 */}
      {showDelegateModal && selectedValidator && (
        <div className="modal-overlay">
          <div className="modal large">
            <div className="modal-header">
              <h3>委托给 {selectedValidator.description.moniker}</h3>
              <button 
                onClick={() => {
                  setShowDelegateModal(false);
                  setSelectedValidator(null);
                  setDelegateResult(null);
                  setDelegateError(null);
                }}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              {delegateResult ? (
                <div className="delegate-success">
                  <h4>✅ 委托交易已提交！</h4>
                  <div className="tx-result">
                    <div><strong>交易哈希:</strong></div>
                    <div className="tx-hash-result">{delegateResult}</div>
                  </div>
                  <p>委托交易已发送到网络，请等待确认...</p>
                  <button 
                    onClick={() => {
                      setShowDelegateModal(false);
                      setDelegateResult(null);
                    }}
                    className="btn-primary"
                  >
                    关闭
                  </button>
                </div>
              ) : (
                <div>
                  {/* 验证者信息 */}
                  <div className="validator-details">
                    <h4>验证者详情</h4>
                    <div className="details-grid">
                      <div className="detail-item">
                        <span className="label">名称:</span>
                        <span className="value">{selectedValidator.description.moniker}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">佣金率:</span>
                        <span className="value">{formatCommissionRate(selectedValidator.commission.rate)}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">质押代币:</span>
                        <span className="value">{formatTokens(selectedValidator.tokens)}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">状态:</span>
                        <span className={`value status-${getValidatorStatusDisplay(selectedValidator.status).class}`}>
                          {getValidatorStatusDisplay(selectedValidator.status).text}
                        </span>
                      </div>
                      {selectedValidator.description.details && (
                        <div className="detail-item full-width">
                          <span className="label">描述:</span>
                          <span className="value">{selectedValidator.description.details}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 委托表单 */}
                  <div className="delegate-form">
                    <h4>委托详情</h4>
                    
                    <div className="form-group">
                      <label htmlFor="delegateAmount">委托金额 (token) *</label>
                      <input
                        type="number"
                        id="delegateAmount"
                        value={delegateForm.amount}
                        onChange={(e) => setDelegateForm({...delegateForm, amount: e.target.value})}
                        placeholder="0.000000"
                        step="0.000001"
                        disabled={isDelegating}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="delegateMnemonic">钱包助记词 * (用于签名交易)</label>
                      <textarea
                        id="delegateMnemonic"
                        value={delegateForm.mnemonic}
                        onChange={(e) => setDelegateForm({...delegateForm, mnemonic: e.target.value})}
                        placeholder="输入12个助记词用于签名委托交易..."
                        rows={3}
                        disabled={isDelegating}
                      />
                    </div>

                    {delegateError && (
                      <div className="error-message">
                        ⚠️ {delegateError}
                      </div>
                    )}

                    <div className="form-info">
                      <p><strong>当前钱包余额:</strong> {state.currentWallet?.balance || '0'} token</p>
                      <p><strong>预估手续费:</strong> ~0.005 token</p>
                      <p><strong>年化奖励率:</strong> ~10-15% (估算)</p>
                    </div>

                    <div className="modal-actions">
                      <button 
                        onClick={handleExecuteDelegate}
                        className="btn-primary"
                        disabled={isDelegating || !delegateForm.amount || !delegateForm.mnemonic}
                      >
                        {isDelegating ? '委托中...' : '确认委托'}
                      </button>
                      <button 
                        onClick={() => setShowDelegateModal(false)}
                        className="btn-secondary"
                        disabled={isDelegating}
                      >
                        取消
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ValidatorManager;