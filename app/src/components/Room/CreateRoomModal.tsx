import { useState, type FormEvent } from 'react';
import { X, Users, Hash, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import type { UseChatReturn } from '@/hooks/useChat';

interface CreateRoomModalProps {
  chat: UseChatReturn;
  onClose: () => void;
}

export default function CreateRoomModal({ chat, onClose }: CreateRoomModalProps) {
  const { createRoom } = chat;
  const [name, setName] = useState('');
  const [type, setType] = useState<'group' | 'channel'>('group');
  const [description, setDescription] = useState('');
  const [participants, setParticipants] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Room name is required');
      return;
    }
    setLoading(true);
    try {
      const list = participants.split(',').map((p) => p.trim()).filter(Boolean);
      await createRoom({ name: name.trim(), type, description: description.trim(), participants: list });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-lg">Create New Room</CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={loading}>
            <X className="size-4" />
          </Button>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="room-name">Room Name *</Label>
              <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter room name" disabled={loading} />
            </div>

            <div className="space-y-2">
              <Label>Room Type</Label>
              <div className="flex gap-2">
                <Button type="button" variant={type === 'group' ? 'default' : 'outline'} className="flex-1" onClick={() => setType('group')}>
                  <Users className="mr-1.5 size-4" />
                  Group
                </Button>
                <Button type="button" variant={type === 'channel' ? 'default' : 'outline'} className="flex-1" onClick={() => setType('channel')}>
                  <Hash className="mr-1.5 size-4" />
                  Channel
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="room-desc">Description</Label>
              <Input id="room-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" disabled={loading} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="room-participants">Participants</Label>
              <Input id="room-participants" value={participants} onChange={(e) => setParticipants(e.target.value)} placeholder="User IDs (comma separated)" disabled={loading} />
              <p className="text-xs text-muted-foreground">Leave empty to create with just yourself</p>
            </div>

            {error && (
              <div className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
            )}

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={loading}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={loading || !name.trim()}>
                {loading ? <><Loader2 className="mr-1.5 size-4 animate-spin" /> Creating...</> : 'Create Room'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
