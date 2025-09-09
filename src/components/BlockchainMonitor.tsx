import React, { useState, useEffect } from 'react';
import { blockchainService } from '../services/blockchainService';
import { Block, ChainInfo } from '../types/blockchain';

const BlockchainMonitor: React.FC = () => {
  const [currentBlock, setCurrentBlock] = useState<Block | null>(null);
  const [blockHeight, setBlockHeight] = useState<number>(0);
  const [chainInfo, setChainInfo] = useState<ChainInfo | null>(null);
  const [recentBlocks, setRecentBlocks] = useState<Block[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 查询特定区块的状态
  const [queryHeight, setQueryHeight] = useState<string>('');
  const [queriedBlock, setQueriedBlock] = useState<Block | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);

  // 获取链信息
  const loadChainInfo = async () => {
    try {
      const info = await blockchainService.getChainInfo();
      setChainInfo(info);
      if (info) {
        setBlockHeight(info.height);
      }
    } catch (error: any) {
      setError(error.message);
    }
  };

  // 获取当前区块
  const loadCurrentBlock = async () => {
    try {
      const block = await blockchainService.getBlock();
      setCurrentBlock(block);
      if (block) {
        setBlockHeight(block.height);
      }
    } catch (error: any) {
      setError(error.message);
    }
  };

  // 获取最近的区块列表
  const loadRecentBlocks = async () => {
    try {
      const height = await blockchainService.getCurrentBlockHeight();
      const blocks: Block[] = [];
      
      // 获取最近10个区块
      for (let i = 0; i < 10 && height - i > 0; i++) {
        const block = await blockchainService.getBlock(height - i);
        if (block) {
          blocks.push(block);
        }
      }
      
      setRecentBlocks(blocks);
    } catch (error: any) {
      setError(error.message);
    }
  };

  // 初始化数据加载
  const initializeData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        loadChainInfo(),
        loadCurrentBlock(),
        loadRecentBlocks(),
      ]);
    } catch (error: any) {
      setError(error.message);
    }
    
    setIsLoading(false);
  };

  // 启动区块监控
  const startMonitoring = async () => {
    setIsMonitoring(true);
    setError(null);
    
    try {
      // 订阅新区块事件
      await blockchainService.subscribeToBlocks((newBlock: Block) => {
        setCurrentBlock(newBlock);
        setBlockHeight(newBlock.height);
        
        // 更新最近区块列表
        setRecentBlocks(prev => {
          const updated = [newBlock, ...prev.slice(0, 9)];
          return updated;
        });
        
        // 更新链信息
        if (chainInfo) {
          setChainInfo({
            ...chainInfo,
            height: newBlock.height,
          });
        }
      });
    } catch (error: any) {
      setError(error.message);
      setIsMonitoring(false);
    }
  };

  // 停止区块监控
  const stopMonitoring = async () => {
    setIsMonitoring(false);
    try {
      await blockchainService.disconnect();
    } catch (error: any) {
      console.error('Error stopping monitoring:', error);
    }
  };

  // 查询特定区块
  const handleQueryBlock = async () => {
    const height = parseInt(queryHeight);
    if (isNaN(height) || height <= 0) {
      alert('请输入有效的区块高度');
      return;
    }

    setIsQuerying(true);
    try {
      const block = await blockchainService.getBlock(height);
      setQueriedBlock(block);
      if (!block) {
        alert('未找到该区块');
      }
    } catch (error: any) {
      alert(`查询区块失败: ${error.message}`);
    }
    setIsQuerying(false);
  };

  // 刷新所有数据
  const handleRefresh = () => {
    initializeData();
  };

  // 格式化时间显示
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  // 格式化哈希显示
  const formatHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
  };

  // 组件挂载时初始化
  useEffect(() => {
    initializeData();
    
    // 组件卸载时清理
    return () => {
      if (isMonitoring) {
        stopMonitoring();
      }
    };
  }, []);

  return (
    <div className="blockchain-monitor">
      <div className="monitor-header">
        <h2>区块链监控</h2>
        <div className="monitor-actions">
          <button 
            onClick={handleRefresh}
            className="btn-secondary"
            disabled={isLoading || isQuerying}
          >
            {isLoading ? '加载中...' : '刷新'}
          </button>
          {!isMonitoring ? (
            <button 
              onClick={startMonitoring}
              className="btn-primary"
              disabled={isLoading}
            >
              开始监控
            </button>
          ) : (
            <button 
              onClick={stopMonitoring}
              className="btn-danger"
            >
              停止监控
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* 监控状态指示器 */}
      <div className="monitoring-status">
        <div className={`status-indicator ${isMonitoring ? 'active' : ''}`}>
          <div className="status-dot"></div>
          <span>{isMonitoring ? '实时监控中' : '监控已停止'}</span>
        </div>
      </div>

      {/* 链信息概览 */}
      {chainInfo && (
        <div className="chain-overview">
          <h3>链信息概览</h3>
          <div className="chain-stats">
            <div className="stat-card">
              <div className="stat-label">链ID</div>
              <div className="stat-value">{chainInfo.chainId}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">当前高度</div>
              <div className="stat-value">{chainInfo.height.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">出块时间</div>
              <div className="stat-value">{chainInfo.blockTime}s</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">验证者数量</div>
              <div className="stat-value">{chainInfo.validators}</div>
            </div>
          </div>
        </div>
      )}

      {/* 当前区块信息 */}
      {currentBlock && (
        <div className="current-block">
          <h3>当前区块 #{currentBlock.height}</h3>
          <div className="block-details">
            <div className="block-info">
              <div className="info-row">
                <span className="label">区块高度:</span>
                <span className="value">{currentBlock.height}</span>
              </div>
              <div className="info-row">
                <span className="label">区块哈希:</span>
                <span className="value hash" title={currentBlock.hash}>
                  {formatHash(currentBlock.hash)}
                </span>
              </div>
              <div className="info-row">
                <span className="label">时间戳:</span>
                <span className="value">{formatTime(currentBlock.timestamp)}</span>
              </div>
              <div className="info-row">
                <span className="label">提议者:</span>
                <span className="value hash" title={currentBlock.proposer}>
                  {formatHash(currentBlock.proposer)}
                </span>
              </div>
              <div className="info-row">
                <span className="label">交易数量:</span>
                <span className="value">{currentBlock.numTxs}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 区块查询 */}
      <div className="block-query">
        <h3>查询特定区块</h3>
        <div className="query-form">
          <input
            type="number"
            value={queryHeight}
            onChange={(e) => setQueryHeight(e.target.value)}
            placeholder="输入区块高度..."
            min="1"
          />
          <button 
            onClick={handleQueryBlock}
            className="btn-primary"
            disabled={isQuerying || !queryHeight}
          >
            {isQuerying ? '查询中...' : '查询区块'}
          </button>
        </div>

        {queriedBlock && (
          <div className="queried-block">
            <h4>区块 #{queriedBlock.height} 详情</h4>
            <div className="block-details">
              <div className="info-row">
                <span className="label">区块哈希:</span>
                <span className="value hash">{queriedBlock.hash}</span>
              </div>
              <div className="info-row">
                <span className="label">时间戳:</span>
                <span className="value">{formatTime(queriedBlock.timestamp)}</span>
              </div>
              <div className="info-row">
                <span className="label">提议者:</span>
                <span className="value hash">{queriedBlock.proposer}</span>
              </div>
              <div className="info-row">
                <span className="label">交易数量:</span>
                <span className="value">{queriedBlock.numTxs}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 最近区块列表 */}
      <div className="recent-blocks">
        <h3>最近区块</h3>
        {isLoading ? (
          <div className="loading">加载区块数据中...</div>
        ) : recentBlocks.length === 0 ? (
          <div className="empty-state">暂无区块数据</div>
        ) : (
          <div className="blocks-list">
            {recentBlocks.map((block) => (
              <div key={block.height} className="block-item">
                <div className="block-header">
                  <div className="block-height">#{block.height}</div>
                  <div className="block-time">{formatTime(block.timestamp)}</div>
                </div>
                <div className="block-info">
                  <div className="block-hash">
                    <span className="label">哈希:</span>
                    <span className="value hash" title={block.hash}>
                      {formatHash(block.hash)}
                    </span>
                  </div>
                  <div className="block-txs">
                    <span className="label">交易:</span>
                    <span className="value">{block.numTxs}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 区块高度变化图表占位 */}
      <div className="block-height-chart">
        <h3>区块高度趋势</h3>
        <div className="chart-placeholder">
          <p>实时区块高度: <strong>{blockHeight}</strong></p>
          <div className="height-indicator">
            <div className="height-bar" style={{ width: `${Math.min(100, (blockHeight % 100))}%` }}></div>
          </div>
          <p className="chart-note">📊 图表功能可以在后续添加更详细的可视化组件</p>
        </div>
      </div>
    </div>
  );
};

export default BlockchainMonitor;