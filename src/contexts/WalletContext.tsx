import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { WalletInfo } from '../types/blockchain';

// 状态接口
interface WalletState {
  wallets: WalletInfo[];
  currentWallet: WalletInfo | null;
  isLoading: boolean;
  error: string | null;
}

// 动作类型
type WalletAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'ADD_WALLET'; payload: WalletInfo }
  | { type: 'SET_CURRENT_WALLET'; payload: WalletInfo | null }
  | { type: 'UPDATE_WALLET_BALANCE'; payload: { address: string; balance: string } }
  | { type: 'REMOVE_WALLET'; payload: string }
  | { type: 'CLEAR_WALLETS' };

// 初始状态
const initialState: WalletState = {
  wallets: [],
  currentWallet: null,
  isLoading: false,
  error: null,
};

// Reducer
function walletReducer(state: WalletState, action: WalletAction): WalletState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    
    case 'ADD_WALLET':
      return {
        ...state,
        wallets: [...state.wallets, action.payload],
        error: null,
      };
    
    case 'SET_CURRENT_WALLET':
      return { ...state, currentWallet: action.payload };
    
    case 'UPDATE_WALLET_BALANCE':
      return {
        ...state,
        wallets: state.wallets.map(wallet =>
          wallet.address === action.payload.address
            ? { ...wallet, balance: action.payload.balance }
            : wallet
        ),
        currentWallet: state.currentWallet?.address === action.payload.address
          ? { ...state.currentWallet, balance: action.payload.balance }
          : state.currentWallet,
      };
    
    case 'REMOVE_WALLET':
      const updatedWallets = state.wallets.filter(wallet => wallet.address !== action.payload);
      const updatedCurrentWallet = state.currentWallet?.address === action.payload 
        ? (updatedWallets.length > 0 ? updatedWallets[0] : null)
        : state.currentWallet;
      
      return {
        ...state,
        wallets: updatedWallets,
        currentWallet: updatedCurrentWallet,
      };
    
    case 'CLEAR_WALLETS':
      return { ...initialState };
    
    default:
      return state;
  }
}

// Context 创建
const WalletContext = createContext<{
  state: WalletState;
  dispatch: React.Dispatch<WalletAction>;
} | null>(null);

// Provider 组件
interface WalletProviderProps {
  children: ReactNode;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(walletReducer, initialState);

  // 从 localStorage 加载钱包数据
  React.useEffect(() => {
    const savedWallets = localStorage.getItem('mychain-wallets');
    const savedCurrentWallet = localStorage.getItem('mychain-current-wallet');
    
    if (savedWallets) {
      try {
        const wallets = JSON.parse(savedWallets) as WalletInfo[];
        wallets.forEach(wallet => {
          // 移除私钥信息，只保存地址和公钥
          const safeWallet = {
            address: wallet.address,
            publicKey: wallet.publicKey,
            balance: wallet.balance || '0',
          };
          dispatch({ type: 'ADD_WALLET', payload: safeWallet });
        });
      } catch (error) {
        console.error('Failed to load wallets from localStorage:', error);
      }
    }
    
    if (savedCurrentWallet) {
      try {
        const currentWallet = JSON.parse(savedCurrentWallet) as WalletInfo;
        dispatch({ type: 'SET_CURRENT_WALLET', payload: currentWallet });
      } catch (error) {
        console.error('Failed to load current wallet from localStorage:', error);
      }
    }
  }, []);

  // 保存钱包数据到 localStorage
  React.useEffect(() => {
    if (state.wallets.length > 0) {
      // 只保存安全信息（不包含私钥和助记词）
      const safeWallets = state.wallets.map(wallet => ({
        address: wallet.address,
        publicKey: wallet.publicKey,
        balance: wallet.balance,
      }));
      localStorage.setItem('mychain-wallets', JSON.stringify(safeWallets));
    } else {
      localStorage.removeItem('mychain-wallets');
    }
  }, [state.wallets]);

  React.useEffect(() => {
    if (state.currentWallet) {
      // 只保存安全信息
      const safeCurrentWallet = {
        address: state.currentWallet.address,
        publicKey: state.currentWallet.publicKey,
        balance: state.currentWallet.balance,
      };
      localStorage.setItem('mychain-current-wallet', JSON.stringify(safeCurrentWallet));
    } else {
      localStorage.removeItem('mychain-current-wallet');
    }
  }, [state.currentWallet]);

  return (
    <WalletContext.Provider value={{ state, dispatch }}>
      {children}
    </WalletContext.Provider>
  );
};

// Hook
export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};