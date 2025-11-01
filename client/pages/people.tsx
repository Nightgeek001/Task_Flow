import { useState } from 'react';
import api from '@/lib/api';
import Modal from '@/components/Modal';

export default function PeoplePage() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [boardId, setBoardId] = useState('');
  const [message, setMessage] = useState('');

  async function invite() {
    setMessage('');
    try {
      const res = await api.post(`/boards/${boardId}/invite`, { email });
      setMessage('Invite created. Token: ' + res.data.invite.token);
      setEmail('');
      setIsOpen(false);
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Error sending invite');
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold mb-4">People & Collaboration</h1>
      <p className="mb-4">Invite collaborators to your board.</p>

      <div className="space-x-2">
        <input
          value={boardId}
          onChange={(e) => setBoardId(e.target.value)}
          placeholder="Board ID"
          className="border px-2 py-1 rounded"
        />
        <button onClick={() => setIsOpen(true)} className="bg-primary text-white px-3 py-1 rounded">Invite</button>
      </div>

      {message && <div className="mt-4 text-sm">{message}</div>}

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Invite collaborator">
        <div>
          <label className="block mb-1">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border px-2 py-1 rounded mb-3" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setIsOpen(false)} className="px-3 py-1 border rounded">Cancel</button>
            <button onClick={invite} className="px-3 py-1 bg-primary text-white rounded">Send Invite</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
