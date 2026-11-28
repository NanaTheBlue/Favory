import { ItemForm } from './components/items/ItemForm';
import { ItemList } from './components/items/ItemList';
import { Header } from './components/layout/Header';
import { Alert } from './components/ui/Alert';
import { Card } from './components/ui/Card';
import { useHealth } from './hooks/useHealth';
import { useItems } from './hooks/useItems';
import styles from './App.module.css';

export function App() {
  const { status: health, checkHealth } = useHealth();
  const {
    items,
    loading,
    submitting,
    pendingId,
    error,
    addItem,
    editItem,
    toggleFavorite,
    removeItem,
    clearError,
  } = useItems();

  return (
    <div className={styles.page}>
      <Header health={health} onRefreshHealth={() => void checkHealth()} />

      {error && <Alert message={error} onDismiss={clearError} />}

      <main className={styles.stack}>
        <Card title="Add item to D1">
          <ItemForm submitting={submitting} onCreate={addItem} />
        </Card>

        <Card title={`Items (${items.length})`}>
          <ItemList
            items={items}
            loading={loading}
            pendingId={pendingId}
            onToggleFavorite={toggleFavorite}
            onUpdate={editItem}
            onDelete={removeItem}
          />
        </Card>
      </main>
    </div>
  );
}

export default App;
