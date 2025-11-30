import React, { useState } from 'react';

type Tab = 'chat' | 'database';

export default function CognitaApp() {
  const [active, setActive] = useState<Tab>('chat');

  return (
    <div className="cognita-shell">
      <header className="cognita-header">
        <h1>Cognita IA</h1>
        <nav className="cognita-tabs" aria-label="Cognita navigation">
          <button
            className={active === 'chat' ? 'active' : ''}
            onClick={() => setActive('chat')}
          >
            Chat
          </button>
          <button
            className={active === 'database' ? 'active' : ''}
            onClick={() => setActive('database')}
          >
            Database
          </button>
        </nav>
      </header>

      <main className="cognita-main">
        {active === 'chat' && (
          <section className="cognita-chat">
            <h2>Chatbot</h2>
            <p>Interfaz de chat mínima. Implementa aquí tu cliente Cognita.</p>
          </section>
        )}

        {active === 'database' && (
          <section className="cognita-database">
            <h2>Base de Datos</h2>
            <p>Panel de gestión de bases de datos para Cognita.</p>
          </section>
        )}
      </main>
    </div>
  );
}
