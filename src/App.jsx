import React, { useEffect, useState } from 'react';

const API_BASE_URL = 'http://127.0.0.1:3001/api/todos';

function App() {
  const [inputValue, setInputValue] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState('all');
  const [todos, setTodos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function fetchTodos() {
      try {
        const response = await fetch(API_BASE_URL);

        if (!response.ok) {
          throw new Error('Unable to load todos.');
        }

        const data = await response.json();
        setTodos(Array.isArray(data) ? data : []);
        setErrorMessage('');
      } catch (error) {
        setErrorMessage(error.message || 'Unable to load todos.');
      } finally {
        setIsLoading(false);
      }
    }

    fetchTodos();
  }, []);

  const filteredTodos = todos.filter((todo) => {
    if (filter === 'active') {
      return !todo.completed;
    }

    if (filter === 'completed') {
      return todo.completed;
    }

    return true;
  });

  const handleAddTodo = async () => {
    const trimmedValue = inputValue.trim();

    if (!trimmedValue) {
      return;
    }

    try {
      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: trimmedValue,
          dueDate,
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to add todo.');
      }

      const newTodo = await response.json();
      setTodos((currentTodos) => [newTodo, ...currentTodos]);
      setInputValue('');
      setDueDate('');
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message || 'Unable to add todo.');
    }
  };

  const handleToggleTodo = async (id) => {
    const currentTodo = todos.find((todo) => todo.id === id);

    if (!currentTodo) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          completed: !currentTodo.completed,
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to update todo.');
      }

      const updatedTodo = await response.json();
      setTodos((currentTodos) =>
        currentTodos.map((todo) => (todo.id === id ? updatedTodo : todo))
      );
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message || 'Unable to update todo.');
    }
  };

  const handleDeleteTodo = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Unable to delete todo.');
      }

      setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message || 'Unable to delete todo.');
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      handleAddTodo();
    }
  };

  return (
    <main className="app-shell">
      <section className="todo-card">
        <header className="todo-header">
          <p className="eyebrow">Simple productivity</p>
          <h1>Todo App</h1>
          <p className="subtitle">A clean MVP with localStorage persistence.</p>
        </header>

        <div className="todo-input-row">
          <input
            type="text"
            className="todo-input"
            placeholder="What needs to get done?"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <input
            type="date"
            className="todo-date-input"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-label="Select due date"
          />
          <button className="primary-button" onClick={handleAddTodo}>
            Add
          </button>
        </div>

        <div className="filter-row" aria-label="Todo filters">
          <FilterButton
            label="All"
            isActive={filter === 'all'}
            onClick={() => setFilter('all')}
          />
          <FilterButton
            label="Active"
            isActive={filter === 'active'}
            onClick={() => setFilter('active')}
          />
          <FilterButton
            label="Completed"
            isActive={filter === 'completed'}
            onClick={() => setFilter('completed')}
          />
        </div>

        {errorMessage ? <p className="status-message error">{errorMessage}</p> : null}

        <TodoList
          isLoading={isLoading}
          todos={filteredTodos}
          onToggleTodo={handleToggleTodo}
          onDeleteTodo={handleDeleteTodo}
        />
      </section>
    </main>
  );
}

function FilterButton({ label, isActive, onClick }) {
  return (
    <button
      className={`filter-button${isActive ? ' active' : ''}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function TodoList({ isLoading, todos, onToggleTodo, onDeleteTodo }) {
  if (isLoading) {
    return (
      <div className="empty-state">
        <p>Loading todos...</p>
      </div>
    );
  }

  if (todos.length === 0) {
    return (
      <div className="empty-state">
        <p>No todos here yet. Add one to get started.</p>
      </div>
    );
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggleTodo={onToggleTodo}
          onDeleteTodo={onDeleteTodo}
        />
      ))}
    </ul>
  );
}

function TodoItem({ todo, onToggleTodo, onDeleteTodo }) {
  const formattedDueDate = todo.dueDate
    ? new Date(`${todo.dueDate}T00:00:00`).toLocaleDateString()
    : null;

  return (
    <li className="todo-item">
      <label className="todo-content">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggleTodo(todo.id)}
        />
        <span className="todo-copy">
          <span className={todo.completed ? 'todo-text completed' : 'todo-text'}>
            {todo.text}
          </span>
          {formattedDueDate ? (
            <span className="todo-date">Due {formattedDueDate}</span>
          ) : null}
        </span>
      </label>

      <button
        className="delete-button"
        onClick={() => onDeleteTodo(todo.id)}
        aria-label={`Delete ${todo.text}`}
      >
        Delete
      </button>
    </li>
  );
}

export default App;
