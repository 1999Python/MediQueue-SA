import { useEffect, useState } from 'react';

function App() {
  const [status, setStatus] = useState('Connecting...');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('http://localhost:5000/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Connection failed');
        }
        return response.json();
      })
      .then((data) => {
        setStatus(data.status);
        setMessage(data.message);
      })
      .catch(() => {
        setStatus('Unavailable');
        setMessage('Unable to connect to the backend');
      });
  }, []);

  return (
    <main>
      <h1>MediQueue SA</h1>
      <p>Better access. Better care.</p>

      <h2>System Connection Test</h2>
      <p>Frontend: Operational</p>
      <p>Backend: {status}</p>
      <p>{message}</p>
    </main>
  );
}

export default App;