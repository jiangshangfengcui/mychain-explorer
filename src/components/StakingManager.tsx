import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';
import { blockchainService } from '../services/blockchainService';

// 质押挖矿状态接口
interface StakingState {
  isActive: boolean;
  stakedAmount: string;
  rewards: string;
  stakingAPR: number;
  totalStaked: string;
  nextRewardTime: number;
  stakingDuration: number;
}

// POW挖矿状态接口
interface MiningState {
  isActive: boolean;
  hashRate: number;
  blocksFound: number;
  totalRewards: string;
  difficulty: number;
  currentNonce: number;
  targetAddress: string;
}

// 模拟的质押统计
interface StakingStats {
  networkTotalStaked: string;
  averageAPR: number;
  totalStakers: number;
  currentEpoch: number;
}

// 模拟的挖矿统计
interface MiningStats {
  networkHashRate: string;
  totalMiners: number;
  avgBlockTime: number;
  currentBlockReward: string;
}

const StakingManager: React.FC = () => {
  const { state } = useWallet();
  const [activeMode, setActiveMode] = useState<'staking' | 'mining'>('staking');
  
  const [stakingState, setStakingState] = useState<StakingState>({
    isActive: false,
    stakedAmount: '0',
    rewards: '0',
    stakingAPR: 12.5,
    totalStaked: '0',
    nextRewardTime: Date.now() + 3600000,
    stakingDuration: 0,
  });

  const [miningState, setMiningState] = useState<MiningState>({
    isActive: false,
    hashRate: 0,
    blocksFound: 0,
    totalRewards: '0',
    difficulty: 1000000,
    currentNonce: 0,
    targetAddress: '',
  });

  const [stakingStats, setStakingStats] = useState<StakingStats>({
    networkTotalStaked: '1000000.000000',
    averageAPR: 15.2,
    totalStakers: 2856,
    currentEpoch: 1247,
  });

  const [miningStats, setMiningStats] = useState<MiningStats>({
    networkHashRate: '2.5 TH/s',
    totalMiners: 1247,
    avgBlockTime: 10.2,
    currentBlockReward: '50.000000',
  });

  const [stakingConfig, setStakingConfig] = useState({
    stakeAmount: '',
    stakingPeriod: '30',
    autoCompound: true,
  });

  const [miningConfig, setMiningConfig] = useState({
    threads: 1,
    intensity: 'medium',
    targetAddress: '',
  });

  const [activityLog, setActivityLog] = useState<string[]>([]);
  const [showConfig, setShowConfig] = useState(false);

  // 模拟质押奖励计算
  useEffect(() => {
    let stakingInterval: NodeJS.Timeout;
    
    if (stakingState.isActive && parseFloat(stakingState.stakedAmount) > 0) {
      stakingInterval = setInterval(() => {
        setStakingState(prev => {
          const stakedAmount = parseFloat(prev.stakedAmount);
          const apr = prev.stakingAPR / 100;
          const hourlyReward = stakedAmount * apr / 365 / 24;
          const newRewards = (parseFloat(prev.rewards) + hourlyReward).toFixed(6);
          
          const now = Date.now();
          if (now >= prev.nextRewardTime) {
            setActivityLog(prevLog => [
              `🎉 获得质押奖励: ${hourlyReward.toFixed(6)} token`,
              ...prevLog.slice(0, 9)
            ]);
            
            return {
              ...prev,
              rewards: newRewards,
              nextRewardTime: now + 3600000,
              stakingDuration: prev.stakingDuration + 1,
            };
          }
          
          return {
            ...prev,
            rewards: newRewards,
          };
        });
      }, 60000);
    }

    return () => {
      if (stakingInterval) clearInterval(stakingInterval);
    };
  }, [stakingState.isActive, stakingState.stakedAmount]);

  // POW挖矿模拟
  useEffect(() => {
    let miningInterval: NodeJS.Timeout;
    
    if (miningState.isActive) {
      miningInterval = setInterval(() => {
        setMiningState(prev => {
          // 模拟算力波动（±10%）
          const baseHashRate = miningConfig.intensity === 'low' ? 100 : 
                              miningConfig.intensity === 'medium' ? 500 : 1000;
          const variation = 0.9 + Math.random() * 0.2;
          const currentHashRate = Math.floor(baseHashRate * miningConfig.threads * variation);
          
          // 挖矿概率计算（简化的POW机制）
          const miningProbability = currentHashRate / prev.difficulty;
          const foundBlock = Math.random() < miningProbability / 100;
          
          const newNonce = prev.currentNonce + Math.floor(Math.random() * 1000000);
          
          let newState = {
            ...prev,
            hashRate: currentHashRate,
            currentNonce: newNonce,
          };
          
          // 如果找到块
          if (foundBlock) {
            const blockReward = 50; // 固定区块奖励
            const newTotalRewards = (parseFloat(prev.totalRewards) + blockReward).toFixed(6);
            
            setActivityLog(prevLog => [
              `⛏️ 挖到新区块！获得奖励: ${blockReward} token`,
              ...prevLog.slice(0, 9)
            ]);
            
            // 动态调整难度
            const newDifficulty = Math.max(100000, prev.difficulty * (1 + Math.random() * 0.1));
            
            newState = {
              ...newState,
              blocksFound: prev.blocksFound + 1,
              totalRewards: newTotalRewards,
              difficulty: newDifficulty,
              currentNonce: 0,
            };
          }
          
          return newState;
        });
      }, 2000); // 每2秒更新一次挖矿状态
    }

    return () => {
      if (miningInterval) clearInterval(miningInterval);
    };
  }, [miningState.isActive, miningConfig.threads, miningConfig.intensity]);

  // 定期更新网络统计信息
  useEffect(() => {
    const statsInterval = setInterval(() => {
      setStakingStats(prev => ({
        ...prev,
        networkTotalStaked: (parseFloat(prev.networkTotalStaked) + Math.random() * 1000).toFixed(6),
        averageAPR: 12 + Math.random() * 8,
        totalStakers: prev.totalStakers + Math.floor(Math.random() * 5),
      }));
    }, 30000);

    return () => clearInterval(statsInterval);
  }, []);

  // 开始质押
  const startStaking = () => {
    const amount = parseFloat(stakingConfig.stakeAmount);
    if (!state.currentWallet || !amount || amount <= 0) {
      alert('请先选择钱包并输入有效的质押金额');
      return;
    }

    const currentBalance = parseFloat(state.currentWallet.balance || '0');
    if (amount > currentBalance) {
      alert('质押金额不能超过当前余额');
      return;
    }

    setStakingState(prev => ({ 
      ...prev, 
      isActive: true,
      stakedAmount: amount.toFixed(6),
      nextRewardTime: Date.now() + 3600000,
    }));

    setActivityLog(prev => [
      `💰 开始质押 ${amount} token，年化收益率: ${stakingState.stakingAPR}%`,
      ...prev.slice(0, 9)
    ]);
  };

  // 停止质押
  const stopStaking = () => {
    setStakingState(prev => ({ 
      ...prev, 
      isActive: false,
      stakingDuration: 0,
    }));
    
    setActivityLog(prev => [
      '⏹️ 质押已停止，奖励已结算',
      ...prev.slice(0, 9)
    ]);
  };

  // 领取奖励
  const claimRewards = () => {
    if (parseFloat(stakingState.rewards) === 0) {
      alert('暂无可领取的奖励');
      return;
    }

    setActivityLog(prev => [
      `💎 领取奖励: ${stakingState.rewards} token`,
      ...prev.slice(0, 9)
    ]);

    setStakingState(prev => ({ ...prev, rewards: '0' }));
  };

  // 开始挖矿
  const startMining = () => {
    if (!state.currentWallet) {
      alert('请先选择钱包');
      return;
    }

    if (!miningConfig.targetAddress) {
      alert('请设置挖矿收益地址');
      return;
    }

    setMiningState(prev => ({ 
      ...prev, 
      isActive: true,
      targetAddress: miningConfig.targetAddress,
      currentNonce: 0,
    }));

    setActivityLog(prev => [
      `⛏️ 开始POW挖矿，难度: ${miningState.difficulty}`,
      ...prev.slice(0, 9)
    ]);
  };

  // 停止挖矿
  const stopMining = () => {
    setMiningState(prev => ({ 
      ...prev, 
      isActive: false,
      hashRate: 0,
    }));
    
    setActivityLog(prev => [
      '⏹️ 挖矿已停止',
      ...prev.slice(0, 9)
    ]);
  };

  // 领取挖矿奖励
  const claimMiningRewards = () => {
    if (parseFloat(miningState.totalRewards) === 0) {
      alert('暂无可领取的挖矿奖励');
      return;
    }

    setActivityLog(prev => [
      `💎 领取挖矿奖励: ${miningState.totalRewards} token`,
      ...prev.slice(0, 9)
    ]);

    setMiningState(prev => ({ ...prev, totalRewards: '0' }));
  };

  // 格式化运行时间
  const formatStakingDuration = () => {
    const hours = stakingState.stakingDuration;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    
    if (days > 0) {
      return `${days}天 ${remainingHours}小时`;
    }
    return `${hours}小时`;
  };

  return (
    <div className="mining-manager">
      <div className="mining-header">
        <h2>💎 质押 & 挖矿</h2>
        
        {/* 模式切换标签 */}
        <div className="mode-tabs">
          <button 
            className={`mode-tab ${activeMode === 'staking' ? 'active' : ''}`}
            onClick={() => setActiveMode('staking')}
          >
            💰 质押挖矿
          </button>
          <button 
            className={`mode-tab ${activeMode === 'mining' ? 'active' : ''}`}
            onClick={() => setActiveMode('mining')}
          >
            ⛏️ POW挖矿
          </button>
        </div>
      </div>

      {/* 质押模式 */}
      {activeMode === 'staking' && (
        <>
          <div className="mining-actions">
            {!stakingState.isActive ? (
              <button 
                onClick={startStaking}
                className="btn-primary"
                disabled={!state.currentWallet || !stakingConfig.stakeAmount}
              >
                开始质押
              </button>
            ) : (
              <button 
                onClick={stopStaking}
                className="btn-danger"
              >
                停止质押
              </button>
            )}
            <button 
              onClick={() => setShowConfig(!showConfig)}
              className="btn-secondary"
            >
              质押设置
            </button>
            <button 
              onClick={claimRewards}
              className="btn-primary"
              disabled={parseFloat(stakingState.rewards) === 0}
            >
              领取奖励
            </button>
          </div>

          {/* 质押状态指示器 */}
          <div className="mining-status">
            <div className={`status-indicator ${stakingState.isActive ? 'staking' : 'idle'}`}>
              <div className="status-dot"></div>
              <span>{stakingState.isActive ? '质押中...' : '未质押'}</span>
            </div>
          </div>

          {/* 质押统计概览 */}
          <div className="mining-overview">
            <h3>质押概览</h3>
            <div className="mining-stats-grid">
              <div className="stat-card staking">
                <div className="stat-label">我的质押</div>
                <div className="stat-value">{stakingState.stakedAmount} token</div>
              </div>
              <div className="stat-card staking">
                <div className="stat-label">待领取奖励</div>
                <div className="stat-value">{stakingState.rewards} token</div>
              </div>
              <div className="stat-card staking">
                <div className="stat-label">年化收益率</div>
                <div className="stat-value">{stakingState.stakingAPR}%</div>
              </div>
              <div className="stat-card staking">
                <div className="stat-label">质押时长</div>
                <div className="stat-value">{formatStakingDuration()}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* POW挖矿模式 */}
      {activeMode === 'mining' && (
        <>
          <div className="mining-actions">
            {!miningState.isActive ? (
              <button 
                onClick={startMining}
                className="btn-primary"
                disabled={!state.currentWallet || !miningConfig.targetAddress}
              >
                开始挖矿
              </button>
            ) : (
              <button 
                onClick={stopMining}
                className="btn-danger"
              >
                停止挖矿
              </button>
            )}
            <button 
              onClick={() => setShowConfig(!showConfig)}
              className="btn-secondary"
            >
              挖矿设置
            </button>
            <button 
              onClick={claimMiningRewards}
              className="btn-primary"
              disabled={parseFloat(miningState.totalRewards) === 0}
            >
              领取奖励
            </button>
          </div>

          {/* 挖矿状态指示器 */}
          <div className="mining-status">
            <div className={`status-indicator ${miningState.isActive ? 'mining' : 'idle'}`}>
              <div className="status-dot"></div>
              <span>{miningState.isActive ? '挖矿中...' : '未开始'}</span>
            </div>
          </div>

          {/* 挖矿统计概览 */}
          <div className="mining-overview">
            <h3>挖矿概览</h3>
            <div className="mining-stats-grid">
              <div className="stat-card mining">
                <div className="stat-label">当前算力</div>
                <div className="stat-value">{miningState.hashRate} H/s</div>
              </div>
              <div className="stat-card mining">
                <div className="stat-label">已找到区块</div>
                <div className="stat-value">{miningState.blocksFound}</div>
              </div>
              <div className="stat-card mining">
                <div className="stat-label">总奖励</div>
                <div className="stat-value">{miningState.totalRewards} token</div>
              </div>
              <div className="stat-card mining">
                <div className="stat-label">当前难度</div>
                <div className="stat-value">{miningState.difficulty.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 详细信息 */}
      <div className="mining-details">
        <div className="mining-info-grid">
          {activeMode === 'staking' ? (
            <>
              <div className="mining-info-section">
                <h4>我的质押状态</h4>
                <div className="info-rows">
                  <div className="info-row">
                    <span className="label">质押状态:</span>
                    <span className={`value ${stakingState.isActive ? 'active' : 'inactive'}`}>
                      {stakingState.isActive ? '进行中' : '未开始'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="label">质押金额:</span>
                    <span className="value">{stakingState.stakedAmount} token</span>
                  </div>
                  <div className="info-row">
                    <span className="label">累计奖励:</span>
                    <span className="value">{stakingState.rewards} token</span>
                  </div>
                  <div className="info-row">
                    <span className="label">下次奖励:</span>
                    <span className="value">
                      {stakingState.isActive ? 
                        new Date(stakingState.nextRewardTime).toLocaleTimeString() : 
                        '未开始'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mining-info-section">
                <h4>网络统计</h4>
                <div className="info-rows">
                  <div className="info-row">
                    <span className="label">网络总质押:</span>
                    <span className="value">{stakingStats.networkTotalStaked} token</span>
                  </div>
                  <div className="info-row">
                    <span className="label">平均年化收益:</span>
                    <span className="value">{stakingStats.averageAPR.toFixed(2)}%</span>
                  </div>
                  <div className="info-row">
                    <span className="label">质押者数量:</span>
                    <span className="value">{stakingStats.totalStakers.toLocaleString()}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">当前周期:</span>
                    <span className="value">Epoch {stakingStats.currentEpoch}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mining-info-section">
                <h4>我的挖矿状态</h4>
                <div className="info-rows">
                  <div className="info-row">
                    <span className="label">挖矿状态:</span>
                    <span className={`value ${miningState.isActive ? 'active' : 'inactive'}`}>
                      {miningState.isActive ? '进行中' : '未开始'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="label">当前算力:</span>
                    <span className="value">{miningState.hashRate} H/s</span>
                  </div>
                  <div className="info-row">
                    <span className="label">当前随机数:</span>
                    <span className="value">{miningState.currentNonce.toLocaleString()}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">收益地址:</span>
                    <span className="value">
                      {miningState.targetAddress ? 
                        `${miningState.targetAddress.slice(0, 10)}...${miningState.targetAddress.slice(-8)}` : 
                        '未设置'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mining-info-section">
                <h4>网络统计</h4>
                <div className="info-rows">
                  <div className="info-row">
                    <span className="label">网络总算力:</span>
                    <span className="value">{miningStats.networkHashRate}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">矿工数量:</span>
                    <span className="value">{miningStats.totalMiners.toLocaleString()}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">平均出块时间:</span>
                    <span className="value">{miningStats.avgBlockTime} 秒</span>
                  </div>
                  <div className="info-row">
                    <span className="label">区块奖励:</span>
                    <span className="value">{miningStats.currentBlockReward} token</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 配置部分 */}
      {showConfig && (
        <div className="mining-config">
          <h3>⚙️ {activeMode === 'staking' ? '质押配置' : '挖矿配置'}</h3>
          <div className="config-form">
            {activeMode === 'staking' ? (
              <>
                <div className="form-group">
                  <label htmlFor="stakeAmount">质押金额 (token)</label>
                  <input
                    type="number"
                    id="stakeAmount"
                    value={stakingConfig.stakeAmount}
                    onChange={(e) => setStakingConfig({...stakingConfig, stakeAmount: e.target.value})}
                    placeholder="输入质押金额..."
                    disabled={stakingState.isActive}
                    step="0.000001"
                  />
                  <small>当前余额: {state.currentWallet?.balance || '0'} token</small>
                </div>

                <div className="form-group">
                  <label htmlFor="stakingPeriod">质押期限</label>
                  <select
                    id="stakingPeriod"
                    value={stakingConfig.stakingPeriod}
                    onChange={(e) => setStakingConfig({...stakingConfig, stakingPeriod: e.target.value})}
                    disabled={stakingState.isActive}
                  >
                    <option value="7">7天 (APR: 8%)</option>
                    <option value="30">30天 (APR: 12%)</option>
                    <option value="90">90天 (APR: 15%)</option>
                    <option value="365">365天 (APR: 20%)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={stakingConfig.autoCompound}
                      onChange={(e) => setStakingConfig({...stakingConfig, autoCompound: e.target.checked})}
                      disabled={stakingState.isActive}
                    />
                    自动复投奖励
                  </label>
                  <small>开启后奖励将自动加入质押本金</small>
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="miningThreads">挖矿线程数</label>
                  <input
                    type="number"
                    id="miningThreads"
                    value={miningConfig.threads}
                    onChange={(e) => setMiningConfig({...miningConfig, threads: parseInt(e.target.value) || 1})}
                    placeholder="1"
                    min="1"
                    max="16"
                    disabled={miningState.isActive}
                  />
                  <small>推荐设置为CPU核心数的一半</small>
                </div>

                <div className="form-group">
                  <label htmlFor="miningIntensity">挖矿强度</label>
                  <select
                    id="miningIntensity"
                    value={miningConfig.intensity}
                    onChange={(e) => setMiningConfig({...miningConfig, intensity: e.target.value})}
                    disabled={miningState.isActive}
                  >
                    <option value="low">低 (100 H/s per thread)</option>
                    <option value="medium">中 (500 H/s per thread)</option>
                    <option value="high">高 (1000 H/s per thread)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="targetAddress">收益地址</label>
                  <input
                    type="text"
                    id="targetAddress"
                    value={miningConfig.targetAddress}
                    onChange={(e) => setMiningConfig({...miningConfig, targetAddress: e.target.value})}
                    placeholder="cosmos1..."
                    disabled={miningState.isActive}
                  />
                  <small>挖矿奖励将发送到此地址</small>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 活动日志 */}
      <div className="mining-log">
        <h3>📊 活动日志</h3>
        <div className="log-container">
          {activityLog.length === 0 ? (
            <div className="log-empty">暂无活动记录</div>
          ) : (
            <div className="log-entries">
              {activityLog.map((entry, index) => (
                <div key={index} className={`log-entry ${entry.includes('🎉') ? 'success' : 'info'}`}>
                  <span className="log-time">{new Date().toLocaleTimeString()}</span>
                  <span className="log-message">{entry}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 说明信息 */}
      <div className="mining-info">
        <h3>ℹ️ {activeMode === 'staking' ? '质押说明' : '挖矿说明'}</h3>
        <div className="info-content">
          {activeMode === 'staking' ? (
            <>
              <div className="info-item">
                <strong>什么是质押挖矿？</strong>
                <p>质押挖矿是将代币锁定在网络中以支持网络运行，并获得奖励的过程。</p>
              </div>
              <div className="info-item">
                <strong>收益机制：</strong>
                <p>质押奖励根据您的质押金额和年化收益率(APR)每小时自动发放。</p>
              </div>
              <div className="info-item">
                <strong>质押期限：</strong>
                <p>不同的质押期限对应不同的年化收益率，期限越长收益越高。</p>
              </div>
              <div className="info-item">
                <strong>风险提示：</strong>
                <p>⚠️ 这是一个演示版本的质押功能，用于展示区块链质押挖矿的工作原理。</p>
              </div>
            </>
          ) : (
            <>
              <div className="info-item">
                <strong>什么是POW挖矿？</strong>
                <p>POW（工作量证明）挖矿通过计算哈希值来竞争区块奖励，算力越高获得奖励的概率越大。</p>
              </div>
              <div className="info-item">
                <strong>挖矿机制：</strong>
                <p>系统会根据您的算力和当前网络难度计算挖矿成功概率，成功后获得区块奖励。</p>
              </div>
              <div className="info-item">
                <strong>难度调整：</strong>
                <p>网络难度会根据全网算力动态调整，保持出块时间的稳定。</p>
              </div>
              <div className="info-item">
                <strong>风险提示：</strong>
                <p>⚠️ 这是一个演示版本的POW挖矿功能，用于展示区块链挖矿的工作原理。</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StakingManager;