import React, { useState } from 'react';
import { WalletProvider } from './contexts/WalletContext';
import WalletManagement from './components/WalletManagement';
import TransactionManager from './components/TransactionManager';
import BlockchainMonitor from './components/BlockchainMonitor';
import ValidatorManager from './components/ValidatorManager';
import StakingManager from './components/StakingManager';
import './styles/App.css';

// 导航菜单项
const navigationItems = [
  { id: 'wallet', label: '钱包管理', icon: '👛' },
  { id: 'transaction', label: '交易管理', icon: '💰' },
  { id: 'monitor', label: '区块链监控', icon: '📊' },
  { id: 'validator', label: '验证者 & 委托', icon: '🏛️' },
  { id: 'mining', label: '质押挖矿', icon: '💎' },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('wallet');

  // 渲染当前活跃的组件
  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'wallet':
        return <WalletManagement />;
      case 'transaction':
        return <TransactionManager />;
      case 'monitor':
        return <BlockchainMonitor />;
      case 'validator':
        return <ValidatorManager />;
      case 'mining':
        return <StakingManager />;
      default:
        return <WalletManagement />;
    }
  };

  return (
    <WalletProvider>
      <div className="app">
        <div className="main-container">
          {/* 侧边栏导航 */}
          <nav className="sidebar">
            <div className="sidebar-header">
              <div className="app-title">MyChain Explorer</div>
              <div className="app-subtitle">区块链浏览器 & 钱包管理</div>
            </div>
            
            <ul className="nav-menu">
              {navigationItems.map((item) => (
                <li key={item.id} className="nav-item">
                  <button
                    className={`nav-link ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(item.id)}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span className="nav-label">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            
            {/* 侧边栏底部信息 */}
            <div className="sidebar-footer" style={{ 
              position: 'absolute', 
              bottom: '2rem', 
              left: '2rem', 
              right: '2rem',
              borderTop: '1px solid rgba(255,255,255,0.2)',
              paddingTop: '1rem',
              fontSize: '0.8rem',
              opacity: 0.7
            }}>
              <div>🔗 RPC: http://0.0.0.0:26657</div>
              <div>🌐 API: http://0.0.0.0:1317</div>
              <div>💧 Faucet: http://0.0.0.0:4500</div>
              <div style={{ marginTop: '0.5rem', color: '#bdc3c7' }}>
                基于 CosmJS 构建
              </div>
            </div>
          </nav>

          {/* 主内容区域 */}
          <main className="content">
            {renderActiveComponent()}
          </main>
        </div>

        {/* 全局提示或状态栏（可选） */}
        <div className="status-bar" style={{
          position: 'fixed',
          bottom: 0,
          left: '280px',
          right: 0,
          height: '40px',
          background: 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.9rem',
          zIndex: 50
        }}>
          <span>🚀 MyChain Explorer - 与您的区块链网络交互</span>
        </div>
      </div>
    </WalletProvider>
  );
};

export default App;